"""연결 점검: 유튜브 채널 이름 / 인스타 계정 이름을 확인합니다. 게시는 하지 않아요.

python -m eticat.check                → 연결 확인만
python -m eticat.check --test-upload  → 3초짜리 시험 영상을 유튜브에 '일부 공개'로 올려
                                        공개 상태가 그대로인지(비공개 잠금 여부) 확인하고 바로 지웁니다.
"""
import subprocess
import sys

from . import analytics, config, instagram, telegram, youtube


def main():
    ok = True
    if youtube.enabled():
        try:
            print("유튜브 채널:", youtube.channel())
            try:
                analytics.check()
            except Exception as e:
                print("유튜브 분석: 권한 없음 → refresh token을 yt-analytics.readonly 범위까지 포함해 다시 받아야 해요", str(e)[:120])
        except Exception as e:
            ok = False
            print("유튜브 연결 실패:", e)
    else:
        print("유튜브: Secrets(YT_CLIENT_ID / YT_CLIENT_SECRET / YT_REFRESH_TOKEN) 없음")
    if instagram.enabled():
        try:
            print("인스타 계정: @" + str(instagram.account()))
        except Exception as e:
            ok = False
            print("인스타 연결 실패:", e)
    else:
        print("인스타: Secrets(IG_USER_ID / IG_ACCESS_TOKEN) 없음")

    if telegram.enabled():
        telegram.send(f"[{config.BRAND_NAME}] 텔레그램 알림 연결 확인 ✅ 업로드 결과가 이 방으로 와요.")
        print("텔레그램: 시험 메시지 보냄")
    else:
        print("텔레그램: Secrets(TELEGRAM_BOT_TOKEN / TELEGRAM_CHAT_ID) 없음")

    if "--test-upload" in sys.argv and youtube.enabled():
        subprocess.run(["ffmpeg", "-y", "-f", "lavfi", "-i", "color=c=0x151b33:s=1080x1920:d=3", "-f", "lavfi",
                        "-i", "anullsrc=r=48000:cl=stereo", "-shortest", "-c:v", "libx264", "-pix_fmt", "yuv420p",
                        "-c:a", "aac", "test.mp4"], check=True, capture_output=True)
        vid, st = youtube.upload("test.mp4", "업로드 시험 (곧 삭제)", "자동 업로드 연결 시험", privacy="unlisted")
        print(f"시험 영상 {vid}: 요청 unlisted → 실제 {st}")
        if youtube.privacy_lock_hint("unlisted", st):
            ok = False
            print("⚠ 비공개로 잠김: 이 Google Cloud 프로젝트는 아직 API 감사를 통과하지 않았어요.")
        else:
            print("✓ 공개 상태 정상 — 자동 공개 업로드 가능")
        print("시험 영상 삭제:", youtube.delete(vid))
    return 0 if ok else 1


if __name__ == "__main__":
    sys.exit(main())
