"""YouTube Analytics: 영상별 조회수·평균 시청 비율·이탈 지점 리포트.
필요 권한: refresh token을 받을 때 범위에 https://www.googleapis.com/auth/yt-analytics.readonly 추가
(https://www.googleapis.com/auth/youtube 와 함께). 결과는 state/analytics/<날짜>.json + 텔레그램 요약.

python -m eticat.analytics          → 리포트
python -m eticat.analytics --check  → 권한 확인만
※ 유튜브 분석 숫자는 보통 1~2일 늦게 반영돼요."""
import datetime as dt
import json
import sys

import requests

from . import config, telegram, youtube

API = "https://youtubeanalytics.googleapis.com/v2/reports"
YT = "https://www.googleapis.com/youtube/v3"
KST = dt.timezone(dt.timedelta(hours=9))


def _q(tok, **params):
    r = requests.get(API, params={"ids": "channel==MINE", **params}, headers={"Authorization": f"Bearer {tok}"}, timeout=60)
    if r.status_code != 200:
        raise RuntimeError(f"분석 조회 실패({r.status_code}): {r.text[:300]}")
    j = r.json()
    cols = [h["name"] for h in j.get("columnHeaders", [])]
    return [dict(zip(cols, row)) for row in j.get("rows", []) or []]


def uploads(tok, limit=50):
    h = {"Authorization": f"Bearer {tok}"}
    ch = requests.get(f"{YT}/channels", params={"part": "contentDetails", "mine": "true"}, headers=h, timeout=30).json()
    pl = ch["items"][0]["contentDetails"]["relatedPlaylists"]["uploads"]
    items = requests.get(f"{YT}/playlistItems", params={"part": "snippet,contentDetails", "playlistId": pl, "maxResults": limit},
                         headers=h, timeout=30).json().get("items", [])
    return [{"id": i["contentDetails"]["videoId"], "title": i["snippet"]["title"],
             "published": i["contentDetails"].get("videoPublishedAt", i["snippet"]["publishedAt"])[:10]} for i in items]


def retention(tok, vid, start, end):
    """시청 지속 곡선: 영상 위치(0~1) → 그 지점까지 남아 있는 비율."""
    rows = _q(tok, startDate=start, endDate=end, dimensions="elapsedVideoTimeRatio",
              metrics="audienceWatchRatio,relativeRetentionPerformance", filters=f"video=={vid}")
    return [(round(r["elapsedVideoTimeRatio"], 2), round(r["audienceWatchRatio"], 3), r.get("relativeRetentionPerformance")) for r in rows]


def biggest_drop(curve):
    """이웃한 지점 사이에서 시청자가 가장 많이 빠진 위치(영상 길이 대비 %)."""
    best = None
    for (x0, y0, _), (x1, y1, _) in zip(curve, curve[1:]):
        d = y0 - y1
        if best is None or d > best[1]:
            best = (x1, d)
    return best


def report():
    tok = youtube._token()
    today = dt.datetime.now(KST).date()
    vids = uploads(tok)
    if not vids:
        telegram.send(f"[{config.BRAND_NAME}] 분석: 아직 올라간 영상이 없어요.")
        return {}
    start = min(v["published"] for v in vids)
    end = today.isoformat()
    stats = {r["video"]: r for r in _q(tok, startDate=start, endDate=end, dimensions="video",
                                        metrics="views,averageViewDuration,averageViewPercentage,likes,comments,shares,subscribersGained",
                                        filters="video==" + ",".join(v["id"] for v in vids), sort="-views")}
    out = {"date": end, "videos": []}
    for v in vids:
        s = stats.get(v["id"], {})
        try:
            curve = retention(tok, v["id"], v["published"], end)
        except Exception as e:
            curve = []
            print("  곡선 없음:", v["title"], e)
        drop = biggest_drop(curve) if len(curve) > 2 else None
        out["videos"].append({**v, **{k: s.get(k) for k in ("views", "averageViewDuration", "averageViewPercentage", "likes",
                                                             "comments", "shares", "subscribersGained")},
                              "retention": curve, "biggest_drop_at": drop[0] if drop else None})
    path = config.STATE_DIR / "analytics" / f"{end}.json"
    path.parent.mkdir(parents=True, exist_ok=True)
    path.write_text(json.dumps(out, ensure_ascii=False, indent=1), encoding="utf-8")

    lines = [f"[{config.BRAND_NAME}] 주간 분석 ({end}, 1~2일 늦게 반영)"]
    for v in sorted(out["videos"], key=lambda x: -(x["views"] or 0)):
        pct = v["averageViewPercentage"]
        drop = f", 이탈 최다 {int(v['biggest_drop_at'] * 100)}% 지점" if v["biggest_drop_at"] is not None else ""
        lines.append(f"· {v['title'][:22]} — 조회 {v['views'] or 0}, 평균 시청 {round(pct) if pct else '-'}%, "
                     f"구독+{v['subscribersGained'] or 0}{drop}")
    telegram.send("\n".join(lines))
    return out


def check():
    tok = youtube._token()
    end = dt.datetime.now(KST).date().isoformat()
    _q(tok, startDate="2026-01-01", endDate=end, metrics="views")
    print("유튜브 분석: 권한 정상")


if __name__ == "__main__":
    try:
        check() if "--check" in sys.argv else report()
    except RuntimeError as e:
        if "insufficient" in str(e).lower() or "403" in str(e):
            print("유튜브 분석 권한이 없어요. refresh token을 yt-analytics.readonly 범위까지 포함해서 다시 받아 주세요.")
        raise
