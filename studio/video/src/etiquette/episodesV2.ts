import { V2Spec } from "./EpisodeV2";
import { Timing } from "./Episode";
import t3 from "./ep3v2-timing.json";
import t4 from "./ep4v2-timing.json";
import t5 from "./ep5v2-timing.json";

const tm = (x: unknown) => x as Timing;

export const EPISODES_V2: V2Spec[] = [
  {
    no: 3,
    timing: tm(t3),
    source: "한국리서치 '직장생활 규범에 대한 인식' 조사(전국 만 18세 이상) · 잡플래닛 회식 설문, 2025.11(직장인 616명)",
    title: { l1: "금요일 회식,", l2: "빠져도 될까?" },
    prop: { kind: "sign", text: "📢 금요일 회식!" },
    skit: { bubbleB: "한 명도 빠지지 마!", bubbleD: "선약이 있어서요…", bMood: "happy", dMoodBefore: "worried" },
    quiz: {
      q: "'개인 사정 있으면 / 회식 *빠져도 된다*' / 동의는 몇 %?",
      answer: 91,
      label: "빠져도 된다 동의",
      viz: { kind: "people" },
      extra: { t: "가기 싫어도 그냥 간다", v: "0~3년 차 33.4% > 4년 차+ 28.3%" },
    },
    answer: { stamp: "불참 OK ✓", tip: "📅 미리 + 정중하게 = 매너", comments: ["그냥 간다", "1차만", "정중히 불참"] },
  },
  {
    no: 4,
    timing: tm(t4),
    source: "인크루트 회식 문화 설문, 2022.4 · 직장인 1,013명",
    title: { l1: "저녁 회식 vs", l2: "점심 회식" },
    prop: { kind: "sign", text: "소주 vs 파스타" },
    skit: { bubbleB: "삼겹살에 소주 어때?", bubbleD: "점심에 파스타는요?", bMood: "happy", dMoodBefore: "worried" },
    quiz: {
      q: "'*음주 없는 점심* 회식' / 원한 30대는 몇 %?",
      answer: 71,
      label: "30대 · 2022년 조사",
      viz: { kind: "bars", max: 80, hi: 1, bars: [{ name: "20대", v: 65.6 }, { name: "30대", v: 71.2 }, { name: "40대", v: 45.3 }, { name: "50대 이상", v: 31.3 }] },
      extra: { t: "50대 이상은 반대로", v: "'음주 저녁' 68.7%" },
    },
    answer: { stamp: "둘 다 OK ✓", tip: "🔄 저녁·점심 번갈아 가기", comments: ["저녁 회식", "점심 회식", "회식 없음"] },
  },
  {
    no: 5,
    timing: tm(t5),
    source: "영국 사무직 2,000명 조사(삼성전자 의뢰) · 한국리서치 '직장생활 규범에 대한 인식' 조사",
    title: { l1: "사무실 이어폰,", l2: "실례일까?" },
    prop: { kind: "sign", text: "🎧 집중 모드" },
    skit: { bubbleB: "김 사원!! 김 사원!!!", bubbleD: "앗, 부르셨어요?", bMood: "angry", vein: true, headphonesUntilTurn: true },
    quiz: {
      q: "'일할 때 *이어폰이 필요*' / 18~29세는 몇 %?",
      answer: 64,
      label: "18~29세 · 영국 조사",
      viz: { kind: "bars", max: 80, hi: 0, labelW: 220, bars: [{ name: "18~29세", v: 64 }, { name: "X세대", v: 27 }] },
      extra: { t: "한국에서는?", v: "찬반 팽팽" },
    },
    answer: { stamp: "조건부 OK ✓", tip: "🎧 한쪽만 + 알림은 켜 두기", comments: ["양쪽 다", "한쪽만", "안 낌"] },
    loop: { headphones: true },
  },
];
