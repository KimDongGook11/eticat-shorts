"""텔레그램 알림 (선택). TELEGRAM_BOT_TOKEN, TELEGRAM_CHAT_ID가 없으면 조용히 건너뜀."""
import requests

from . import config


def enabled():
    return bool(config.TELEGRAM_BOT_TOKEN and config.TELEGRAM_CHAT_ID)


def send(text):
    print(text)
    if not enabled():
        return
    try:
        requests.post(f"https://api.telegram.org/bot{config.TELEGRAM_BOT_TOKEN}/sendMessage", timeout=30,
                      data={"chat_id": config.TELEGRAM_CHAT_ID, "text": text[:4000],
                            "disable_web_page_preview": "true"})
    except Exception as e:
        print(f"  [텔레그램] 알림 실패: {e}")
