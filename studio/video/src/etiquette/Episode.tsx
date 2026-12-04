/* Data-driven episode engine for 세대공감 에티캣 (2화~). Same 6-scene structure as Ep1. */
import React, { createContext, useContext } from "react";
import { AbsoluteFill, Easing, interpolate, Sequence, spring, staticFile, useCurrentFrame, useVideoConfig } from "remotion";
import { Audio } from "@remotion/media";
import { TransitionSeries, springTiming } from "@remotion/transitions";
import { slide } from "@remotion/transitions/slide";
import { wipe } from "@remotion/transitions/wipe";
import { fade } from "@remotion/transitions/fade";
import { FONT } from "../theme";
import { Pill, Sparkle, useSpring } from "../components";
import { Bujang, Camera, clamp, K, Mood, Office, OUTLINE, PersonIcon, Sawon, SpeechBubble, WallClock } from "./Ep1";

type Word = { w: string; s: number; e: number };
export type Clip = { dur: number; env: number[]; words: Word[] };
export type Timing = Record<string, Clip>;

type Bar = { name: string; v: number; c?: string };
type DataSpec =
  | { kind: "people"; pill: string; title: string; pct: number; label: string; sub?: string }
  | { kind: "bars"; pill?: string; title: string; bars: Bar[]; max: number; labelW?: number; crown?: string; card?: { t: string; v: string; pill?: string } };

export type EpisodeSpec = {
  no: number;
  timing: Timing;
  source: string;
  hook: { l1: string; l2: string; prop: { kind: "clock"; text: string } | { kind: "sign"; text: string; bg?: string }; headphones?: boolean };
  skit: { bubbleB: string; bubbleD: string; bMood: Mood; dMoodBefore?: Mood; vein?: boolean; headphonesUntilTurn?: boolean; prop?: { kind: "clock"; text: string } | { kind: "sign"; text: string; bg?: string } };
  data1: DataSpec;
  data2: DataSpec;
  answer: { stamp: string; color?: string; tip: string };
  cta: { l1: string; l2: string; opts: string[]; next: string };
};

export const Ctx = createContext<EpisodeSpec>(null as unknown as EpisodeSpec);
const useEp = () => useContext(Ctx);
export const BAR_COLORS = [K.mint, "#4aa3ff", K.amber, "#a77bff", K.coral];
const V = { n1: 4, b1: 8, n2: 6, n3: 6, n4: 6, n5: 6 };
const T = 10;
const dAt = (t: Timing) => V.b1 + t.b1.dur + 14;

export const epDurations = (t: Timing) => ({
  hook: V.n1 + t.n1.dur + 18,
  skit: dAt(t) + t.d1.dur + 16,
  data1: V.n2 + t.n2.dur + 18,
  data2: V.n3 + t.n3.dur + 20,
  answer: V.n4 + t.n4.dur + 18,
  cta: V.n5 + t.n5.dur + 44,
});
export const epTotal = (t: Timing) => Object.values(epDurations(t)).reduce((a, b) => a + b, 0) - T * 5;

/* ---------------------------------------------------------------- audio / captions */
export const Voice: React.FC<{ id: string; from: number }> = ({ id, from }) => {
  const { no } = useEp();
  return (
    <Sequence from={from} name={`voice ${id}`}>
      <Audio src={staticFile(`ep${no}/${id}.wav`)} />
    </Sequence>
  );
};
export const Sfx: React.FC<{ name: string; at: number; volume?: number }> = ({ name, at, volume = 0.5 }) => (
  <Sequence from={at} name={`sfx ${name}`}>
    <Audio src={staticFile(name.includes(".") ? `sfx/${name}` : `sfx/${name}.wav`)} volume={volume} />
  </Sequence>
);
export const useMouth = (id: string, from: number) => {
  const frame = useCurrentFrame();
  const env = useEp().timing[id].env;
  const i = frame - from;
  if (i < 0 || i >= env.length) return 0;
  const a = env[i] ?? 0;
  const b = env[i - 1] ?? a;
  return Math.min(1, (a * 0.65 + b * 0.35) * 1.15);
};

export const Badge: React.FC<{ dark?: boolean }> = ({ dark }) => (
  <div style={{ position: "absolute", top: 86, left: 0, right: 0, display: "flex", justifyContent: "center" }}>
    <Pill bg={dark ? "rgba(255,255,255,0.14)" : "rgba(29,39,71,0.1)"} color={dark ? K.white : K.navy} size={34}>
      세대공감 에티캣 #{useEp().no}
    </Pill>
  </div>
);

export const Source: React.FC<{ dark?: boolean }> = ({ dark }) => (
  <div
    style={{
      position: "absolute",
      bottom: 60,
      left: 60,
      right: 60,
      textAlign: "center",
      fontFamily: FONT,
      fontWeight: 600,
      fontSize: 27,
      lineHeight: 1.35,
      wordBreak: "keep-all",
      color: dark ? "rgba(255,255,255,0.6)" : "rgba(29,39,71,0.6)",
    }}
  >
    출처: {useEp().source}
  </div>
);

/** "*accent*" → coral span */
export const Accent: React.FC<{ text: string; color?: string }> = ({ text, color = K.coral }) => (
  <>
    {text.split("*").map((p, i) =>
      i % 2 ? (
        <span key={i} style={{ color }}>
          {p}
        </span>
      ) : (
        <React.Fragment key={i}>{p}</React.Fragment>
      ),
    )}
  </>
);

export const WordCaption: React.FC<{ id: string; from: number; speaker?: { name: string; color: string }; top?: number }> = ({ id, from, speaker, top = 1440 }) => {
  const frame = useCurrentFrame();
  const clip = useEp().timing[id];
  const pages: Word[][] = [];
  let cur: Word[] = [];
  let len = 0;
  clip.words.forEach((w) => {
    cur.push(w);
    len += w.w.length + 1;
    if (len >= 15 || /[,.?!]$/.test(w.w)) {
      pages.push(cur);
      cur = [];
      len = 0;
    }
  });
  if (cur.length) pages.push(cur);
  const f = frame - from;
  if (f < 0 || f > clip.dur + 10) return null;
  let pi = pages.findIndex((p, i) => f < (pages[i + 1]?.[0].s ?? Infinity) && f >= p[0].s - 2);
  if (pi < 0) pi = 0;
  const page = pages[pi];
  const pageIn = spring({ frame: f - page[0].s + 2, fps: 30, config: { damping: 14, mass: 0.4 } });
  return (
    <div style={{ position: "absolute", top, left: 50, right: 50, display: "flex", flexDirection: "column", alignItems: "center", gap: 14 }}>
      {speaker && (
        <div style={{ background: speaker.color, color: K.white, fontFamily: FONT, fontWeight: 900, fontSize: 36, padding: "6px 22px", borderRadius: 16, border: `4px solid ${K.ink}` }}>
          {speaker.name}
        </div>
      )}
      <div
        style={{
          textAlign: "center",
          fontFamily: FONT,
          fontWeight: 900,
          fontSize: 62,
          lineHeight: 1.3,
          letterSpacing: -1.5,
          wordBreak: "keep-all",
          background: "rgba(18,20,32,0.86)",
          borderRadius: 30,
          padding: "18px 26px",
          boxShadow: "0 14px 30px rgba(0,0,0,0.25)",
          transform: `scale(${0.9 + pageIn * 0.1})`,
          opacity: pageIn,
        }}
      >
        {page.map((w, i) => {
          const active = f >= w.s && f < w.e + 3;
          const past = f >= w.e;
          const pop = active ? interpolate(f - w.s, [0, 3, 6], [1, 1.12, 1.04], clamp) : 1;
          return (
            <span key={i} style={{ display: "inline-block", margin: "0 7px", color: active ? K.yellow : past ? K.white : "rgba(255,255,255,0.55)", transform: `scale(${pop})` }}>
              {w.w}
            </span>
          );
        })}
      </div>
    </div>
  );
};

/* ---------------------------------------------------------------- props */
const Sign: React.FC<{ x: number; y: number; text: string; bg?: string; scale?: number }> = ({ x, y, text, bg = K.yellow, scale = 1 }) => {
  const frame = useCurrentFrame();
  return (
    <g transform={`translate(${x},${y}) scale(${scale}) rotate(${Math.sin(frame / 20) * 1.5})`}>
      <rect x={-300} y={-110} width={600} height={220} rx={30} fill={K.ink} />
      <rect x={-284} y={-94} width={568} height={188} rx={22} fill={bg} />
      <circle cx={-250} cy={-62} r={10} fill={K.ink} opacity={0.4} />
      <circle cx={250} cy={-62} r={10} fill={K.ink} opacity={0.4} />
      <text x={0} y={30} textAnchor="middle" fontFamily={FONT} fontWeight={900} fontSize={Math.min(84, 560 / Math.max(1, [...text].length * 0.92))} fill={K.ink} letterSpacing={-3}>
        {text}
      </text>
    </g>
  );
};
export const PropView: React.FC<{ p: EpisodeSpec["hook"]["prop"]; x: number; y: number; scale?: number }> = ({ p, x, y, scale = 1 }) =>
  p.kind === "clock" ? <WallClock x={x} y={y} text={p.text} scale={scale} /> : <Sign x={x} y={y} text={p.text} bg={p.bg} scale={scale} />;

/* ---------------------------------------------------------------- scenes */
const HookScene: React.FC = () => {
  const ep = useEp();
  const frame = useCurrentFrame();
  // cover-ready: title, prop and character are all visible from frame 0 (frame 0 = Shorts/Reels thumbnail)
  const walkX = 540;
  const arrived = true;
  const settle = 1 - spring({ frame, fps: 30, config: { damping: 12 } });
  const pop = 1 + settle * 0.12;
  const head = 1;
  return (
    <AbsoluteFill style={{ background: K.wall, overflow: "hidden" }}>
      <Camera keys={[[0, 1.0, 540, 960], [40, 1.0, 540, 960], [140, 1.08, 540, 1000]]}>
        <svg viewBox="0 0 1080 1920" width={1080} height={1920} style={{ position: "absolute", inset: 0, overflow: "visible" }}>
          <Office />
          <g transform={`translate(540,640) scale(${pop})`}>
            <PropView p={ep.hook.prop} x={0} y={0} />
          </g>
          {!arrived &&
            [0, 1, 2, 3].map((i) => <rect key={i} x={walkX - 420 - i * 30} y={1000 + i * 70} width={220 - i * 30} height={14} rx={7} fill={K.ink} opacity={0.25} />)}
          <Sawon x={walkX} y={1060} s={0.95} lean={arrived ? 0 : 8} mood={arrived ? "neutral" : "happy"} headphones={ep.hook.headphones} />
        </svg>
      </Camera>
      <Badge />
      <div
        style={{
          position: "absolute",
          top: 180,
          left: 0,
          right: 0,
          textAlign: "center",
          fontFamily: FONT,
          fontWeight: 900,
          fontSize: 104,
          lineHeight: 1.1,
          letterSpacing: -3,
          color: K.navy,
          transform: `scale(${1 + settle * 0.08})`,
          opacity: head,
        }}
      >
        <span style={{ textShadow: OUTLINE }}>{ep.hook.l1}</span>
        <br />
        <span style={{ color: K.red, textShadow: OUTLINE }}>{ep.hook.l2}</span>
      </div>
      <WordCaption id="n1" from={V.n1} />
      <Voice id="n1" from={V.n1} />
      <Sfx name="whoosh" at={2} volume={0.4} />
      <Sfx name="pop" at={16} volume={0.45} />
      <Sfx name="ding" at={36} volume={0.3} />
    </AbsoluteFill>
  );
};

const SkitScene: React.FC = () => {
  const ep = useEp();
  const s = ep.skit;
  const frame = useCurrentFrame();
  const d1 = dAt(ep.timing);
  const bMouth = useMouth("b1", V.b1);
  const dMouth = useMouth("d1", d1);
  const turn = d1 - 8;
  const bujangTalking = frame < turn;
  const shake = s.bMood === "angry" && frame > 10 && frame < 30 ? Math.sin(frame * 2) * 6 : 0;
  const end = d1 + ep.timing.d1.dur;
  const phones = !!s.headphonesUntilTurn && frame < turn - 4;
  return (
    <AbsoluteFill style={{ background: K.wall, overflow: "hidden" }}>
      <Camera keys={[[0, 1.25, 330, 1000], [turn - 6, 1.3, 320, 980], [turn + 10, 1.25, 760, 1000], [end, 1.3, 770, 990], [end + 14, 1.0, 540, 960]]}>
        <svg viewBox="0 0 1080 1920" width={1080} height={1920} style={{ position: "absolute", inset: 0, overflow: "visible" }}>
          <Office />
          {s.prop && <PropView p={s.prop} x={540} y={650} scale={0.42} />}
          <g transform={`translate(${shake},0)`}>
            <Bujang x={320} y={980} s={0.95} mood={bujangTalking ? s.bMood : s.bMood === "happy" ? "surprised" : "surprised"} mouth={bMouth} vein={s.vein && bujangTalking && frame > 12} lookX={1} />
          </g>
          <rect x={20} y={1230} width={620} height={40} rx={10} fill="#8a5a3c" />
          <rect x={40} y={1270} width={580} height={400} fill="#a06d4b" />
          <rect x={90} y={1150} width={150} height={84} rx={8} fill="#2b3a66" />
          <rect x={360} y={1180} width={120} height={54} rx={10} fill={K.white} />
          <path d="M480,1192 q30,0 30,20 q0,20 -30,20" stroke={K.white} strokeWidth={10} fill="none" />
          <Sawon
            x={790}
            y={1010}
            s={0.95}
            mood={bujangTalking ? (phones ? "happy" : (s.dMoodBefore ?? "worried")) : "neutral"}
            mouth={dMouth}
            lookX={phones ? 1 : -1}
            headphones={phones}
            question={!bujangTalking && frame < turn + 60}
          />
        </svg>
      </Camera>
      <Badge />
      <SpeechBubble text={s.bubbleB} x={90} y={200} w={600} delay={V.b1 + 4} tail="left" color="#ffe1dc" out={turn - 4} />
      <SpeechBubble text={s.bubbleD} x={300} y={190} w={680} delay={turn + 6} tail="right" color="#fff5cc" />
      <WordCaption id="b1" from={V.b1} speaker={{ name: "50대 박 부장", color: K.suit }} top={1400} />
      <WordCaption id="d1" from={d1} speaker={{ name: "20대 김 사원", color: "#e0a21c" }} top={1400} />
      <Voice id="b1" from={V.b1} />
      <Voice id="d1" from={d1} />
      <Sfx name="thud" at={10} volume={0.35} />
      <Sfx name="whoosh" at={turn} volume={0.3} />
      <Sfx name="pop" at={turn + 6} volume={0.45} />
      <Sfx name="guitar-boing.mp3" at={end + 2} volume={0.9} />
    </AbsoluteFill>
  );
};

const PeopleData: React.FC<{ d: Extract<DataSpec, { kind: "people" }> }> = ({ d }) => {
  const frame = useCurrentFrame();
  const title = useSpring(4, 12, 0.5);
  const lit = Math.round(d.pct / 10);
  const pctT = interpolate(frame, [60, 120], [0, d.pct], { ...clamp, easing: Easing.out(Easing.cubic) });
  const labels = useSpring(122, 12, 0.5);
  return (
    <>
      <div style={{ position: "absolute", top: 190, left: 40, right: 40, textAlign: "center", transform: `translateY(${(1 - title) * 40}px)`, opacity: title }}>
        <Pill bg={K.navy} color={K.white} size={42}>
          {d.pill}
        </Pill>
        <div style={{ fontFamily: FONT, fontWeight: 900, fontSize: 74, color: K.ink, marginTop: 30, letterSpacing: -3, lineHeight: 1.15, wordBreak: "keep-all" }}>
          {d.title.split("/").map((l, i) => (
            <div key={i}>
              <Accent text={l.trim()} />
            </div>
          ))}
        </div>
      </div>
      <svg viewBox="0 0 1080 1920" style={{ position: "absolute", inset: 0 }}>
        {[...Array(10)].map((_, i) => {
          const on = interpolate(frame, [60 + i * 6, 66 + i * 6], [0, 1], clamp) * (i < lit ? 1 : 0);
          const pop = spring({ frame: frame - 24 - i * 3, fps: 30, config: { damping: 10, mass: 0.4 } });
          return (
            <g key={i} transform={`translate(0,${(1 - pop) * 60})`} opacity={pop}>
              <PersonIcon x={180 + (i % 5) * 180} y={660 + Math.floor(i / 5) * 190} on={on} />
            </g>
          );
        })}
      </svg>
      <div style={{ position: "absolute", top: 1010, left: 0, right: 0, textAlign: "center", fontFamily: FONT, fontWeight: 900, color: K.coral, fontSize: 190, letterSpacing: -6, lineHeight: 1 }}>
        {Math.round(pctT)}%
      </div>
      <div style={{ position: "absolute", top: 1220, left: 60, right: 60, textAlign: "center", transform: `scale(${labels})`, opacity: labels }}>
        <span style={{ display: "inline-block", background: K.coral, color: K.white, borderRadius: 26, padding: "16px 28px", fontFamily: FONT, fontWeight: 900, fontSize: 42, border: `5px solid ${K.ink}` }}>
          {d.label}
        </span>
        {d.sub && <div style={{ marginTop: 16, fontFamily: FONT, fontWeight: 700, fontSize: 34, color: "rgba(27,27,38,0.6)" }}>{d.sub}</div>}
      </div>
    </>
  );
};

const BarsData: React.FC<{ d: Extract<DataSpec, { kind: "bars" }>; cardAt: number }> = ({ d, cardAt }) => {
  const frame = useCurrentFrame();
  const title = useSpring(4, 12, 0.5);
  const card = useSpring(cardAt, 10, 0.5);
  const crown = useSpring(64, 9, 0.5);
  const dim = d.card ? interpolate(frame, [cardAt - 4, cardAt + 6], [1, 0.6], clamp) : 1;
  const labelW = d.labelW ?? 210;
  const barsTop = d.pill || d.crown ? 600 : 520;
  return (
    <>
      <div style={{ position: "absolute", top: 190, left: 40, right: 40, textAlign: "center", transform: `translateY(${(1 - title) * 40}px)`, opacity: title }}>
        {d.pill && (
          <div style={{ marginBottom: 26 }}>
            <Pill bg={K.navy} color={K.white} size={40}>
              {d.pill}
            </Pill>
          </div>
        )}
        <div style={{ fontFamily: FONT, fontWeight: 900, fontSize: 70, color: K.ink, letterSpacing: -2.5, lineHeight: 1.2, wordBreak: "keep-all" }}>
          {d.title.split("/").map((l, i) => (
            <div key={i}>
              <Accent text={l.trim()} />
            </div>
          ))}
        </div>
      </div>
      {d.crown && (
        <div style={{ position: "absolute", top: barsTop - 110, left: 0, right: 0, textAlign: "center", transform: `scale(${crown})`, opacity: dim }}>
          <Pill bg={K.yellow} color={K.ink} size={42} style={{ border: `5px solid ${K.ink}` }}>
            {d.crown}
          </Pill>
        </div>
      )}
      <div style={{ position: "absolute", top: barsTop, left: 70, right: 80, display: "flex", flexDirection: "column", gap: d.bars.length > 3 ? 32 : 44, opacity: dim }}>
        {d.bars.map((g, i) => {
          const grow = interpolate(frame, [14 + i * 8, 54 + i * 8], [0, 1], { ...clamp, easing: Easing.out(Easing.cubic) });
          return (
            <div key={g.name} style={{ display: "flex", alignItems: "center", gap: 18 }}>
              <div style={{ width: labelW, fontFamily: FONT, fontWeight: 800, fontSize: labelW > 240 ? 36 : 40, color: K.ink, textAlign: "right", lineHeight: 1.1, wordBreak: "keep-all" }}>{g.name}</div>
              <div style={{ flex: 1, height: d.bars.length > 3 ? 74 : 92, background: "#e7e1d3", borderRadius: 20, overflow: "hidden" }}>
                <div
                  style={{
                    width: `${(g.v / d.max) * 100 * grow}%`,
                    height: "100%",
                    background: g.c ?? BAR_COLORS[i % BAR_COLORS.length],
                    borderRadius: 20,
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "flex-end",
                    paddingRight: 18,
                    boxSizing: "border-box",
                    fontFamily: FONT,
                    fontWeight: 900,
                    fontSize: 40,
                    color: K.white,
                  }}
                >
                  {grow > 0.6 ? `${(g.v * grow).toFixed(1)}%` : ""}
                </div>
              </div>
            </div>
          );
        })}
      </div>
      {d.card && (
        <div
          style={{
            position: "absolute",
            top: 1070,
            left: 100,
            right: 100,
            background: K.white,
            border: `8px solid ${K.ink}`,
            borderRadius: 40,
            padding: "24px 30px",
            textAlign: "center",
            transform: `scale(${card}) rotate(${(1 - card) * -8 - 2}deg)`,
            opacity: card,
            boxShadow: "0 20px 0 rgba(0,0,0,0.12)",
          }}
        >
          <div style={{ fontFamily: FONT, fontWeight: 800, fontSize: 40, color: K.ink, wordBreak: "keep-all" }}>{d.card.t}</div>
          <div style={{ fontFamily: FONT, fontWeight: 900, fontSize: 60, color: "#7d55e0", marginTop: 8, letterSpacing: -2, wordBreak: "keep-all" }}>{d.card.v}</div>
          {d.card.pill && (
            <div style={{ marginTop: 12 }}>
              <Pill bg="#efe8ff" color="#5b3bb5" size={34}>
                {d.card.pill}
              </Pill>
            </div>
          )}
        </div>
      )}
    </>
  );
};

const DataScene: React.FC<{ which: "data1" | "data2" }> = ({ which }) => {
  const ep = useEp();
  const id = which === "data1" ? "n2" : "n3";
  const d = ep[which];
  const clip = ep.timing[id];
  const cardAt = V.n2 + Math.round(clip.dur * 0.55);
  return (
    <AbsoluteFill style={{ background: K.cream, overflow: "hidden" }}>
      <Badge />
      {d.kind === "people" ? <PeopleData d={d} /> : <BarsData d={d} cardAt={cardAt} />}
      <WordCaption id={id} from={V.n2} top={1450} />
      <Source />
      <Voice id={id} from={V.n2} />
      {d.kind === "people" ? (
        [...Array(Math.round(d.pct / 10))].map((_, i) => <Sfx key={i} name="pop" at={60 + i * 6} volume={0.22} />)
      ) : (
        <>
          <Sfx name="whoosh" at={14} volume={0.25} />
          {d.card && <Sfx name="ding" at={cardAt} volume={0.35} />}
        </>
      )}
    </AbsoluteFill>
  );
};

const AnswerScene: React.FC = () => {
  const ep = useEp();
  const frame = useCurrentFrame();
  const stamp = useSpring(18, 9, 0.6);
  const tip = useSpring(64, 11, 0.5);
  const color = ep.answer.color ?? K.green;
  return (
    <AbsoluteFill style={{ background: `linear-gradient(180deg, ${K.navy} 0%, ${K.navy2} 100%)`, overflow: "hidden" }}>
      <svg viewBox="0 0 1080 1920" style={{ position: "absolute", inset: 0 }}>
        <defs>
          <radialGradient id="glow">
            <stop offset="0%" stopColor="#ffd84a" stopOpacity={0.55} />
            <stop offset="100%" stopColor="#ffd84a" stopOpacity={0} />
          </radialGradient>
        </defs>
        <g transform={`translate(540,470) rotate(${frame / 2}) scale(${stamp})`} opacity={0.35}>
          {[...Array(12)].map((_, i) => (
            <path key={i} d="M0,0 L-60,-900 L60,-900Z" fill="#ffd84a" transform={`rotate(${i * 30})`} />
          ))}
        </g>
        <circle cx={540} cy={470} r={520 * stamp} fill="url(#glow)" />
        <Bujang x={270} y={1160} s={0.7} mood={frame > 64 ? "happy" : "smug"} lookX={1} />
        <Sawon x={810} y={1170} s={0.7} mood={frame > 64 ? "happy" : "neutral"} lookX={-1} />
        {frame > 70 &&
          [0, 1, 2].map((i) => {
            const h = spring({ frame: frame - 70 - i * 5, fps: 30, config: { damping: 12 } });
            return (
              <g key={i} transform={`translate(${470 + i * 70},${950 - h * (80 + i * 30)}) scale(${h * 1.1})`}>
                <path d="M0,10 C-30,-20 -60,10 0,50 C60,10 30,-20 0,10Z" fill={K.coral} />
              </g>
            );
          })}
        <Sparkle x={160} y={420} size={26} color={K.yellow} delay={20} />
        <Sparkle x={930} y={520} size={20} color={K.white} delay={26} />
      </svg>
      <Badge dark />
      <div style={{ position: "absolute", top: 190, left: 0, right: 0, textAlign: "center", fontFamily: FONT, fontWeight: 900, fontSize: 80, color: K.white }}>결론!</div>
      <div style={{ position: "absolute", top: 330, left: 0, right: 0, textAlign: "center", transform: `scale(${interpolate(stamp, [0, 1], [2.4, 1])}) rotate(-4deg)`, opacity: stamp }}>
        <div style={{ display: "inline-block", background: K.white, border: `12px solid ${color}`, borderRadius: 36, padding: "22px 46px", fontFamily: FONT, fontWeight: 900, fontSize: 96, color, letterSpacing: -3 }}>
          {ep.answer.stamp}
        </div>
      </div>
      <div style={{ position: "absolute", top: 560, left: 90, right: 90, textAlign: "center", transform: `translateY(${(1 - tip) * 60}px)`, opacity: tip }}>
        <div style={{ background: K.yellow, borderRadius: 30, border: `6px solid ${K.ink}`, padding: "22px 30px", fontFamily: FONT, fontWeight: 900, fontSize: 54, color: K.ink, letterSpacing: -2, wordBreak: "keep-all" }}>
          {ep.answer.tip}
        </div>
      </div>
      <WordCaption id="n4" from={V.n4} top={1450} />
      <Voice id="n4" from={V.n4} />
      <Sfx name="ding" at={18} volume={0.5} />
      <Sfx name="pop" at={64} volume={0.4} />
    </AbsoluteFill>
  );
};

const CtaScene: React.FC = () => {
  const ep = useEp();
  const frame = useCurrentFrame();
  const head = useSpring(4, 11, 0.5);
  const next = useSpring(70, 11, 0.6);
  return (
    <AbsoluteFill style={{ background: `linear-gradient(180deg, ${K.navy} 0%, ${K.navy2} 100%)`, overflow: "hidden" }}>
      <Badge dark />
      <div
        style={{
          position: "absolute",
          top: 210,
          left: 40,
          right: 40,
          textAlign: "center",
          fontFamily: FONT,
          fontWeight: 900,
          fontSize: 90,
          lineHeight: 1.15,
          letterSpacing: -3,
          color: K.white,
          wordBreak: "keep-all",
          transform: `scale(${0.8 + head * 0.2})`,
          opacity: head,
        }}
      >
        {ep.cta.l1}
        <br />
        <Accent text={ep.cta.l2} color={K.yellow} />
      </div>
      <div style={{ position: "absolute", top: 560, left: 110, right: 110, display: "grid", gridTemplateColumns: "1fr 1fr", gap: 30 }}>
        {ep.cta.opts.map((o, i) => {
          const s = spring({ frame: frame - 16 - i * 6, fps: 30, config: { damping: 10, mass: 0.45 } });
          const wob = Math.sin((frame + i * 9) / 7) * 2;
          return (
            <div
              key={o}
              style={{
                background: K.white,
                border: `6px solid ${K.ink}`,
                borderRadius: 30,
                padding: "30px 0",
                textAlign: "center",
                fontFamily: FONT,
                fontWeight: 900,
                fontSize: o.length > 5 ? 44 : 52,
                color: K.ink,
                transform: `scale(${s}) rotate(${wob}deg)`,
                boxShadow: "0 12px 0 rgba(0,0,0,0.25)",
              }}
            >
              💬 {o}
            </div>
          );
        })}
      </div>
      <div style={{ position: "absolute", top: 1010, left: 40, right: 40, textAlign: "center", transform: `translateY(${(1 - next) * 60}px)`, opacity: next }}>
        <div style={{ fontFamily: FONT, fontWeight: 700, fontSize: 38, color: "rgba(255,255,255,0.7)", marginBottom: 16 }}>다음 편 예고</div>
        <Pill bg={K.amber} color={K.ink} size={46}>
          {ep.cta.next}
        </Pill>
      </div>
      <div style={{ position: "absolute", top: 1290, left: 0, right: 0, textAlign: "center", fontFamily: FONT, fontWeight: 800, fontSize: 40, color: "rgba(255,255,255,0.75)", opacity: next }}>
        세대공감 에티캣 · @eticat2080
      </div>
      <WordCaption id="n5" from={V.n5} top={1450} />
      <Source dark />
      <Voice id="n5" from={V.n5} />
      <Sfx name="pop" at={16} volume={0.35} />
    </AbsoluteFill>
  );
};

const timing = springTiming({ config: { damping: 200 }, durationInFrames: T });

export const Episode: React.FC<{ spec: EpisodeSpec }> = ({ spec }) => {
  const { durationInFrames } = useVideoConfig();
  const D = epDurations(spec.timing);
  return (
    <Ctx.Provider value={spec}>
      <AbsoluteFill style={{ background: "#000" }}>
        <TransitionSeries>
          <TransitionSeries.Sequence durationInFrames={D.hook} name="1 Hook">
            <HookScene />
          </TransitionSeries.Sequence>
          <TransitionSeries.Transition presentation={fade()} timing={timing} />
          <TransitionSeries.Sequence durationInFrames={D.skit} name="2 Skit">
            <SkitScene />
          </TransitionSeries.Sequence>
          <TransitionSeries.Transition presentation={wipe({ direction: "from-top" })} timing={timing} />
          <TransitionSeries.Sequence durationInFrames={D.data1} name="3 Data1">
            <DataScene which="data1" />
          </TransitionSeries.Sequence>
          <TransitionSeries.Transition presentation={slide({ direction: "from-right" })} timing={timing} />
          <TransitionSeries.Sequence durationInFrames={D.data2} name="4 Data2">
            <DataScene which="data2" />
          </TransitionSeries.Sequence>
          <TransitionSeries.Transition presentation={wipe({ direction: "from-bottom" })} timing={timing} />
          <TransitionSeries.Sequence durationInFrames={D.answer} name="5 Answer">
            <AnswerScene />
          </TransitionSeries.Sequence>
          <TransitionSeries.Transition presentation={slide({ direction: "from-bottom" })} timing={timing} />
          <TransitionSeries.Sequence durationInFrames={D.cta} name="6 CTA">
            <CtaScene />
          </TransitionSeries.Sequence>
        </TransitionSeries>
        <Audio
          src={staticFile("music/spring-in-my-step.mp3")}
          loop
          volume={(f) => interpolate(f, [0, 10, durationInFrames - 30, durationInFrames], [0, 0.055, 0.055, 0], clamp)}
        />
      </AbsoluteFill>
    </Ctx.Provider>
  );
};
