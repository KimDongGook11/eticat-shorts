import { DictSpec } from "./DictEpisode";
import { Timing } from "./Episode";
import t101 from "./ep101d-timing.json";

export const DICT_EPISODES: DictSpec[] = [
  {
    no: 101,
    series: 1,
    timing: t101 as unknown as Timing,
    title: { l1: "'폼 미쳤다'", l2: "칭찬일까, 욕일까?" },
    word: "폼 미쳤다",
    skit: { bubbleS: "부장님 넥타이 폼 미쳤다!", bubbleB: "폼이… 미쳤다고??" },
    options: ["상태·실력 최고", "옷이 이상함", "정신없음"],
    correct: 0,
    meaning: ["폼(form) = 컨디션·실력", "미쳤다 = 최고!"],
    eras: [
      { era: "1990년대", word: "캡이다", cue: "캡이다" },
      { era: "2000년대", word: "간지 난다", cue: "간지" },
      { era: "지금", word: "폼 미쳤다" },
    ],
    comments: ["짱이다", "킹왕짱", "쩐다"],
    loopBubble: "캡! 아니… 폼 미쳤다!",
    note: "※ 세대·지역마다 쓰는 말은 조금씩 달라요",
  },
];
