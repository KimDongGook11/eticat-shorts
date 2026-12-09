# 에티캣 자동 업로드

`queue/`에 넣어 둔 영상을 **매일 11시대(한국시간)** 에 한 편씩 꺼내 11:30 예약 공개로
유튜브 쇼츠(@eticat2080)와 인스타 릴스(@eticat2080)에 올립니다.

## 대기열에 영상 넣기
```
queue/002-칼퇴/video.mp4
queue/002-칼퇴/meta.json   ← title, description, tags, ig_caption, (선택) playlist, not_before
```
폴더 이름 순서대로 올라가고, 다 올라간 폴더는 지워지며 기록은 `state/`에 남습니다.

## 연결 (Settings → Secrets and variables → Actions → New repository secret)
| 이름 | 내용 |
|---|---|
| `YT_CLIENT_ID` | 경제원픽과 같은 Google Cloud OAuth 클라이언트 ID |
| `YT_CLIENT_SECRET` | 같은 클라이언트 보안 비밀 |
| `YT_REFRESH_TOKEN` | OAuth Playground에서 **에티캣 채널을 골라** 새로 받은 refresh token |
| `IG_USER_ID` | eticat2080 인스타 계정 ID |
| `IG_ACCESS_TOKEN` | eticat2080 장기 액세스 토큰 |
| `TELEGRAM_BOT_TOKEN`, `TELEGRAM_CHAT_ID` | (선택) 업로드 결과 알림 |

## 운영 스위치 (Variables)
- `AUTO_PUBLISH=true` 매일 예약 업로드 켜기 (**연결 점검 통과 후** 켜세요. 없으면 수동 실행만)
- `PAUSED=true` 업로드 멈춤
- `YT_UPLOAD=false` / `IG_UPLOAD=false` 한쪽만 끄기

## 점검
Actions → **연결 점검** → Run (시험 업로드 체크 시 유튜브 비공개 잠금 여부까지 확인 후 바로 삭제)

## AI 꿀팁 (별도 줄)
- `queue/ai01-…/` 처럼 넣고 meta.json에 `"lane": "ai"`, `"publish_on": "YYYY-MM-DD"`(매주 수·일요일), 필요하면 `"cover_ms"`(표지 시점).
- `.github/workflows/publish-ai.yml`이 그날 18:00(AI_PUBLISH_TIME) 공개로 올림. 매일 11:30 에티캣 업로드와 서로 밀리지 않음.
- 재생목록 `에티캣 · AI 꿀팁`은 처음 올릴 때 없으면 자동으로 만듦.
