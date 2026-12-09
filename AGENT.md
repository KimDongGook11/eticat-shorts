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
- 셀 때 meta.json에 `"lane": "ai"`가 있는 영상(AI 꿀팁, `ai01-…` 폴더)은 빼고 센다. AI 꿀팁은 이 지침의 제작 대상이 아니고, 매일 에티캣 업로드와 따로 저녁에 올라간다. 건드리지 말 것.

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

## 6. 마무리
- `review/note.txt`에 텔레그램으로 갈 요약(5줄 이내): 지난주 결과 한 줄, 이번에 바꾼 점, 새로 만든 편 목록.
- 커밋·푸시(main). `review/**`가 바뀌면 GitHub Actions가 영상을 텔레그램으로 보낸다.
- 커밋에는 `studio/` 코드 변경, `review/`, `plan/`을 함께 넣는다. `studio/video/out`, `node_modules`, 음성 원본은 넣지 않는다(.gitignore).

## 하지 말 것
- queue/에 직접 넣기, 업로드 실행, GitHub Secrets·Variables 변경.
- 확인 안 된 수치 사용, 특정 세대 비하 표현.
- 엔진(EpisodeV2.tsx) 대규모 수정. 작은 조정은 되지만 기존 3~5화 스틸이 깨지지 않는지 확인.

## 이름
- 채널 이름은 **에티캣**(2026-12-04 변경, 핸들 @eticat2080). 재생목록 이름은 기존 "세대공감 에티캣 · 회사생활"을 그대로 쓴다(바꾸면 재생목록이 새로 생김).
