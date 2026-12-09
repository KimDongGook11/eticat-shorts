"""설정값 모음. 비밀값은 모두 환경변수(GitHub Secrets)로 받습니다."""
import os
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
QUEUE_DIR = ROOT / "queue"
STATE_DIR = ROOT / "state"


def env(name, default=None):
    v = os.environ.get(name)
    return v if v not in (None, "") else default


IG_USER_ID = env("IG_USER_ID")
IG_ACCESS_TOKEN = env("IG_ACCESS_TOKEN")
# 비워 두면 토큰 종류로 자동 선택: EAA… → graph.facebook.com(통합 로그인), IG… → graph.instagram.com
IG_GRAPH_HOST = env("IG_GRAPH_HOST")
IG_API_VERSION = env("IG_API_VERSION", "v23.0")
TELEGRAM_BOT_TOKEN = env("TELEGRAM_BOT_TOKEN")
TELEGRAM_CHAT_ID = env("TELEGRAM_CHAT_ID")

# --- 운영 설정 (GitHub Variables로 바꿀 수 있음) ---
BRAND_NAME = env("BRAND_NAME", "에티캣")
CHANNEL_HANDLE = env("CHANNEL_HANDLE", "@eticat2080")
# 업로드 멈춤: Variables에 PAUSED=true
PAUSED = env("PAUSED", "false").lower() == "true"
# 어디에 올릴지 (기본 둘 다). 끄려면 Variables에 YT_UPLOAD=false / IG_UPLOAD=false
YT_UPLOAD = env("YT_UPLOAD", "true").lower() == "true"
IG_UPLOAD = env("IG_UPLOAD", "true").lower() == "true"
# 유튜브 카테고리: 22 = 인물/블로그, 24 = 엔터테인먼트, 27 = 교육
YT_CATEGORY = env("YT_CATEGORY", "24")
# 유튜브 공개 시각(한국시간). 이 시각 전에 올리면 예약 공개, 지났으면 바로 공개. 비우면 항상 바로 공개
YT_PUBLISH_TIME = env("YT_PUBLISH_TIME", "11:30")
AI_PUBLISH_TIME = env("AI_PUBLISH_TIME", "18:00")   # AI 꿀팁(별도 줄, 매주 정한 날 저녁) 공개 시각   # 점심시간 직전 공개 (2026-12-09부터, 전에는 18:00)
