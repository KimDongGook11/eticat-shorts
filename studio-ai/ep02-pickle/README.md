# AI 꿀팁 #02 — 피클편 (2026-12-13 일 18:00 공개 예정)

1편(`../source/etticat.html`, 승인된 D 일렉트릭 블루 디자인)의 틀(색·HUD·자막·전환·엔딩)을 그대로 쓰고 장면 내용만 피클용으로 새로 짰어요.
화면 속 가게·이름·일정은 연출용 예시예요.

## 다시 만드는 법 (이 폴더에서)
1. 대본: `lines.json` (10줄). 음성: Typecast 서현(tc_69f2e455ea79fd197aa0476f), ssfm-v31, toneup, 속도 1.15 → `assets/voice/l1~l10.wav`
2. `python3 ../scripts/build_voice.py lines.json` → `assets/voice/voice_full.wav`, `lines_full.json`
3. `pickle.html`의 `__LINES__`에 `lines_full.json`을 넣어 `pickle_built.html` 생성
4. `node ../scripts/probe.js $PWD/pickle_built.html assets/sfx` → `assets/sfx/cues.json` (콘솔 오류도 확인)
5. `python3 ../scripts/mix_sfx.py assets/voice/voice_full.wav assets/sfx/mix.wav`
6. `node ../scripts/render.js $PWD/pickle_built.html $PWD/assets/sfx/mix.wav $PWD/renders/raw.mp4 <cues.json의 total>`
7. `ffmpeg -i renders/raw.mp4 -c:v copy -af loudnorm=I=-14:TP=-1.5:LRA=11 -c:a aac -b:a 192k -ar 48000 out.mp4`

## 사실 확인 (2026-12-09 기준, 보도·이용 가이드)
- 전화·예약·주문을 대신 해 주는 AI 에이전트 앱 (디지털데일리 2026.11, 주간경향 2026.12.4)
- 한국 계정 무료, 하루 사용량 한도 / 초대·대기열로 시작 (이용 가이드 다수 — 바뀔 수 있음)
- 사용자 허락 없이 전화를 건 사례 → 대표 사과, 전화 전 확인·AI임 밝히기 약속 (테크42 등)
- 일부 서비스(코레일, 통신사 상담)는 AI 대리 접근을 막음 → 영상에선 이름 없이 "막아 둔 서비스도"
