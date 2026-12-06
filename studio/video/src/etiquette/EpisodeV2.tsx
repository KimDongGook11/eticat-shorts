/* v2 format (3화~): cold-open skit → quiz + countdown → reveal → conclusion → loop line back into the opening.
   Frame 0 doubles as the Shorts/Reels cover (title + prop + both characters). Target length 25–30s. */
import React from "react";
import { AbsoluteFill, Easing, interpolate, spring, staticFile, useCurrentFrame } from "remotion";
import { Audio } from "@remotion/media";
import { TransitionSeries, springTiming } from "@remotion/transitions";
import { fade } from "@remotion/transitions/fade";
import { slide } from "@remotion/transitions/slide";
import { wipe } from "@remotion/transitions/wipe";
import { FONT } from "../theme";
import { Pill, Sparkle, useSpring } from "../components";
import { Bujang, Camera, clamp, K, Mood, Office, OUTLINE, PersonIcon, Sawon, SpeechBubble } from "./Ep1";
import { Accent, Badge, BAR_COLORS, Ctx, EpisodeSpec, PropView, Sfx, Source, Timing, useMouth, Voice, WordCaption } from "./Episode";

type Prop = EpisodeSpec["hook"]["prop"];
type Bar = { name: string; v: number; c?: string };
export type V2Spec = {
  no: number;
  timing: Timing;
  source: string;
  title: { l1: string; l2: string };
  prop?: Prop;
  skit: { bubbleB: string; bubbleD: string; bMood: Mood; dMoodBefore?: Mood; vein?: boolean; headphonesUntilTurn?: boolean };
  quiz: {
    q: string; // on-screen question, "/" = line break, *accent*
    answer: number;
    label: string;
    viz: { kind: "people" } | { kind: "bars"; bars: Bar[]; max: number; hi: number; labelW?: number };
    extra?: { t: string; v: string };
  };
  answer: { stamp: string; color?: string; tip: string; comments: string[] };
  loop?: { headphones?: boolean };
};

const T = 10;
const B1 = 4; // bujang starts talking almost immediately (cold open)
const CD = 12; // frames per countdown number

export const v2Durations = (t: Timing) => {
  const d1 = B1 + t.b1.dur + 10;
  const qEnd = 6 + t.q.dur;
  const reveal = qEnd + 8 + CD * 3;
  return {
    d1,
    qEnd,
    reveal,
    skit: d1 + t.d1.dur + 14,
    quiz: reveal + 4 + t.r.dur + 18,
    answer: 6 + t.c.dur + 36,
    loop: 6 + t.d2.dur + 4,
  };
};
export const v2Total = (t: Timing) => {
  const d = v2Durations(t);
  return d.skit + d.quiz + d.answer + d.loop - T * 3;
};

const useV2 = () => React.useContext(Ctx) as unknown as V2Spec;

/* the cover composition: office, prop, bujang at desk, sawon standing */
export const OfficeSet: React.FC<{ bMood: Mood; bMouth?: number; dMood: Mood; dMouth?: number; vein?: boolean; phones?: boolean; question?: boolean; shake?: number; dLook?: number }> = ({
  bMood,
  bMouth = 0,
  dMood,
  dMouth = 0,
  vein,
  phones,
  question,
  shake = 0,
  dLook = -1,
}) => {
  const ep = useV2();
  return (
    <svg viewBox="0 0 1080 1920" width={1080} height={1920} style={{ position: "absolute", inset: 0, overflow: "visible" }}>
      <Office />
      {ep.prop && <PropView p={ep.prop} x={540} y={640} scale={0.62} />}
      <g transform={`translate(${shake},0)`}>
        <Bujang x={300} y={990} s={0.92} mood={bMood} mouth={bMouth} vein={vein} lookX={1} />
      </g>
      <rect x={10} y={1230} width={600} height={40} rx={10} fill="#8a5a3c" />
      <rect x={30} y={1270} width={560} height={400} fill="#a06d4b" />
      <rect x={80} y={1150} width={150} height={84} rx={8} fill="#2b3a66" />
      <rect x={350} y={1180} width={120} height={54} rx={10} fill={K.white} />
      <path d="M470,1192 q30,0 30,20 q0,20 -30,20" stroke={K.white} strokeWidth={10} fill="none" />
      <Sawon x={800} y={1010} s={0.92} mood={dMood} mouth={dMouth} lookX={dLook} headphones={phones} question={question} />
    </svg>
  );
};

export const Title: React.FC<{ shrinkAt?: number; appearAt?: number }> = ({ shrinkAt, appearAt }) => {
  const ep = useV2();
  const frame = useCurrentFrame();
  const settle = 1 + (1 - spring({ frame, fps: 30, config: { damping: 12 } })) * 0.06;
  const shrink = shrinkAt === undefined ? 0 : interpolate(frame, [shrinkAt, shrinkAt + 12], [0, 1], { ...clamp, easing: Easing.inOut(Easing.cubic) });
  const appear = appearAt === undefined ? 1 : interpolate(frame, [appearAt, appearAt + 6], [0, 1], clamp);
  return (
    <div
      style={{
        position: "absolute",
        top: 170 - shrink * 30,
        left: 0,
        right: 0,
        textAlign: "center",
        fontFamily: FONT,
        fontWeight: 900,
        fontSize: 104,
        lineHeight: 1.1,
        letterSpacing: -3,
        color: K.navy,
        transform: `scale(${settle * (1 - shrink * 0.4)})`,
        transformOrigin: "50% 0%",
        opacity: appear,
      }}
    >
      <span style={{ textShadow: OUTLINE }}>{ep.title.l1}</span>
      <br />
      <span style={{ color: K.red, textShadow: OUTLINE }}>{ep.title.l2}</span>
    </div>
  );
};

/* ---------------------------------------------------------------- 1. cold-open skit */
const SkitScene: React.FC = () => {
  const ep = useV2();
  const s = ep.skit;
  const D = v2Durations(ep.timing);
  const frame = useCurrentFrame();
  const bMouth = useMouth("b1", B1);
  const dMouth = useMouth("d1", D.d1);
  const turn = D.d1 - 6;
  const bTalk = frame < turn;
  const end = D.d1 + ep.timing.d1.dur;
  const shake = s.bMood === "angry" && frame > 8 && frame < 28 ? Math.sin(frame * 2) * 6 : 0;
  const phones = !!s.headphonesUntilTurn && frame < turn - 4;
  return (
    <AbsoluteFill style={{ background: K.wall, overflow: "hidden" }}>
      <Camera keys={[[0, 1, 540, 960], [10, 1, 540, 960], [24, 1.18, 350, 1010], [turn - 4, 1.22, 340, 1000], [turn + 8, 1.18, 770, 1010], [end, 1.22, 780, 1000], [end + 12, 1.0, 540, 960]]}>
        <OfficeSet
          bMood={bTalk ? s.bMood : "surprised"}
          bMouth={bMouth}
          dMood={bTalk ? (phones ? "happy" : s.dMoodBefore ?? "worried") : "neutral"}
          dMouth={dMouth}
          vein={s.vein && bTalk && frame > 10}
          phones={phones}
          question={!bTalk && frame < turn + 50}
          shake={shake}
          dLook={phones ? 1 : -1}
        />
      </Camera>
      <Badge />
      <Title shrinkAt={16} />
      <SpeechBubble text={s.bubbleB} x={60} y={310} w={560} delay={B1 + 10} tail="left" color="#ffe1dc" out={turn - 4} />
      <SpeechBubble text={s.bubbleD} x={400} y={310} w={620} delay={turn + 6} tail="right" color="#fff5cc" />
      <WordCaption id="b1" from={B1} speaker={{ name: "50대 박 부장", color: K.suit }} top={1420} />
      <WordCaption id="d1" from={D.d1} speaker={{ name: "20대 김 사원", color: "#e0a21c" }} top={1420} />
      <Voice id="b1" from={B1} />
      <Voice id="d1" from={D.d1} />
      <Sfx name="thud" at={8} volume={0.3} />
      <Sfx name="whoosh" at={turn} volume={0.3} />
      <Sfx name="pop" at={turn + 6} volume={0.45} />
      <Sfx name="guitar-boing.mp3" at={end + 2} volume={0.85} />
    </AbsoluteFill>
  );
};

/* ---------------------------------------------------------------- 2. quiz → countdown → reveal */
const QuizScene: React.FC = () => {
  const ep = useV2();
  const qz = ep.quiz;
  const D = v2Durations(ep.timing);
  const frame = useCurrentFrame();
  const qIn = useSpring(2, 12, 0.5);
  const cdStart = D.qEnd + 8;
  const cdIdx = Math.floor((frame - cdStart) / CD); // 0,1,2
  const inCountdown = frame >= cdStart && frame < D.reveal;
  const cdLocal = (frame - cdStart) % CD;
  const cdPop = spring({ frame: cdLocal, fps: 30, config: { damping: 9, mass: 0.4 } });
  const rev = spring({ frame: frame - D.reveal, fps: 30, config: { damping: 11, mass: 0.5 } });
  const num = interpolate(frame, [D.reveal, D.reveal + 18], [0, qz.answer], { ...clamp, easing: Easing.out(Easing.cubic) });
  const vizIn = useSpring(D.reveal + 10, 12, 0.5);
  const extraAt = D.reveal + 4 + Math.round(ep.timing.r.dur * 0.5);
  const extra = useSpring(extraAt, 10, 0.5);
  const thinking = frame < D.reveal;
  const nLines = qz.q.split("/").length;
  const off = Math.max(0, 300 + nLines * 84 + 30 - 470);
  return (
    <AbsoluteFill style={{ background: K.cream, overflow: "hidden" }}>
      <Badge />
      {/* question */}
      <div style={{ position: "absolute", top: 170, left: 50, right: 50, textAlign: "center", transform: `translateY(${(1 - qIn) * 40}px)`, opacity: qIn }}>
        <Pill bg={K.coral} color={K.white} size={46} style={{ border: `5px solid ${K.ink}` }}>
          Q. 퀴즈
        </Pill>
        <div style={{ marginTop: 24, fontFamily: FONT, fontWeight: 900, fontSize: 70, lineHeight: 1.18, letterSpacing: -2.5, color: K.ink, wordBreak: "keep-all" }}>
          {qz.q.split("/").map((l, i) => (
            <div key={i}>
              <Accent text={l.trim()} />
            </div>
          ))}
        </div>
      </div>
      {/* thinking characters while the question is asked */}
      {thinking && (
        <svg viewBox="0 0 1080 1920" style={{ position: "absolute", inset: 0 }}>
          <g opacity={inCountdown ? 0.35 : 1}>
            <Bujang x={290} y={1020} s={0.62} mood="worried" lookX={1} />
            <Sawon x={790} y={1030} s={0.62} mood="neutral" lookX={-1} question />
          </g>
        </svg>
      )}
      {/* countdown */}
      {inCountdown && (
        <div style={{ position: "absolute", top: 640, left: 0, right: 0, display: "flex", justifyContent: "center" }}>
          <div
            style={{
              width: 300,
              height: 300,
              borderRadius: 999,
              background: K.navy,
              border: `10px solid ${K.ink}`,
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              fontFamily: FONT,
              fontWeight: 900,
              fontSize: 200,
              color: K.yellow,
              transform: `scale(${0.6 + cdPop * 0.4})`,
              boxShadow: "0 18px 0 rgba(0,0,0,0.18)",
            }}
          >
            {3 - cdIdx}
          </div>
        </div>
      )}
      {/* reveal */}
      {!thinking && (
        <>
          <div style={{ position: "absolute", top: 470 + off, left: 0, right: 0, textAlign: "center", transform: `scale(${0.6 + rev * 0.4})`, opacity: rev }}>
            <div style={{ fontFamily: FONT, fontWeight: 900, fontSize: 210, lineHeight: 1, letterSpacing: -8, color: K.coral }}>{Number.isInteger(qz.answer) ? Math.round(num) : num.toFixed(1)}%</div>
            <div style={{ marginTop: 14 }}>
              <span style={{ display: "inline-block", background: K.ink, color: K.white, borderRadius: 24, padding: "12px 26px", fontFamily: FONT, fontWeight: 900, fontSize: 40 }}>
                ✅ {qz.label}
              </span>
            </div>
          </div>
          {qz.viz.kind === "people" ? (
            <svg viewBox="0 0 1080 1920" style={{ position: "absolute", inset: 0, opacity: vizIn }}>
              {[...Array(10)].map((_, i) => {
                const on = interpolate(frame, [D.reveal + 10 + i * 3, D.reveal + 14 + i * 3], [0, 1], clamp) * (i < Math.round(qz.answer / 10) ? 1 : 0);
                return <PersonIcon key={i} x={180 + (i % 5) * 180} y={830 + off + Math.floor(i / 5) * 170} on={on} />;
              })}
            </svg>
          ) : (
            <div style={{ position: "absolute", top: 790 + off, left: 70, right: 80, display: "flex", flexDirection: "column", gap: 22, opacity: vizIn }}>
              {qz.viz.bars.map((g, i) => {
                const viz = qz.viz as Extract<V2Spec["quiz"]["viz"], { kind: "bars" }>;
                const grow = interpolate(frame, [D.reveal + 10 + i * 5, D.reveal + 34 + i * 5], [0, 1], { ...clamp, easing: Easing.out(Easing.cubic) });
                const hi = i === viz.hi;
                return (
                  <div key={g.name} style={{ display: "flex", alignItems: "center", gap: 16 }}>
                    <div style={{ width: viz.labelW ?? 200, fontFamily: FONT, fontWeight: hi ? 900 : 700, fontSize: 38, color: K.ink, textAlign: "right" }}>{g.name}</div>
                    <div style={{ flex: 1, height: 66, background: "#e7e1d3", borderRadius: 18, overflow: "hidden", outline: hi ? `5px solid ${K.ink}` : "none" }}>
                      <div
                        style={{
                          width: `${(g.v / viz.max) * 100 * grow}%`,
                          height: "100%",
                          background: hi ? K.coral : g.c ?? BAR_COLORS[i % BAR_COLORS.length],
                          opacity: hi ? 1 : 0.75,
                          borderRadius: 18,
                          display: "flex",
                          alignItems: "center",
                          justifyContent: "flex-end",
                          paddingRight: 16,
                          boxSizing: "border-box",
                          fontFamily: FONT,
                          fontWeight: 900,
                          fontSize: 36,
                          color: K.white,
                        }}
                      >
                        {grow > 0.6 ? `${g.v.toFixed(1)}%` : ""}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
          {qz.extra && (
            <div
              style={{
                position: "absolute",
                top: 1190 + off * 0.6,
                left: 110,
                right: 110,
                background: K.white,
                border: `7px solid ${K.ink}`,
                borderRadius: 34,
                padding: "16px 24px",
                textAlign: "center",
                transform: `scale(${extra}) rotate(${(1 - extra) * -8 - 2}deg)`,
                opacity: extra,
                boxShadow: "0 16px 0 rgba(0,0,0,0.12)",
              }}
            >
              <div style={{ fontFamily: FONT, fontWeight: 800, fontSize: 34, color: K.ink, wordBreak: "keep-all" }}>{qz.extra.t}</div>
              <div style={{ fontFamily: FONT, fontWeight: 900, fontSize: 50, color: "#7d55e0", letterSpacing: -2, wordBreak: "keep-all" }}>{qz.extra.v}</div>
            </div>
          )}
        </>
      )}
      <WordCaption id="q" from={6} top={1470} />
      <WordCaption id="r" from={D.reveal + 4} top={1470} />
      <Source />
      <Voice id="q" from={6} />
      <Voice id="r" from={D.reveal + 4} />
      <Sfx name="pop" at={2} volume={0.4} />
      {[0, 1, 2].map((i) => (
        <Sfx key={i} name="blip" at={cdStart + i * CD} volume={0.55} />
      ))}
      <Sfx name="ding" at={D.reveal} volume={0.6} />
      {qz.extra && <Sfx name="pop" at={extraAt} volume={0.35} />}
    </AbsoluteFill>
  );
};

/* ---------------------------------------------------------------- 3. conclusion + comment prompt */
const AnswerScene: React.FC = () => {
  const ep = useV2();
  const a = ep.answer;
  const frame = useCurrentFrame();
  const stamp = useSpring(10, 9, 0.6);
  const tip = useSpring(40, 11, 0.5);
  const color = a.color ?? K.green;
  return (
    <AbsoluteFill style={{ background: `linear-gradient(180deg, ${K.navy} 0%, ${K.navy2} 100%)`, overflow: "hidden" }}>
      <svg viewBox="0 0 1080 1920" style={{ position: "absolute", inset: 0 }}>
        <defs>
          <radialGradient id="glow2">
            <stop offset="0%" stopColor="#ffd84a" stopOpacity={0.55} />
            <stop offset="100%" stopColor="#ffd84a" stopOpacity={0} />
          </radialGradient>
        </defs>
        <g transform={`translate(540,430) rotate(${frame / 2}) scale(${stamp})`} opacity={0.3}>
          {[...Array(12)].map((_, i) => (
            <path key={i} d="M0,0 L-60,-900 L60,-900Z" fill="#ffd84a" transform={`rotate(${i * 30})`} />
          ))}
        </g>
        <circle cx={540} cy={430} r={500 * stamp} fill="url(#glow2)" />
        <Bujang x={270} y={1170} s={0.62} mood={frame > 40 ? "happy" : "smug"} lookX={1} />
        <Sawon x={810} y={1180} s={0.62} mood={frame > 40 ? "happy" : "neutral"} lookX={-1} />
        <Sparkle x={160} y={400} size={26} color={K.yellow} delay={14} />
        <Sparkle x={930} y={500} size={20} color={K.white} delay={20} />
      </svg>
      <Badge dark />
      <div style={{ position: "absolute", top: 180, left: 0, right: 0, textAlign: "center", fontFamily: FONT, fontWeight: 900, fontSize: 72, color: K.white }}>결론!</div>
      <div style={{ position: "absolute", top: 300, left: 0, right: 0, textAlign: "center", transform: `scale(${interpolate(stamp, [0, 1], [2.4, 1])}) rotate(-4deg)`, opacity: stamp }}>
        <div style={{ display: "inline-block", background: K.white, border: `12px solid ${color}`, borderRadius: 36, padding: "20px 44px", fontFamily: FONT, fontWeight: 900, fontSize: 92, color, letterSpacing: -3 }}>
          {a.stamp}
        </div>
      </div>
      <div style={{ position: "absolute", top: 520, left: 90, right: 90, textAlign: "center", transform: `translateY(${(1 - tip) * 60}px)`, opacity: tip }}>
        <div style={{ background: K.yellow, borderRadius: 30, border: `6px solid ${K.ink}`, padding: "20px 28px", fontFamily: FONT, fontWeight: 900, fontSize: 52, color: K.ink, letterSpacing: -2, wordBreak: "keep-all" }}>{a.tip}</div>
      </div>
      {/* comment prompt */}
      <div style={{ position: "absolute", top: 700, left: 50, right: 50, textAlign: "center" }}>
        <div style={{ fontFamily: FONT, fontWeight: 800, fontSize: 38, color: "rgba(255,255,255,0.85)", marginBottom: 14, opacity: tip }}>💬 여러분은? 댓글로!</div>
        <div style={{ display: "flex", flexWrap: "wrap", justifyContent: "center", gap: 14 }}>
          {a.comments.map((o, i) => {
            const sp = spring({ frame: frame - 50 - i * 5, fps: 30, config: { damping: 10, mass: 0.45 } });
            return (
              <span key={o} style={{ background: K.white, border: `5px solid ${K.ink}`, borderRadius: 22, padding: "10px 22px", fontFamily: FONT, fontWeight: 900, fontSize: 38, color: K.ink, transform: `scale(${sp})`, display: "inline-block" }}>
                {o}
              </span>
            );
          })}
        </div>
      </div>
      <WordCaption id="c" from={6} top={1500} />
      <Source dark />
      <Voice id="c" from={6} />
      <Sfx name="ding" at={10} volume={0.5} />
      <Sfx name="pop" at={50} volume={0.35} />
    </AbsoluteFill>
  );
};

/* ---------------------------------------------------------------- 4. loop line → back to the opening shot */
const LoopScene: React.FC = () => {
  const ep = useV2();
  const D = v2Durations(ep.timing);
  const mouth = useMouth("d2", 6);
  return (
    <AbsoluteFill style={{ background: K.wall, overflow: "hidden" }}>
      <Camera keys={[[0, 1.12, 700, 1000], [D.loop - 10, 1.0, 540, 960]]}>
        <OfficeSet bMood="neutral" dMood="happy" dMouth={mouth} phones={ep.loop?.headphones} dLook={-1} />
      </Camera>
      <Badge />
      <Title appearAt={D.loop - 8} />
      <WordCaption id="d2" from={6} speaker={{ name: "20대 김 사원", color: "#e0a21c" }} top={1420} />
      <Voice id="d2" from={6} />
    </AbsoluteFill>
  );
};

/* ---------------------------------------------------------------- composition */
const timing = springTiming({ config: { damping: 200 }, durationInFrames: T });

export const EpisodeV2: React.FC<{ spec: V2Spec }> = ({ spec }) => {
  const D = v2Durations(spec.timing);
  return (
    <Ctx.Provider value={spec as unknown as EpisodeSpec}>
      <AbsoluteFill style={{ background: "#000" }}>
        <TransitionSeries>
          <TransitionSeries.Sequence durationInFrames={D.skit} name="1 Cold-open skit">
            <SkitScene />
          </TransitionSeries.Sequence>
          <TransitionSeries.Transition presentation={wipe({ direction: "from-top" })} timing={timing} />
          <TransitionSeries.Sequence durationInFrames={D.quiz} name="2 Quiz + reveal">
            <QuizScene />
          </TransitionSeries.Sequence>
          <TransitionSeries.Transition presentation={slide({ direction: "from-bottom" })} timing={timing} />
          <TransitionSeries.Sequence durationInFrames={D.answer} name="3 Conclusion">
            <AnswerScene />
          </TransitionSeries.Sequence>
          <TransitionSeries.Transition presentation={fade()} timing={timing} />
          <TransitionSeries.Sequence durationInFrames={D.loop} name="4 Loop line">
            <LoopScene />
          </TransitionSeries.Sequence>
        </TransitionSeries>
        {/* no fade-out: the end flows straight back into frame 0 on replay */}
        <Audio src={staticFile("music/spring-in-my-step.mp3")} loop volume={0.055} />
      </AbsoluteFill>
    </Ctx.Provider>
  );
};
