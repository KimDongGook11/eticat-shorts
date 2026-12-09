# 주간 제작 에이전트 작업 지침 (에티캣)

매주 월요일 예약 작업으로 시작되는 AI 제작 세션이 이 순서를 그대로 따른다.
목표: 지난주 성과를 보고 판단 → 다음 영상을 만들어 **검토함(review/)** 에 넣기. 업로드는 사람이 텔레그램으로 승인한 뒤 자동으로 된다.
**절대 queue/에 직접 넣지 말 것.** 사람 승인 없이 올라가는 일이 없어야 한다.

## 0. 준비
```bash
cd <저장소>/studio/video && npm ci --no-audit --no-fund
cd <저장소>/studio && python3 -c "import numpy" || pip install numpy
```
- 음성: Typecast (`https://api.typecast.ai/v1/text-to-speech`, 헤더 `X-API-KEY: dummy` — 프록시가 진짜 키를 넣음).
  먼저 짧은 문장 1개로 시험. 401/403/차단이면 **제작하지 말고** `review/note.txt`에 "음성 서비스 연결이 안 돼 이번 주 제작을 못 했어요"를 써서 커밋·푸시하고 끝낸다(텔레그램으로 전달됨).
- ffmpeg가 없으면 `apt-get install -y ffmpeg`.

## 1. 지난주 판단
- `state/analytics/`의 최신 파일(월요일 09:13 자동 생성)을 읽는다. 영상별 평균 시청 비율, `biggest_drop_at`(가장 많이 빠진 지점, 0~1), 조회수, 구독 증가.
- 데이터가 적으면(조회 합계 < 300) 판단을 서두르지 말고 "데이터 부족, 형식 유지"로 둔다.
- 데이터가 있으면 **한두 가지만** 바꾼다. 예:
  - 0~15% 지점 이탈이 크면 → 도입 대사를 더 짧고 세게(부장 첫 대사 12자 안팎), 제목 문구를 질문형으로.
  - 퀴즈~정답 사이(40~60%) 이탈 → 질문 대사를 줄이고 카운트다운 유지.
  - 평균 시청 비율이 높은 주제 유형(돈·경조사 vs 회사)을 다음 주에 더 배치.
- 판단 근거와 바꾼 점을 `plan/log.md` 맨 위에 날짜와 함께 3~5줄로 적는다.

## 2. 보류된 영상 먼저 고치기
- `review/*/feedback.txt`가 있는 폴더 = 사람이 보류한 영상. 의견대로 대본·화면을 고쳐 다시 렌더링하고 `video.mp4`를 덮어쓴다.
- 고친 뒤 `feedback.txt`는 `agent_note.txt`로 바꿔 "고친 점: …"을 한 줄로 적는다(텔레그램 캡션에 붙음). `.sent`는 지운다.

## 3. 몇 편 만들지
- `n = 7 - (queue 편수 + review 편수)`. 0 이하면 새로 만들지 않는다. 최대 7편.
- 셀 때 meta.json에 `"lane": "ai"`가 있는 영상(AI 꿀팁, `aiNN-…` 폴더)은 queue·review 모두에서 빼고 센다. AI 꿀팁은 매일 에티캣 업로드와 따로 수·일 저녁에 올라가고, 편수는 **5-2. AI 꿀팁**에서 따로 정한다.

## 4. 주제 고르기
- `plan/topics.md`에서 ⬜를 위에서부터. 연속 3편 이상 회사 편 금지, 시즌(설 2~3주 전 18~20화, 4~5월 12~16화) 우선.
- **수치 확인 필수**: 각 주제의 숫자·조사 기관·시기·표본을 WebSearch로 다시 확인. 확인이 안 되면 그 주제는 건너뛰고 다음 것.
- 사무실 배경·박 부장·김 사원 두 캐릭터로만 만든다. 일상·경조사 주제도 "사무실에서 나누는 대화"로 상황극을 짠다(예: 동료 결혼식 봉투 고민). 10대·노년층이 꼭 필요한 주제(22, 24, 25, 28)는 하지 않는다.

## 5. 제작 (v2 형식, 25~32초)
화 번호 = topics.md의 번호(`no`). 폴더 이름 `NNN-짧은제목`(예: `006-퇴근후카톡`).
1. `studio/episodes/lines.py`의 `EP2`에 추가: `[b("부장 대사", 감정), d("사원 대사"), q("퀴즈! …몇 퍼센트일까요?"), r("정답은 …! …"), c("결론! …"), d2("…루프 대사")]`
   - 숫자는 한글로 읽게 쓴다(예: "칠십일 퍼센트"). 감정 프리셋: normal, happy, sad, angry, toneup, tonedown.
   - `d2`는 첫 장면으로 자연스럽게 이어지는 말("그래서 부장님, 오늘은요…").
2. 음성: `cd studio && python3 episodes/make_audio.py --v2 <no>` → `video/src/etiquette/ep<no>v2-timing.json` 생성.
3. `studio/video/src/etiquette/episodesV2.ts`에 스펙 추가(기존 3~5화 형식 그대로, import 포함). 질문 `q`는 `/`로 줄바꿈, `*강조*`.
   - `viz`: 비율 하나면 `{kind:"people"}`, 세대 비교면 `bars`. `extra`는 반전 포인트.
   - `prop.text`는 짧은 글자(이모지 하나 + 한글 4~8자). 이모지만 쓰지 말 것.
4. 검사: `npx tsc --noEmit -p .` 후 스틸을 **차례로**(병렬 금지) 뽑아 눈으로 확인:
   `npx remotion still EtiquetteEp<no>v2 out/s<f>.png --frame=<f> --scale=0.4` (0, 스킷 중간, 퀴즈 질문, 정답 공개 후, 결론, 마지막).
   글자 겹침·잘림, 0프레임이 표지로 쓸 만한지(제목+인물) 확인하고 고친다.
5. 렌더: `npx remotion render EtiquetteEp<no>v2 out/ep<no>.mp4 --codec=h264 --crf=18 --log=error`
   → `ffmpeg -y -i out/ep<no>.mp4 -c:v copy -af loudnorm=I=-14:TP=-1.5:LRA=11 -c:a aac -b:a 192k -ar 48000 review/<폴더>/video.mp4`
6. `review/<폴더>/meta.json`: `queue`에 남은 기존 영상의 meta.json과 같은 형식(title, description, tags, ig_caption, playlist).
   - title: 질문형 + 이모지 1개 + `#에티캣`. ig_caption은 **정답을 밝히지 않는 퀴즈형**.
   - description과 ig_caption에 출처(기관·시기·표본) 필수.
7. `plan/topics.md` 상태를 ✅로.

## 5-2. AI 꿀팁 (매주 수·일 18:00, 2편)
매주 월요일 제작 때 **이번 주 수요일·일요일** 분을 만든다(에티캣 편과 별개, 같은 세션에서 이어서).
1. 할 날짜: 이번 주 수(월+2일)·일(월+6일). queue/·review/에 `"lane": "ai"`이고 `publish_on`이 그 날짜인 영상이 이미 있으면 그 날은 건너뛴다.
   이미 지난 날짜나 이번 주 밖의 날짜로는 만들지 않는다.
2. 주제: `plan/ai-topics.md`에서 ⬜를 위에서부터(사람이 적어 둔 순서 우선). 비어 있으면 최근 2주 국내에서 화제인 AI 도구·기능을 WebSearch로 골라 쓰고, 고른 이유를 log에 남긴다.
   - **사실 확인 필수**: 기능·요금·한국 사용 가능 여부·출시 시기를 보도나 공식 안내로 확인. 확인 못 한 건 대본에서 빼거나 "바뀔 수 있어요"로 표시. 논란·주의점이 있으면 1줄 넣는다.
   - 특정 회사 홍보처럼 보이지 않게 "이럴 땐 / 시작하는 법 / 주의할 점" 정보 위주로. 로고·실제 화면 캡처는 쓰지 않고 연출용 예시 화면으로 만든다.
3. 제작: `studio-ai/ep02-pickle/`를 그대로 따라 한다(README의 1~7단계). 새 폴더 `studio-ai/epNN-영문짧은이름/`, 번호 NN = 기존 AI 꿀팁 최대 번호 + 1(state/·queue/·review/·studio-ai/의 `ai`/`ep` 번호 중 최대).
   - 틀(색·HUD·자막·전환·엔딩)은 승인된 디자인 그대로. HUD 번호 `AI 꿀팁 #NN`, `<title>`만 바꾸고 10장면 내용을 새로 짠다. 대본 10줄, 40~55초.
   - 목소리: Typecast 서현(tc_69f2e455ea79fd197aa0476f), ssfm-v31, toneup, 속도 1.15.
   - 검사: `scripts/probe.js`로 콘솔 오류 0 확인 + 장면마다 스틸을 뽑아 글자 겹침·잘림·흰 바탕 흰 글씨를 눈으로 확인하고 고친다. 0초가 비면 `cover_ms`로 표지 시점 지정.
   - 렌더 결과(`renders/`)·`*_built.html`은 커밋하지 않는다(.gitignore).
4. `review/aiNN-한글짧은제목/`에 `video.mp4` + `meta.json`: `"lane": "ai"`, `"publish_on": "YYYY-MM-DD"`, `"playlist": "에티캣 · AI 꿀팁"`, 필요하면 `"cover_ms"`.
   title은 `… 쓰는 법 + 이모지 + #에티캣`, description·ig_caption에 참고 출처와 "※ 화면 속 … 연출용 예시" 및 바뀔 수 있는 점을 적는다.
5. `plan/ai-topics.md` 상태를 ✅로(날짜 함께). 텔레그램 승인은 "승인 AI3"처럼 번호로 고를 수 있다.

## 6. 마무리
- (5-2. AI 꿀팁까지 끝낸 뒤) `review/note.txt`에 텔레그램으로 갈 요약(6줄 이내): 지난주 결과 한 줄, 이번에 바꾼 점, 새로 만든 에티캣 편 목록, AI 꿀팁 편(수·일 날짜와 제목).
- 커밋·푸시(main). `review/**`가 바뀌면 GitHub Actions가 영상을 텔레그램으로 보낸다.
- 커밋에는 `studio/`·`studio-ai/` 변경, `review/`, `plan/`을 함께 넣는다. `studio/video/out`, `node_modules`, 음성 원본은 넣지 않는다(.gitignore).

## 하지 말 것
- queue/에 직접 넣기, 업로드 실행, GitHub Secrets·Variables 변경.
- 확인 안 된 수치 사용, 특정 세대 비하 표현.
- 엔진(EpisodeV2.tsx) 대규모 수정. 작은 조정은 되지만 기존 3~5화 스틸이 깨지지 않는지 확인.

## 이름
- 채널 이름은 **에티캣**(2026-12-04 변경, 핸들 @eticat2080). 재생목록 이름은 기존 "세대공감 에티캣 · 회사생활"을 그대로 쓴다(바꾸면 재생목록이 새로 생김).
