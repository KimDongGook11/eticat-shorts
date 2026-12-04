"""업로드 대기열에서 다음 영상을 꺼내 유튜브 쇼츠 + 인스타 릴스로 올립니다.

대기열 구조:  queue/<순서-이름>/video.mp4 + meta.json
  meta.json = {"title": ..., "description": ..., "tags": [...], "ig_caption": ...,
               "not_before": "2026-12-05"(선택: 이 날짜 전에는 안 올림, 한국 날짜)}
폴더 이름 순서대로 하루 한 편. 다 올라가면 기록을 state/<이름>.json에 남기고 대기열 폴더는 지웁니다.
한쪽만 실패하면 성공한 쪽 기록을 남겨 두고, 다음 실행 때 실패한 쪽만 다시 올립니다.

python -m eticat.publish            → 다음 한 편 업로드
python -m eticat.publish --dry-run  → 무엇이 올라갈지만 출력
"""
import datetime as dt
import json
import os
import time
import shutil
import sys

from . import config, instagram, telegram, youtube

KST = dt.timezone(dt.timedelta(hours=9))


def _today():
    return dt.datetime.now(KST).date().isoformat()


def next_item():
    if not config.QUEUE_DIR.exists():
        return None
    for d in sorted(p for p in config.QUEUE_DIR.iterdir() if p.is_dir()):
        if not (d / "video.mp4").exists() or not (d / "meta.json").exists():
            print(f"  건너뜀(파일 부족): {d.name}")
            continue
        meta = json.loads((d / "meta.json").read_text(encoding="utf-8"))
        nb = meta.get("not_before")
        if nb and nb > _today():
            print(f"  대기 중: {d.name} ({nb}부터)")
            return None   # 순서를 지키기 위해 뒤 영상도 기다림
        return d, meta
    return None


def _publish_at():
    """오늘 YT_PUBLISH_TIME(KST)이 아직 안 지났으면 그 시각(UTC ISO), 지났으면 None(바로 공개)."""
    if not config.YT_PUBLISH_TIME:
        return None
    h, m = map(int, config.YT_PUBLISH_TIME.split(":"))
    now = dt.datetime.now(KST)
    at = now.replace(hour=h, minute=m, second=0, microsecond=0)
    if at - now < dt.timedelta(minutes=3):
        return None
    return at.astimezone(dt.timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ")


IG_MAX_WAIT = 70 * 60


def _wait_for_ig(dry=False):
    """인스타는 예약 공개가 없어서, 유튜브 공개 시각 2분 전까지 기다렸다가 올림(처리에 1~2분 걸림).
    공개 시각이 70분 넘게 남았으면 기다리지도 올리지도 않고 False → 인스타는 다음 실행 때 올림
    (새벽에 늦게 돈 예약 실행이 인스타에만 16시간 일찍 올린 일이 있었음)."""
    at = _publish_at()
    if not at or dry:
        return True
    target = dt.datetime.strptime(at, "%Y-%m-%dT%H:%M:%SZ").replace(tzinfo=dt.timezone.utc) - dt.timedelta(minutes=2)
    secs = (target - dt.datetime.now(dt.timezone.utc)).total_seconds()
    if secs >= IG_MAX_WAIT:
        return False
    if secs > 0:
        print(f"  인스타는 {config.YT_PUBLISH_TIME} 공개에 맞춰 {int(secs // 60)}분 기다렸다 올려요")
        time.sleep(secs)
    return True


# 예약 실행(17:07·17:37·18:17 KST)이 이 시간대 밖에서 시작되면 아무것도 안 올림.
# GitHub 예약 실행이 몇 시간씩 늦으면 자정을 넘겨 '다음 날 몫'을 새벽에 올려 버리기 때문.
SCHEDULE_WINDOW_KST = (16, 20)   # 16:00 이상 20:00 미만


def _late_schedule():
    if os.environ.get("GITHUB_EVENT_NAME") != "schedule":
        return False
    h = dt.datetime.now(KST).hour
    return not (SCHEDULE_WINDOW_KST[0] <= h < SCHEDULE_WINDOW_KST[1])


IG_TOKEN_DAYS = 60


def _ig_token_note():
    """인스타 토큰은 약 60일짜리. 토큰이 바뀌면(지문이 달라지면) 발급일을 오늘로 다시 잡고,
    50일이 지나면 매일 텔레그램 요약에 '토큰 다시 받기' 알림을 붙여요."""
    if not config.IG_ACCESS_TOKEN:
        return None
    import hashlib
    fp = hashlib.sha256(config.IG_ACCESS_TOKEN.encode()).hexdigest()[:12]
    path = config.STATE_DIR / "ig_token.json"
    try:
        info = json.loads(path.read_text(encoding="utf-8"))
    except Exception:
        info = {}
    if info.get("fingerprint") != fp:
        info = {"fingerprint": fp, "issued": info.get("issued") if not info.get("fingerprint") and info.get("issued") else _today()}
        config.STATE_DIR.mkdir(exist_ok=True)
        path.write_text(json.dumps(info, ensure_ascii=False, indent=2), encoding="utf-8")
    left = IG_TOKEN_DAYS - (dt.date.fromisoformat(_today()) - dt.date.fromisoformat(info["issued"])).days
    if left <= 10:
        return (f"⚠️ 인스타 토큰 만료 {'D-' + str(left) if left > 0 else '지남'} "
                f"(발급 {info['issued']}). 메타 개발자 화면에서 토큰을 다시 생성해 GitHub Secret IG_ACCESS_TOKEN을 바꿔 주세요.")
    return None


def _yt_description(meta):
    desc = meta.get("description", "").strip()
    tags = " ".join("#" + t.replace(" ", "") for t in meta.get("tags", [])[:3])
    return f"{desc}\n\n{tags} #shorts\n구독: https://www.youtube.com/{config.CHANNEL_HANDLE}".strip()


def _already_today():
    """오늘(KST) 이미 한 편 올렸는지. 예약 실행이 늦거나 여러 번 돌아도 하루 한 편만 올리기 위한 장치."""
    today = _today()
    for f in config.STATE_DIR.glob("*.json"):
        try:
            st = json.loads(f.read_text(encoding="utf-8"))
        except Exception:
            continue
        for k in ("youtube", "instagram"):
            if (st.get(k) or {}).get("at", "").startswith(today):
                return f.stem
    return None


def run(dry=False, force=False):
    if config.PAUSED:
        print("PAUSED=true → 업로드 멈춤 상태")
        return 0
    if _late_schedule():
        print(f"예약 실행이 너무 늦게 시작됐어요({dt.datetime.now(KST):%H:%M} KST). 이번엔 건너뛰고 다음 예약 때 올려요.")
        return 0
    item = next_item()
    # 한쪽만 올라간 영상(인스타 대기·실패)은 같은 날이라도 마저 올림. 새 영상은 하루 한 편만.
    partial = item and (config.STATE_DIR / f"{item[0].name}.json").exists()
    done_today = _already_today()
    if done_today and not force and not partial:
        print(f"오늘은 이미 올렸어요({done_today}). 하루 한 편만 올려요.")
        return 0
    if not item:
        print("올릴 영상이 없어요 (대기열 비었거나 날짜 대기).")
        left = len([p for p in config.QUEUE_DIR.glob("*/video.mp4")]) if config.QUEUE_DIR.exists() else 0
        if left == 0:
            telegram.send(f"[{config.BRAND_NAME}] 업로드 대기열이 비었어요. 새 영상을 채워 주세요.")
        return 0
    d, meta = item
    state_path = config.STATE_DIR / f"{d.name}.json"
    state = json.loads(state_path.read_text(encoding="utf-8")) if state_path.exists() else {"item": d.name}
    video = d / "video.mp4"
    print(f"이번 영상: {d.name} — {meta['title']}")
    if dry:
        return 0

    errors, notes = [], []
    # 켜 둔 쪽(YT_UPLOAD/IG_UPLOAD)은 연결 정보가 없으면 '실패'로 남겨 영상을 지우지 않음 (나중에 연결하면 그때 올라감)
    want_yt, want_ig = config.YT_UPLOAD, config.IG_UPLOAD
    if want_yt and not youtube.enabled():
        errors.append("유튜브 연결 정보(Secrets) 없음 → 건너뜀")
    if want_ig and not instagram.enabled():
        errors.append("인스타 연결 정보(Secrets) 없음 → 건너뜀")

    if want_yt and youtube.enabled() and not state.get("youtube"):
        try:
            # 0초 화면 = 썸네일 (쇼츠는 API 썸네일이 무시될 수 있지만, 0초 화면 자체를 표지로 만들어 둠)
            thumb = instagram.cover_frame(video, d / "cover.jpg")
            pub_at = _publish_at() if meta.get("privacy", "public") == "public" else None
            vid, st = youtube.upload(str(video), meta["title"], _yt_description(meta), meta.get("tags", []),
                                     privacy=meta.get("privacy", "public"), thumb=thumb, publish_at=pub_at,
                                     made_with_ai=meta.get("made_with_ai", True))
            state["youtube"] = {"id": vid, "status": st, "publish_at": pub_at, "url": f"https://youtube.com/shorts/{vid}",
                                "at": dt.datetime.now(KST).isoformat(timespec="seconds")}
            if not pub_at and youtube.privacy_lock_hint(meta.get("privacy", "public"), st):
                errors.append("유튜브가 '비공개'로 잠겼어요 (API 감사 전 프로젝트일 수 있음). 스튜디오에서 확인하세요.")
            if meta.get("playlist"):
                youtube.add_to_playlist(vid, meta["playlist"])
        except Exception as e:
            errors.append(f"유튜브 실패: {e}")

    if want_ig and instagram.enabled() and not state.get("instagram"):
        if not _wait_for_ig(dry):
            notes.append(f"인스타는 {config.YT_PUBLISH_TIME} 공개에 맞춰 다음 예약 실행 때 올려요.")
        else:
            try:
                mid, link = instagram.publish_reel(str(video), meta.get("ig_caption") or meta["title"])
                state["instagram"] = {"id": mid, "url": link, "at": dt.datetime.now(KST).isoformat(timespec="seconds")}
            except Exception as e:
                errors.append(f"인스타 실패: {e}")

    config.STATE_DIR.mkdir(exist_ok=True)
    state_path.write_text(json.dumps(state, ensure_ascii=False, indent=2), encoding="utf-8")
    done = (not want_yt or state.get("youtube")) and (not want_ig or state.get("instagram"))
    if done:
        shutil.rmtree(d)   # 다 올라간 영상은 저장소에서 지워 가볍게 유지 (기록은 state/에)

    lines = [f"[{config.BRAND_NAME}] {meta['title']}"]
    if state.get("youtube"):
        lines.append(f"유튜브: {state['youtube']['url']} ({state['youtube'].get('status')})")
    if state.get("instagram"):
        lines.append(f"인스타: {state['instagram'].get('url') or state['instagram']['id']}")
    lines += errors + notes
    if not done and errors:
        lines.append("→ 실패한 쪽은 다음 실행 때 다시 올려요.")
    if config.IG_UPLOAD and (note := _ig_token_note()):
        lines.append(note)
    telegram.send("\n".join(lines))
    return 1 if errors and not done else 0


if __name__ == "__main__":
    sys.exit(run(dry="--dry-run" in sys.argv, force="--force" in sys.argv))
