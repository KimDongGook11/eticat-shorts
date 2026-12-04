/* 세대 사전 시리즈: 요즘 말 ↔ 예전 말. skit(사원 → 부장 갸우뚱) → 뜻 퀴즈(보기 3) → 세대 비교 → 부장이 따라 하며 루프.
   Frame 0 doubles as the cover (title + both characters). */
import React from "react";
import { AbsoluteFill, interpolate, spring, staticFile, useCurrentFrame } from "remotion";
import { Audio } from "@remotion/media";
import { TransitionSeries, springTiming } from "@remotion/transitions";
import { fade } from "@remotion/transitions/fade";
import { slide } from "@remotion/transitions/slide";
import { wipe } from "@remotion/transitions/wipe";
import { FONT } from "../theme";
import { Pill, Sparkle, useSpring } from "../components";
import { Bujang, Camera, clamp, K, Sawon, SpeechBubble } from "./Ep1";
import { Ctx, EpisodeSpec, Sfx, Timing, useMouth, Voice, WordCaption } from "./Episode";
import { OfficeSet, Title } from "./EpisodeV2";

export type DictSpec = {
  no: number; // audio folder ep{no}
  series: number; // 세대 사전 #n
  timing: Timing;
  title: { l1: string; l2: string };
  word: string;
  skit: { bubbleS: string; bubbleB: string };
  options: string[]; // 3 choices
  correct: number; // index
  meaning: string[]; // breakdown chips, e.g. ["폼 = 컨디션·실력", "미쳤다 = 최고!"]
  eras: { era: string; word: string; cue?: string }[]; // oldest → now; cue = caption word that pops it
  comments: string[];
  loopBubble: string;
  note: string;
};

const T = 10;
const S1 = 4;
const CD = 12;
const useD = () => React.useContext(Ctx) as unknown as DictSpec;

/** frame (relative to clip start) of the first caption word containing `part` */
const wAt = (t: Timing, id: string, part: string, fallback = 0) => t[id].words.find((w) => w.w.includes(part))?.s ?? fallback;

export const dictDurations = (t: Timing) => {
  const b1 = S1 + t.s1.dur + 8;
  const qEnd = 6 + t.q.dur;
  const reveal = qEnd + 8 + CD * 3;
  return {
    b1,
    skit: b1 + t.b1.dur + 16,
    qEnd,
    reveal,
    quiz: reveal + 4 + t.r.dur + 16,
    compare: 6 + t.c.dur + 56,
    loop: 6 + t.d2.dur + 4,
  };
};
export const dictTotal = (t: Timing) => {
  const d = dictDurations(t);
  return d.skit + d.quiz + d.compare + d.loop - T * 3;
};

const DBadge: React.FC<{ dark?: boolean }> = ({ dark }) => (
  <div style={{ position: "absolute", top: 86, left: 0, right: 0, display: "flex", justifyContent: "center" }}>
    <Pill bg={dark ? "rgba(255,255,255,0.14)" : "rgba(29,39,71,0.1)"} color={dark ? K.white : K.navy} size={34}>
      📖 세대 사전 #{useD().series}
    </Pill>
  </div>
);

const Note: React.FC<{ dark?: boolean }> = ({ dark }) => (
  <div style={{ position: "absolute", bottom: 60, left: 60, right: 60, textAlign: "center", fontFamily: FONT, fontWeight: 600, fontSize: 27, color: dark ? "rgba(255,255,255,0.6)" : "rgba(29,39,71,0.6)", wordBreak: "keep-all" }}>
    {useD().note}
  </div>
);

/* ---------------------------------------------------------------- 1. skit: 사원이 요즘 말 → 부장 갸우뚱 */
const SkitScene: React.FC = () => {
  const ep = useD();
  const D = dictDurations(ep.timing);
  const frame = useCurrentFrame();
  const sMouth = useMouth("s1", S1);
  const bMouth = useMouth("b1", D.b1);
  const turn = D.b1 - 4;
  const sTalk = frame < turn;
  const end = D.b1 + ep.timing.b1.dur;
  return (
    <AbsoluteFill style={{ background: K.wall, overflow: "hidden" }}>
      <Camera keys={[[0, 1, 540, 960], [10, 1, 540, 960], [24, 1.18, 770, 1010], [turn - 4, 1.22, 780, 1000], [turn + 8, 1.18, 350, 1010], [end, 1.24, 340, 1000], [end + 12, 1.0, 540, 960]]}>
        <OfficeSet bMood={sTalk ? "neutral" : frame < turn + 40 ? "surprised" : "worried"} bMouth={bMouth} dMood="happy" dMouth={sMouth} dLook={-1} />
      </Camera>
      <DBadge />
      <Title shrinkAt={16} />
      <SpeechBubble text={ep.skit.bubbleS} x={400} y={310} w={620} delay={S1 + 10} tail="right" color="#fff5cc" out={turn - 4} />
      <SpeechBubble text={ep.skit.bubbleB} x={60} y={310} w={600} delay={turn + 6} tail="left" color="#ffe1dc" />
      <WordCaption id="s1" from={S1} speaker={{ name: "20대 김 사원", color: "#e0a21c" }} top={1420} />
      <WordCaption id="b1" from={D.b1} speaker={{ name: "50대 박 부장", color: K.suit }} top={1420} />
      <Voice id="s1" from={S1} />
      <Voice id="b1" from={D.b1} />
      <Sfx name="pop" at={S1 + 10} volume={0.4} />
      <Sfx name="whoosh" at={turn} volume={0.3} />
      <Sfx name="pop" at={turn + 6} volume={0.45} />
      <Sfx name="guitar-boing.mp3" at={end - 6} volume={0.85} />
    </AbsoluteFill>
  );
};

/* ---------------------------------------------------------------- 2. 뜻 퀴즈: 보기 3 → 3·2·1 → 정답 + 뜻 풀이 */
const QuizScene: React.FC = () => {
  const ep = useD();
  const t = ep.timing;
  const D = dictDurations(t);
  const frame = useCurrentFrame();
  const qIn = useSpring(2, 12, 0.5);
  const cdStart = D.qEnd + 8;
  const inCountdown = frame >= cdStart && frame < D.reveal;
  const cdIdx = Math.floor((frame - cdStart) / CD);
  const cdPop = spring({ frame: (frame - cdStart) % CD, fps: 30, config: { damping: 9, mass: 0.4 } });
  const revealed = frame >= D.reveal;
  const optCue = ["일", "이", "삼"].map((n, i) => {
    const idx = t.q.words.findIndex((w, k) => w.w === n && t.q.words[k + 1]?.w.startsWith("번"));
    return 6 + (idx >= 0 ? t.q.words[idx].s : 60 + i * 40);
  });
  const meanAt = D.reveal + 4 + wAt(t, "r", "폼은", 40);
  return (
    <AbsoluteFill style={{ background: K.cream, overflow: "hidden" }}>
      <DBadge />
      <div style={{ position: "absolute", top: 170, left: 50, right: 50, textAlign: "center", transform: `translateY(${(1 - qIn) * 40}px)`, opacity: qIn }}>
        <Pill bg={K.coral} color={K.white} size={46} style={{ border: `5px solid ${K.ink}` }}>
          Q. 무슨 뜻일까?
        </Pill>
        <br />
        <div style={{ marginTop: 30, display: "inline-block", background: K.white, border: `8px solid ${K.ink}`, borderRadius: 36, padding: "18px 50px", boxShadow: "0 14px 0 rgba(0,0,0,0.12)" }}>
          <div style={{ fontFamily: FONT, fontWeight: 900, fontSize: 118, letterSpacing: -4, color: K.navy, lineHeight: 1.1 }}>"{ep.word}"</div>
        </div>
      </div>
      {/* options */}
      <div style={{ position: "absolute", top: 560, left: 90, right: 90, display: "flex", flexDirection: "column", gap: 26 }}>
        {ep.options.map((o, i) => {
          const sp = spring({ frame: frame - optCue[i], fps: 30, config: { damping: 11, mass: 0.45 } });
          const ok = i === ep.correct;
          const r = spring({ frame: frame - D.reveal, fps: 30, config: { damping: 10, mass: 0.5 } });
          const dim = revealed && !ok;
          return (
            <div
              key={o}
              style={{
                display: "flex",
                alignItems: "center",
                gap: 26,
                background: revealed && ok ? "#e5f8ea" : K.white,
                border: `7px solid ${revealed && ok ? K.green : K.ink}`,
                borderRadius: 30,
                padding: "20px 30px",
                fontFamily: FONT,
                fontWeight: 900,
                fontSize: 62,
                color: K.ink,
                letterSpacing: -2,
                opacity: sp * (dim ? 0.35 : 1),
                transform: `translateX(${(1 - sp) * 120}px) scale(${revealed && ok ? 1 + r * 0.06 : 1})`,
              }}
            >
              <span style={{ width: 84, height: 84, borderRadius: 999, background: revealed && ok ? K.green : K.navy, color: K.white, display: "flex", alignItems: "center", justifyContent: "center", fontSize: 50 }}>
                {revealed && ok ? "✓" : i + 1}
              </span>
              <span style={{ textDecoration: dim ? "line-through" : "none" }}>{o}</span>
            </div>
          );
        })}
      </div>
      {/* thinking bujang while the question runs */}
      {!revealed && (
        <svg viewBox="0 0 1080 1920" style={{ position: "absolute", inset: 0 }}>
          <g opacity={inCountdown ? 0.35 : 1}>
            <Bujang x={290} y={1130} s={0.5} mood="worried" lookX={1} />
            <Sawon x={790} y={1140} s={0.5} mood="happy" lookX={-1} />
          </g>
        </svg>
      )}
      {inCountdown && (
        <div style={{ position: "absolute", top: 1060, left: 0, right: 0, display: "flex", justifyContent: "center" }}>
          <div style={{ width: 260, height: 260, borderRadius: 999, background: K.navy, border: `10px solid ${K.ink}`, display: "flex", alignItems: "center", justifyContent: "center", fontFamily: FONT, fontWeight: 900, fontSize: 170, color: K.yellow, transform: `scale(${0.6 + cdPop * 0.4})` }}>
            {3 - cdIdx}
          </div>
        </div>
      )}
      {/* meaning breakdown */}
      {revealed && (
        <div style={{ position: "absolute", top: 1100, left: 60, right: 60, display: "flex", flexDirection: "column", alignItems: "center", gap: 20 }}>
          {ep.meaning.map((m, i) => {
            const sp = spring({ frame: frame - meanAt - i * 12, fps: 30, config: { damping: 10, mass: 0.45 } });
            return (
              <div key={m} style={{ background: K.yellow, border: `6px solid ${K.ink}`, borderRadius: 26, padding: "12px 30px", fontFamily: FONT, fontWeight: 900, fontSize: 54, color: K.ink, letterSpacing: -2, transform: `scale(${sp}) rotate(${i % 2 ? 2 : -2}deg)` }}>
                {m}
              </div>
            );
          })}
        </div>
      )}
      <WordCaption id="q" from={6} top={1470} />
      <WordCaption id="r" from={D.reveal + 4} top={1470} />
      <Voice id="q" from={6} />
      <Voice id="r" from={D.reveal + 4} />
      <Sfx name="pop" at={2} volume={0.4} />
      {optCue.map((f, i) => (
        <Sfx key={i} name="pop" at={f} volume={0.3} />
      ))}
      {[0, 1, 2].map((i) => (
        <Sfx key={`b${i}`} name="blip" at={cdStart + i * CD} volume={0.55} />
      ))}
      <Sfx name="ding" at={D.reveal} volume={0.6} />
      <Sfx name="pop" at={meanAt} volume={0.35} />
    </AbsoluteFill>
  );
};

/* ---------------------------------------------------------------- 3. 세대 비교 */
const CompareScene: React.FC = () => {
  const ep = useD();
  const t = ep.timing;
  const frame = useCurrentFrame();
  const eqAt = 6 + wAt(t, "c", "같은", t.c.dur - 40);
  const eq = spring({ frame: frame - eqAt, fps: 30, config: { damping: 9, mass: 0.6 } });
  const cmtAt = 6 + t.c.dur + 4;
  const n = ep.eras.length;
  return (
    <AbsoluteFill style={{ background: `linear-gradient(180deg, ${K.navy} 0%, ${K.navy2} 100%)`, overflow: "hidden" }}>
      <svg viewBox="0 0 1080 1920" style={{ position: "absolute", inset: 0 }}>
        <Bujang x={270} y={1300} s={0.55} mood={frame > eqAt ? "happy" : "smug"} lookX={1} />
        <Sawon x={810} y={1310} s={0.55} mood="happy" lookX={-1} />
        <Sparkle x={150} y={420} size={24} color={K.yellow} delay={eqAt} />
        <Sparkle x={940} y={560} size={20} color={K.white} delay={eqAt + 4} />
      </svg>
      <DBadge dark />
      <div style={{ position: "absolute", top: 170, left: 0, right: 0, textAlign: "center", fontFamily: FONT, fontWeight: 900, fontSize: 70, color: K.white, letterSpacing: -2 }}>
        세대별 <span style={{ color: K.yellow }}>같은 말</span>
      </div>
      {/* timeline */}
      <div style={{ position: "absolute", top: 300, left: 70, right: 70, display: "flex", flexDirection: "column", gap: 18 }}>
        {ep.eras.map((e, i) => {
          const now = i === n - 1;
          const at = e.cue ? 6 + wAt(t, "c", e.cue, 20 + i * 30) : 4;
          const sp = spring({ frame: frame - at, fps: 30, config: { damping: 10, mass: 0.5 } });
          return (
            <React.Fragment key={e.era}>
              {i > 0 && <div style={{ textAlign: "center", fontFamily: FONT, fontWeight: 900, fontSize: 54, color: K.yellow, lineHeight: 0.9, opacity: Math.max(sp, eq), transform: `scale(${1 + eq * 0.25})` }}>=</div>}
              <div
                style={{
                  display: "flex",
                  alignItems: "center",
                  gap: 24,
                  background: now ? K.yellow : K.white,
                  border: `7px solid ${K.ink}`,
                  borderRadius: 30,
                  padding: "18px 30px",
                  transform: `scale(${sp}) rotate(${(1 - sp) * (i % 2 ? 6 : -6)}deg)`,
                  boxShadow: "0 12px 0 rgba(0,0,0,0.22)",
                }}
              >
                <span style={{ background: now ? K.coral : K.navy, color: K.white, borderRadius: 18, padding: "8px 18px", fontFamily: FONT, fontWeight: 900, fontSize: 38, whiteSpace: "nowrap" }}>{e.era}</span>
                <span style={{ flex: 1, textAlign: "center", fontFamily: FONT, fontWeight: 900, fontSize: 76, color: K.ink, letterSpacing: -3 }}>{e.word}</span>
              </div>
            </React.Fragment>
          );
        })}
      </div>
      {/* comment prompt */}
      <div style={{ position: "absolute", top: 880, left: 50, right: 50, textAlign: "center" }}>
        <div style={{ fontFamily: FONT, fontWeight: 800, fontSize: 40, color: "rgba(255,255,255,0.9)", marginBottom: 14, opacity: interpolate(frame, [cmtAt - 6, cmtAt], [0, 1], clamp) }}>
          💬 여러분 땐 뭐라고 했어요?
        </div>
        <div style={{ display: "flex", flexWrap: "wrap", justifyContent: "center", gap: 14 }}>
          {ep.comments.map((o, i) => {
            const sp = spring({ frame: frame - cmtAt - i * 5, fps: 30, config: { damping: 10, mass: 0.45 } });
            return (
              <span key={o} style={{ background: K.white, border: `5px solid ${K.ink}`, borderRadius: 22, padding: "10px 22px", fontFamily: FONT, fontWeight: 900, fontSize: 40, color: K.ink, transform: `scale(${sp})`, display: "inline-block" }}>
                {o}
              </span>
            );
          })}
        </div>
      </div>
      <WordCaption id="c" from={6} top={1500} />
      <Note dark />
      <Voice id="c" from={6} />
      {ep.eras.map((e, i) => (e.cue ? <Sfx key={i} name="pop" at={6 + wAt(t, "c", e.cue, 20)} volume={0.45} /> : null))}
      <Sfx name="ding" at={eqAt} volume={0.5} />
      <Sfx name="pop" at={cmtAt} volume={0.35} />
    </AbsoluteFill>
  );
};

/* ---------------------------------------------------------------- 4. 부장이 따라 하며 루프 */
const LoopScene: React.FC = () => {
  const ep = useD();
  const D = dictDurations(ep.timing);
  const mouth = useMouth("d2", 6);
  return (
    <AbsoluteFill style={{ background: K.wall, overflow: "hidden" }}>
      <Camera keys={[[0, 1.14, 360, 1000], [D.loop - 10, 1.0, 540, 960]]}>
        <OfficeSet bMood="happy" bMouth={mouth} dMood="happy" dLook={-1} />
      </Camera>
      <DBadge />
      <SpeechBubble text={ep.loopBubble} x={60} y={330} w={620} delay={8} tail="left" color="#ffe1dc" out={D.loop - 10} />
      <Title appearAt={D.loop - 8} />
      <WordCaption id="d2" from={6} speaker={{ name: "50대 박 부장", color: K.suit }} top={1420} />
      <Voice id="d2" from={6} />
    </AbsoluteFill>
  );
};

const timing = springTiming({ config: { damping: 200 }, durationInFrames: T });

export const DictEpisode: React.FC<{ spec: DictSpec }> = ({ spec }) => {
  const D = dictDurations(spec.timing);
  return (
    <Ctx.Provider value={spec as unknown as EpisodeSpec}>
      <AbsoluteFill style={{ background: "#000" }}>
        <TransitionSeries>
          <TransitionSeries.Sequence durationInFrames={D.skit} name="1 Skit">
            <SkitScene />
          </TransitionSeries.Sequence>
          <TransitionSeries.Transition presentation={wipe({ direction: "from-top" })} timing={timing} />
          <TransitionSeries.Sequence durationInFrames={D.quiz} name="2 Meaning quiz">
            <QuizScene />
          </TransitionSeries.Sequence>
          <TransitionSeries.Transition presentation={slide({ direction: "from-bottom" })} timing={timing} />
          <TransitionSeries.Sequence durationInFrames={D.compare} name="3 Generations">
            <CompareScene />
          </TransitionSeries.Sequence>
          <TransitionSeries.Transition presentation={fade()} timing={timing} />
          <TransitionSeries.Sequence durationInFrames={D.loop} name="4 Loop">
            <LoopScene />
          </TransitionSeries.Sequence>
        </TransitionSeries>
        <Audio src={staticFile("music/spring-in-my-step.mp3")} loop volume={0.055} />
      </AbsoluteFill>
    </Ctx.Provider>
  );
};
