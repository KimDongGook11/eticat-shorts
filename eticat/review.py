"""검토함(review/) ↔ 텔레그램 승인 흐름.

AI 제작 세션이 새 영상을 review/NNN-slug/(video.mp4 + meta.json)에 넣으면:
  python -m eticat.review send   → 아직 안 보낸 영상을 텔레그램으로 보냄(미리보기 + 승인 방법)
  python -m eticat.review poll   → 텔레그램 답장을 읽어 처리 (GitHub Actions가 매시간 실행)

텔레그램 답장 (주인 채팅방에서 온 것만 처리):
  승인            → 검토함의 영상 전부(보류한 것 빼고) 업로드 대기열(queue/)로
  승인 6 8        → 6화, 8화만
  보류 7 도입이 너무 길어요 → 7화는 검토함에 남기고 의견을 feedback.txt에 저장(다음 제작 세션이 반영)
  검토            → 검토함 목록 다시 보기
"""
import json
import re
import shutil
import sys

import requests

from . import config, telegram

REVIEW_DIR = config.ROOT / "review"
OFFSET = config.STATE_DIR / "telegram_offset.json"


def _api(method, **kw):
    r = requests.post(f"https://api.telegram.org/bot{config.TELEGRAM_BOT_TOKEN}/{method}", timeout=120, **kw)
    j = r.json()
    if not j.get("ok"):
        raise RuntimeError(f"텔레그램 {method} 실패: {j.get('description')}")
    return j["result"]


def items():
    if not REVIEW_DIR.exists():
        return []
    return [d for d in sorted(REVIEW_DIR.iterdir()) if d.is_dir() and (d / "video.mp4").exists() and (d / "meta.json").exists()]


def _no(d):
    """에티캣 편은 화 번호(int), AI 꿀팁(ai02-…)은 "AI2" 같은 키."""
    m = re.match(r"(?i)ai(\d+)", d.name)
    if m:
        return f"AI{int(m.group(1))}"
    m = re.match(r"(\d+)", d.name)
    return int(m.group(1)) if m else None


def _label(no):
    return f"AI 꿀팁 {no[2:]}편" if isinstance(no, str) else f"{no}화"


def _keys(text):
    """답장 속 번호들: "6 8" → [6, 8], "AI2" / "ai 2" → ["AI2"]."""
    return [f"AI{int(a)}" if a else int(n) for a, n in re.findall(r"(?i)ai\s*(\d+)|(\d+)", text)]


def _meta(d):
    return json.loads((d / "meta.json").read_text(encoding="utf-8"))


def _how():
    return ("답장으로 알려 주세요\n"
            "· 승인 → 전부 업로드 대기열로\n"
            "· 승인 6 8 → 골라서 (AI 꿀팁은 승인 AI2)\n"
            "· 보류 7 (고칠 점) → 다음 제작 때 반영")


def send(force=False):
    if not telegram.enabled():
        print("텔레그램 설정 없음")
        return
    sent = 0
    for d in items():
        mark = d / ".sent"
        if mark.exists() and not force:
            continue
        m = _meta(d)
        note = (d / "agent_note.txt").read_text(encoding="utf-8").strip() if (d / "agent_note.txt").exists() else ""
        cap = f"[검토] {_label(_no(d))} · {m['title']}"
        if note:
            cap += f"\n\n📝 {note}"
        with open(d / "video.mp4", "rb") as f:
            _api("sendVideo", data={"chat_id": config.TELEGRAM_CHAT_ID, "caption": cap[:1000], "supports_streaming": "true"},
                 files={"video": ("video.mp4", f, "video/mp4")})
        mark.write_text("sent", encoding="utf-8")
        sent += 1
    note_file = REVIEW_DIR / "note.txt"   # 제작 세션이 남긴 이번 주 분석·변경 요약
    note = note_file.read_text(encoding="utf-8").strip() if note_file.exists() else ""
    if sent or note:
        telegram.send(f"[{config.BRAND_NAME}] 새 영상 {sent}편이 검토함에 있어요.\n" + (f"\n{note}\n\n" if note else "") + _how())
    note_file.unlink(missing_ok=True)
    print("보낸 영상:", sent)


def _list_text():
    its = items()
    if not its:
        return "검토함이 비어 있어요."
    lines = ["검토함:"]
    for d in its:
        held = " (보류)" if (d / "feedback.txt").exists() else ""
        lines.append(f"· {_label(_no(d))} {_meta(d)['title']}{held}")
    q = sorted(p.name for p in config.QUEUE_DIR.iterdir() if p.is_dir()) if config.QUEUE_DIR.exists() else []
    lines.append(f"업로드 대기열: {len(q)}편 (약 {len(q)}일치)")
    return "\n".join(lines) + "\n\n" + _how()


def approve(nums=None):
    done = []
    config.QUEUE_DIR.mkdir(exist_ok=True)
    for d in items():
        if nums and _no(d) not in nums:
            continue
        if not nums and (d / "feedback.txt").exists():
            continue   # 보류한 영상은 번호를 콕 집어 승인할 때만
        for junk in (".sent", "feedback.txt", "agent_note.txt"):
            (d / junk).unlink(missing_ok=True)
        dst = config.QUEUE_DIR / d.name
        if dst.exists():
            shutil.rmtree(dst)
        shutil.move(str(d), str(dst))
        done.append(_no(d))
    return done


def hold(num, reason):
    for d in items():
        if _no(d) == num:
            with open(d / "feedback.txt", "a", encoding="utf-8") as f:
                f.write(reason.strip() + "\n")
            (d / ".sent").unlink(missing_ok=True)   # 고친 뒤 다시 보내도록
            return True
    return False


def handle(text):
    t = text.strip()
    if re.match(r"^(전부\s*)?승인", t):
        nums = _keys(t) or None
        done = approve(nums)
        if not done:
            return "승인할 영상을 못 찾았어요.\n\n" + _list_text()
        q = len([p for p in config.QUEUE_DIR.iterdir() if p.is_dir()])
        return f"✅ {', '.join(_label(n) for n in done)} 승인 → 업로드 대기열로 옮겼어요. (대기열 {q}편)"
    m = re.match(r"^보류\s*((?:[aA][iI]\s*)?\d+)\s*(.*)$", t, re.S)
    if m:
        key = _keys(m.group(1))[0]
        ok = hold(key, m.group(2) or "(사유 없음)")
        return (f"⏸ {_label(key)} 보류. 의견은 다음 제작 때 반영할게요." if ok else f"{_label(key)}를 검토함에서 못 찾았어요.")
    if t.startswith("검토") or t in ("목록", "/start", "/list"):
        return _list_text()
    return None


def poll():
    if not telegram.enabled():
        print("텔레그램 설정 없음")
        return
    try:
        offset = json.loads(OFFSET.read_text(encoding="utf-8")).get("offset", 0)
    except Exception:
        offset = 0
    ups = _api("getUpdates", data={"offset": offset, "timeout": 0, "allowed_updates": json.dumps(["message"])})
    for u in ups:
        offset = max(offset, u["update_id"] + 1)
        msg = u.get("message") or {}
        if str((msg.get("chat") or {}).get("id")) != str(config.TELEGRAM_CHAT_ID):
            continue   # 주인 채팅방 말고는 무시
        reply = handle(msg.get("text") or "")
        if reply:
            telegram.send(reply)
    config.STATE_DIR.mkdir(exist_ok=True)
    OFFSET.write_text(json.dumps({"offset": offset}), encoding="utf-8")
    print("처리한 메시지:", len(ups))


if __name__ == "__main__":
    cmd = sys.argv[1] if len(sys.argv) > 1 else "poll"
    {"send": lambda: send("--force" in sys.argv), "poll": poll}[cmd]()
