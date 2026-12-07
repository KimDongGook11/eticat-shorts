import { V2Spec } from "./EpisodeV2";
import { Timing } from "./Episode";
import t3 from "./ep3v2-timing.json";
import t4 from "./ep4v2-timing.json";
import t5 from "./ep5v2-timing.json";
import t6 from "./ep6v2-timing.json";
import t7 from "./ep7v2-timing.json";
import t12 from "./ep12v2-timing.json";
import t26 from "./ep26v2-timing.json";
import t29 from "./ep29v2-timing.json";
import t30 from "./ep30v2-timing.json";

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
  {
    no: 6,
    timing: tm(t6),
    source: "직장갑질119·글로벌리서치 설문, 2025.10 · 전국 직장인 1,000명",
    title: { l1: "밤 10시 업무 카톡,", l2: "읽어야 할까?" },
    prop: { kind: "sign", text: "💬 밤 10시 카톡" },
    skit: { bubbleB: "자료 좀 지금 보내 줘!", bubbleD: "지금… 밤 10시인데요?", bMood: "neutral", dMoodBefore: "worried" },
    quiz: {
      q: "퇴근 후 업무 연락 받고 / *실제로 일까지 처리* / 한 사람은 몇 %?",
      answer: 30.5,
      label: "퇴근 후 연락 받은 사람 중",
      viz: { kind: "people" },
      extra: { t: "퇴근 후·휴일 업무 연락", v: "직장인 3명 중 2명 경험" },
    },
    answer: { stamp: "내일 해도 OK ✓", tip: "⏰ 급하지 않으면 예약 전송", comments: ["바로 처리", "읽고 내일", "안 읽음"] },
  },
  {
    no: 7,
    timing: tm(t7),
    source: "직장갑질119·글로벌리서치 설문, 2025.10 · 전국 직장인 1,000명",
    title: { l1: "연차 쓸 때 사유,", l2: "말해야 할까?" },
    prop: { kind: "sign", text: "🏖️ 연차 신청" },
    skit: { bubbleB: "연차? 사유가 뭔데?", bubbleD: "그냥 쉬려고요…", bMood: "surprised", dMoodBefore: "worried" },
    quiz: {
      q: "'연차를 *자유롭게* / *못 쓴다*' / 직장인은 몇 %?",
      answer: 31.1,
      label: "전체 직장인",
      viz: { kind: "bars", max: 70, hi: 0, labelW: 240, bars: [{ name: "전체", v: 31.1 }, { name: "5인 미만", v: 56.7 }, { name: "비정규직", v: 54.5 }] },
      extra: { t: "프리랜서·특수고용은", v: "61.4%" },
    },
    answer: { stamp: "사유 없이 OK ✓", tip: "📅 사유보다 일정 미리 공유", comments: ["사유 말함", "'개인 사정'", "안 말함"] },
  },
  {
    no: 12,
    timing: tm(t12),
    source: "인크루트 직장인 축의금 설문, 2025.5 · 직장인 844명",
    title: { l1: "안 친한 동료 결혼식,", l2: "5만? 10만?" },
    prop: { kind: "sign", text: "💌 축의금 봉투" },
    skit: { bubbleB: "축의금 얼마 낼 거야?", bubbleD: "5만 원이면 될까요…?", bMood: "neutral", dMoodBefore: "worried" },
    quiz: {
      q: "동료 결혼식, *밥까지 먹으면* / '10만 원이 적당' / 몇 %?",
      answer: 61.8,
      label: "식사까지 할 때 · 10만 원",
      viz: { kind: "bars", max: 70, hi: 0, labelW: 220, bars: [{ name: "10만 원", v: 61.8 }, { name: "5만 원", v: 32.8 }] },
      extra: { t: "2023년엔 '덜 친한 동료'", v: "5만 원 65.1%" },
    },
    answer: { stamp: "식사하면 10만 ✓", tip: "🍽️ 식사까지 하면 10만 원", comments: ["5만 원", "10만 원", "안 감"] },
  },
  {
    no: 26,
    timing: tm(t26),
    source: "네이트Q 설문, 2023.8 · 성인 남녀 12,106명",
    title: { l1: "한국에도 팁 문화,", l2: "괜찮을까?" },
    prop: { kind: "sign", text: "💵 팁 박스" },
    skit: { bubbleB: "우리도 팁 문화 어때?", bubbleD: "밥값에 팁까지요?", bMood: "happy", dMoodBefore: "surprised" },
    quiz: {
      q: "한국에 팁 문화 / '*절대 받아들일 수 없다*' / 몇 %?",
      answer: 73,
      label: "절대 반대",
      viz: { kind: "people" },
      extra: { t: "적극 찬성은 5%뿐", v: "60대+ 남성 12% · 20대 여성 3%" },
    },
    answer: { stamp: "팁 대신 감사 ✓", tip: "🙏 고맙다는 말 한마디", comments: ["찬성", "자율이면 OK", "절대 반대"] },
  },
  {
    no: 29,
    timing: tm(t29),
    source: "알바천국 Z세대 설문, 2026.7 발표 · Z세대 601명",
    title: { l1: "친구 모임 회비,", l2: "부담돼도 갈까?" },
    prop: { kind: "sign", text: "💸 회비 7만 원" },
    skit: { bubbleB: "젊을 때 많이 놀아야지!", bubbleD: "한 번에 7만 원이에요…", bMood: "happy", dMoodBefore: "worried" },
    quiz: {
      q: "최근 1년 / *친구 모임 지출을 줄인* / Z세대는 몇 %?",
      answer: 71.2,
      label: "Z세대 · 최근 1년",
      viz: { kind: "people" },
      extra: { t: "모임 비용 부담 느꼈다", v: "93.0%" },
    },
    answer: { stamp: "줄여도 OK ✓", tip: "☕ 횟수 줄이고 가볍게 만나기", comments: ["다 간다", "골라 간다", "줄였다"] },
  },
  {
    no: 30,
    timing: tm(t30),
    source: "머니투데이·GK인사이츠·대한상의 기업문화 설문, 2025.9 · 1,514명",
    title: { l1: "주 52시간 7년,", l2: "야근 줄었을까?" },
    prop: { kind: "sign", text: "⏰ 정시 퇴근" },
    skit: { bubbleB: "라떼는 새벽까지 회식!", bubbleD: "요즘은 정시 퇴근이요", bMood: "smug", dMoodBefore: "worried" },
    quiz: {
      q: "'워라밸 문화가 / *잘 정착됐다*' / 직장인은 몇 %?",
      answer: 48.8,
      label: "그렇다 · 2025년",
      viz: { kind: "bars", max: 70, hi: 0, labelW: 220, bars: [{ name: "그렇다", v: 48.8 }, { name: "아니다", v: 17.4 }] },
      extra: { t: "2016년엔 '야근 탓 퇴근 못 지킴'", v: "69%" },
    },
    answer: { stamp: "정시 퇴근 OK ✓", tip: "🤝 정시 퇴근은 서로의 매너", comments: ["야근 많음", "가끔 야근", "칼퇴"] },
  },
];
