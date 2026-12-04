import React from "react";
import {
  AbsoluteFill,
  Easing,
  interpolate,
  Sequence,
  spring,
  staticFile,
  useCurrentFrame,
  useVideoConfig,
} from "remotion";
import { Audio } from "@remotion/media";
import { TransitionSeries, springTiming } from "@remotion/transitions";
import { slide } from "@remotion/transitions/slide";
import { wipe } from "@remotion/transitions/wipe";
import { fade } from "@remotion/transitions/fade";
import { FONT } from "../theme";
import { Pill, Sparkle, useSpring } from "../components";
import timingData from "./ep1-timing.json";

type Word = { w: string; s: number; e: number };
type Clip = { dur: number; env: number[]; words: Word[] };
const TIMING = timingData as unknown as Record<string, Clip>;

export const K = {
  navy: "#1d2747",
  navy2: "#2d3a68",
  wall: "#e8eef8",
  wall2: "#d6e0f0",
  floor: "#b7c3da",
  cream: "#fbf6ec",
  coral: "#ff6150",
  amber: "#ffb43f",
  yellow: "#ffd84a",
  mint: "#2fc79f",
  green: "#22b267",
  red: "#ff4f5a",
  ink: "#1b1b26",
  white: "#ffffff",
  skin: "#ffd7bb",
  skinShade: "#f1b893",
  suit: "#2f3c62",
  suitDark: "#232d4b",
  sky: "#9fd0ff",
};
export const OUTLINE = [...Array(16)].map((_, i) => `${Math.round(Math.cos((i / 16) * Math.PI * 2) * 7)}px ${Math.round(Math.sin((i / 16) * Math.PI * 2) * 7)}px 0 #fff`).join(", ") + ", 0 10px 0 rgba(0,0,0,0.12)";
export const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;

/* ---------------------------------------------------------------- timeline */
// voice start frames inside each scene
const V = { n1: 4, b1: 8, d1: 152, n2: 6, n3: 6, n4: 6, n5: 6 };
export const EP1 = {
  hook: V.n1 + TIMING.n1.dur + 18,
  skit: V.d1 + TIMING.d1.dur + 16,
  data1: V.n2 + TIMING.n2.dur + 16,
  data2: V.n3 + TIMING.n3.dur + 18,
  answer: V.n4 + TIMING.n4.dur + 18,
  cta: V.n5 + TIMING.n5.dur + 44,
};
const T = 10;
export const EP1_TOTAL = Object.values(EP1).reduce((a, b) => a + b, 0) - T * 5;

/* ---------------------------------------------------------------- audio */
const Voice: React.FC<{ id: string; from: number }> = ({ id, from }) => (
  <Sequence from={from} name={`voice ${id}`}>
    <Audio src={staticFile(`ep1/${id}.wav`)} />
  </Sequence>
);
const Sfx: React.FC<{ name: string; at: number; volume?: number }> = ({ name, at, volume = 0.5 }) => (
  <Sequence from={at} name={`sfx ${name}`}>
    <Audio src={staticFile(name.includes(".") ? `sfx/${name}` : `sfx/${name}.wav`)} volume={volume} />
  </Sequence>
);

/** loudness of a voice clip at the current frame (0..1), used for lip sync */
const useMouth = (id: string, from: number) => {
  const frame = useCurrentFrame();
  const env = TIMING[id].env;
  const i = frame - from;
  if (i < 0 || i >= env.length) return 0;
  // light smoothing so the mouth doesn't flicker
  const a = env[i] ?? 0;
  const b = env[i - 1] ?? a;
  return Math.min(1, (a * 0.65 + b * 0.35) * 1.15);
};

/* ---------------------------------------------------------------- camera */
export const Camera: React.FC<{ keys: [number, number, number, number][]; children: React.ReactNode }> = ({ keys, children }) => {
  // keys: [frame, scale, focusX, focusY]
  const frame = useCurrentFrame();
  const fr = keys.map((k) => k[0]);
  const ease = { ...clamp, easing: Easing.inOut(Easing.cubic) };
  const s = interpolate(frame, fr, keys.map((k) => k[1]), ease);
  const fx = interpolate(frame, fr, keys.map((k) => k[2]), ease);
  const fy = interpolate(frame, fr, keys.map((k) => k[3]), ease);
  return (
    <AbsoluteFill style={{ transform: `translate(${540 - fx * s}px, ${960 - fy * s}px) scale(${s})`, transformOrigin: "0 0" }}>
      {children}
    </AbsoluteFill>
  );
};

/* ---------------------------------------------------------------- characters */
export type Mood = "neutral" | "angry" | "surprised" | "happy" | "smug" | "worried";

const Face: React.FC<{ mood: Mood; mouth: number; hair: string; glasses?: boolean; mustache?: boolean; lookX?: number }> = ({
  mood,
  mouth,
  hair,
  glasses,
  mustache,
  lookX = 0,
}) => {
  const frame = useCurrentFrame();
  const blink = frame % 90 > 85 && mood !== "happy";
  const ex = lookX * 8;
  const browY = mood === "surprised" ? -14 : 0;
  return (
    <g>
      {/* brows */}
      <g stroke={hair} strokeWidth={11} strokeLinecap="round" fill="none">
        {mood === "angry" ? (
          <>
            <path d="M-88,-24 L-30,-2" />
            <path d="M30,-2 L88,-24" />
          </>
        ) : mood === "worried" ? (
          <>
            <path d="M-86,-4 L-32,-20" />
            <path d="M32,-20 L86,-4" />
          </>
        ) : (
          <>
            <path d={`M-84,${-8 + browY} Q-58,${-24 + browY} -32,${-10 + browY}`} />
            <path d={`M32,${-10 + browY} Q58,${-24 + browY} 84,${-8 + browY}`} />
          </>
        )}
      </g>
      {/* eyes */}
      {mood === "happy" ? (
        <g stroke={K.ink} strokeWidth={9} strokeLinecap="round" fill="none">
          <path d="M-78,40 q22,-26 44,0" />
          <path d="M34,40 q22,-26 44,0" />
        </g>
      ) : mood === "surprised" ? (
        <g>
          <circle cx={-56} cy={36} r={24} fill={K.white} stroke={K.ink} strokeWidth={5} />
          <circle cx={56} cy={36} r={24} fill={K.white} stroke={K.ink} strokeWidth={5} />
          <circle cx={-56 + ex} cy={38} r={10} fill={K.ink} />
          <circle cx={56 + ex} cy={38} r={10} fill={K.ink} />
        </g>
      ) : (
        <g fill={K.ink}>
          <ellipse cx={-56 + ex} cy={38} rx={13} ry={blink ? 2 : mood === "smug" ? 9 : 17} />
          <ellipse cx={56 + ex} cy={38} rx={13} ry={blink ? 2 : mood === "smug" ? 9 : 17} />
          {!blink && (
            <>
              <circle cx={-51 + ex} cy={30} r={4} fill={K.white} />
              <circle cx={61 + ex} cy={30} r={4} fill={K.white} />
            </>
          )}
        </g>
      )}
      {glasses && (
        <g stroke={K.ink} strokeWidth={7} fill="rgba(255,255,255,0.18)">
          <rect x={-104} y={6} width={88} height={62} rx={16} />
          <rect x={16} y={6} width={88} height={62} rx={16} />
          <path d="M-16,30 Q0,22 16,30" fill="none" />
        </g>
      )}
      {/* cheeks */}
      <ellipse cx={-84} cy={88} rx={22} ry={12} fill="#ff9c9c" opacity={mood === "angry" ? 0.9 : 0.5} />
      <ellipse cx={84} cy={88} rx={22} ry={12} fill="#ff9c9c" opacity={mood === "angry" ? 0.9 : 0.5} />
      {/* mouth */}
      {mouth > 0.08 ? (
        <g>
          <ellipse cx={0} cy={112} rx={20 + mouth * 10} ry={5 + mouth * 20} fill="#6e2430" />
          <ellipse cx={0} cy={118 + mouth * 10} rx={12 + mouth * 4} ry={3 + mouth * 6} fill="#ff7d8a" />
        </g>
      ) : mood === "angry" || mood === "worried" ? (
        <path d="M-30,118 q30,-18 60,0" stroke={K.ink} strokeWidth={8} fill="none" strokeLinecap="round" />
      ) : mood === "surprised" ? (
        <ellipse cx={0} cy={114} rx={14} ry={18} fill="#6e2430" />
      ) : mood === "smug" ? (
        <path d="M-30,108 q30,16 60,-8" stroke={K.ink} strokeWidth={8} fill="none" strokeLinecap="round" />
      ) : (
        <path d="M-36,102 q36,34 72,0" stroke={K.ink} strokeWidth={8} fill={mood === "happy" ? "#6e2430" : "none"} strokeLinecap="round" />
      )}
      {mustache && <path d="M-46,92 q24,-16 46,-2 q22,-14 46,2 q-20,14 -46,4 q-26,10 -46,-4Z" fill="#6a625c" />}
    </g>
  );
};

export const Sawon: React.FC<{ mood?: Mood; mouth?: number; x: number; y: number; s?: number; lean?: number; lookX?: number; sweat?: boolean; question?: boolean; headphones?: boolean }> = ({
  mood = "neutral",
  mouth = 0,
  x,
  y,
  s = 1,
  lean = 0,
  lookX = 0,
  sweat,
  question,
  headphones,
}) => {
  const frame = useCurrentFrame();
  const bob = Math.sin(frame / 12) * 4 + mouth * 6;
  const hair = "#3a2418";
  return (
    <g transform={`translate(${x},${y + bob}) scale(${s}) rotate(${lean})`}>
      {/* back hair (bob cut) */}
      <path d="M-160,40 C-175,-150 175,-150 160,40 L160,150 Q150,175 120,170 L-120,170 Q-150,175 -160,150Z" fill={hair} />
      {/* body: white tee + yellow cardigan */}
      <path d="M-215,440 C-215,255 -125,195 0,195 C125,195 215,255 215,440Z" fill={K.yellow} />
      <path d="M-70,200 C-50,300 50,300 70,200 L60,440 L-60,440Z" fill={K.white} />
      <path d="M-70,200 L-60,440 M70,200 L60,440" stroke="#e8b52e" strokeWidth={8} />
      {[270, 330, 390].map((by) => (
        <circle key={by} cx={-48} cy={by} r={7} fill="#e8b52e" />
      ))}
      {/* lanyard + ID card */}
      <path d="M-40,200 L-12,330 M40,200 L12,330" stroke="#3a7bd5" strokeWidth={9} />
      <rect x={-34} y={322} width={68} height={90} rx={10} fill={K.white} stroke="#3a7bd5" strokeWidth={6} />
      <rect x={-20} y={340} width={40} height={30} rx={6} fill="#bcd6ff" />
      <rect x={-22} y={380} width={44} height={8} rx={4} fill="#9aa6bd" />
      {/* neck + head */}
      <rect x={-32} y={130} width={64} height={74} rx={20} fill={K.skinShade} />
      <ellipse cx={0} cy={40} rx={130} ry={138} fill={K.skin} />
      {/* bangs */}
      <path d="M-138,30 C-150,-120 -40,-150 20,-140 C120,-128 155,-50 138,30 C125,-10 90,-40 40,-48 C20,-30 -20,-20 -60,-30 C-100,-36 -125,0 -138,30Z" fill={hair} />
      <circle cx={112} cy={-36} r={18} fill={K.coral} />
      <Face mood={mood} mouth={mouth} hair={hair} lookX={lookX} />
      {headphones && (
        <g>
          <path d="M-142,30 C-150,-170 150,-170 142,30" stroke={K.ink} strokeWidth={26} fill="none" strokeLinecap="round" />
          <rect x={-176} y={-10} width={62} height={104} rx={26} fill={K.coral} stroke={K.ink} strokeWidth={8} />
          <rect x={114} y={-10} width={62} height={104} rx={26} fill={K.coral} stroke={K.ink} strokeWidth={8} />
          {[0, 1].map((i) => {
            const t = ((frame + i * 15) % 30) / 30;
            return (
              <text key={i} x={190 + t * 40} y={-40 - t * 60} fontSize={56} fontFamily={FONT} fontWeight={900} fill={K.navy} opacity={1 - t}>
                ♪
              </text>
            );
          })}
        </g>
      )}
      {sweat && (
        <path d={`M150,${-40 + (frame % 20)} q14,26 0,36 q-14,-10 0,-36Z`} fill="#7cc4ff" stroke={K.white} strokeWidth={4} />
      )}
      {question && (
        <g fontFamily={FONT} fontWeight={900} fill={K.coral} stroke={K.white} strokeWidth={6} paintOrder="stroke">
          <text x={150} y={-110} fontSize={90} transform={`rotate(${Math.sin(frame / 6) * 8},170,-140)`}>
            ?
          </text>
          <text x={200} y={-40} fontSize={64} transform={`rotate(${Math.cos(frame / 6) * 10},215,-60)`}>
            ?
          </text>
        </g>
      )}
    </g>
  );
};

export const Bujang: React.FC<{ mood?: Mood; mouth?: number; x: number; y: number; s?: number; watch?: number; lookX?: number; vein?: boolean }> = ({
  mood = "neutral",
  mouth = 0,
  x,
  y,
  s = 1,
  watch = 0,
  lookX = 0,
  vein,
}) => {
  const frame = useCurrentFrame();
  const bob = Math.sin(frame / 15) * 3 + mouth * 5;
  const hair = "#8e8a86";
  const tap = watch > 0 ? Math.max(0, Math.sin(frame / 3)) * 10 : 0;
  return (
    <g transform={`translate(${x},${y + bob}) scale(${s})`}>
      {/* suit body (a bit wider) */}
      <path d="M-235,440 C-235,250 -135,190 0,190 C135,190 235,250 235,440Z" fill={K.suit} />
      <path d="M-80,196 L0,330 L80,196 L50,190 L0,250 L-50,190Z" fill={K.white} />
      <path d="M0,258 L-24,282 L0,420 L24,282Z" fill={K.coral} />
      <path d="M-14,252 L14,252 L0,278Z" fill="#d8443a" />
      <path d="M-80,196 L-20,360 L-110,300Z M80,196 L20,360 L110,300Z" fill={K.suitDark} />
      <rect x={120} y={300} width={60} height={10} rx={5} fill={K.white} opacity={0.8} />
      {/* neck + head */}
      <rect x={-34} y={128} width={68} height={74} rx={20} fill={K.skinShade} />
      <ellipse cx={-132} cy={52} rx={24} ry={34} fill={K.skin} />
      <ellipse cx={132} cy={52} rx={24} ry={34} fill={K.skin} />
      <ellipse cx={0} cy={36} rx={132} ry={142} fill={K.skin} />
      {/* receding gray hair */}
      <path d="M-134,40 C-150,-40 -120,-100 -70,-112 C-90,-80 -110,-30 -112,40Z" fill={hair} />
      <path d="M134,40 C150,-40 120,-100 70,-112 C90,-80 110,-30 112,40Z" fill={hair} />
      <path d="M-50,-104 Q0,-128 50,-104" stroke={hair} strokeWidth={10} fill="none" strokeLinecap="round" />
      <path d="M-30,-90 Q0,-104 30,-90" stroke={hair} strokeWidth={7} fill="none" strokeLinecap="round" opacity={0.7} />
      {/* forehead lines */}
      <path d="M-50,-58 q50,-12 100,0" stroke={K.skinShade} strokeWidth={6} fill="none" strokeLinecap="round" />
      <Face mood={mood} mouth={mouth} hair="#5d5752" glasses mustache lookX={lookX} />
      {vein && (
        <g transform={`translate(96,-78) scale(${1 + Math.sin(frame / 3) * 0.12})`} stroke={K.red} strokeWidth={9} strokeLinecap="round" fill="none">
          <path d="M-22,-6 q10,0 14,-14 M6,-22 q0,10 14,14 M22,6 q-10,0 -14,14 M-6,22 q0,-10 -14,-14" />
        </g>
      )}
      {/* arm raised to tap the wristwatch */}
      {watch > 0 && (
        <g transform={`translate(0,${(1 - watch) * 260})`} opacity={watch}>
          <path d="M-190,440 C-190,330 -120,290 -30,300" stroke={K.suit} strokeWidth={72} fill="none" strokeLinecap="round" />
          <rect x={-60} y={276} width={46} height={50} rx={10} fill="#c9a24a" />
          <rect x={-54} y={283} width={34} height={36} rx={7} fill={K.white} />
          <circle cx={6} cy={300} r={36} fill={K.skin} />
          <g transform={`translate(70,${250 - tap}) rotate(-20)`}>
            <rect x={-12} y={0} width={24} height={60} rx={12} fill={K.skin} />
          </g>
        </g>
      )}
    </g>
  );
};

/* ---------------------------------------------------------------- UI */
const Badge: React.FC<{ dark?: boolean }> = ({ dark }) => (
  <div style={{ position: "absolute", top: 86, left: 0, right: 0, display: "flex", justifyContent: "center" }}>
    <Pill bg={dark ? "rgba(255,255,255,0.14)" : "rgba(29,39,71,0.1)"} color={dark ? K.white : K.navy} size={34}>
      세대공감 에티캣 #1
    </Pill>
  </div>
);

/** word-by-word karaoke captions, paged so each page fits ~2 lines */
const WordCaption: React.FC<{ id: string; from: number; speaker?: { name: string; color: string }; top?: number }> = ({
  id,
  from,
  speaker,
  top = 1440,
}) => {
  const frame = useCurrentFrame();
  const words = TIMING[id].words;
  const pages: Word[][] = [];
  let cur: Word[] = [];
  let len = 0;
  words.forEach((w) => {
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
  if (f < 0 || f > TIMING[id].dur + 10) return null;
  let pi = pages.findIndex((p, i) => f < (pages[i + 1]?.[0].s ?? Infinity) && f >= p[0].s - 2);
  if (pi < 0) pi = 0;
  const page = pages[pi];
  const pageIn = spring({ frame: f - page[0].s + 2, fps: 30, config: { damping: 14, mass: 0.4 } });
  return (
    <div style={{ position: "absolute", top, left: 50, right: 50, display: "flex", flexDirection: "column", alignItems: "center", gap: 14 }}>
      {speaker && (
        <div
          style={{
            background: speaker.color,
            color: K.white,
            fontFamily: FONT,
            fontWeight: 900,
            fontSize: 36,
            padding: "6px 22px",
            borderRadius: 16,
            border: `4px solid ${K.ink}`,
          }}
        >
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
            <span
              key={i}
              style={{
                display: "inline-block",
                margin: "0 7px",
                color: active ? K.yellow : past ? K.white : "rgba(255,255,255,0.55)",
                transform: `scale(${pop})`,
              }}
            >
              {w.w}
            </span>
          );
        })}
      </div>
    </div>
  );
};

const Source: React.FC<{ dark?: boolean }> = ({ dark }) => (
  <div
    style={{
      position: "absolute",
      bottom: 70,
      left: 0,
      right: 0,
      textAlign: "center",
      fontFamily: FONT,
      fontWeight: 600,
      fontSize: 28,
      color: dark ? "rgba(255,255,255,0.6)" : "rgba(29,39,71,0.6)",
    }}
  >
    출처: 피앰아이(PMI) 직장 내 세대 인식 조사, 2023.7 · 전국 만 20~69세 3,000명
  </div>
);

export const SpeechBubble: React.FC<{ text: string; x: number; y: number; w: number; delay: number; tail: "left" | "right"; color?: string; out?: number }> = ({
  text,
  x,
  y,
  w,
  delay,
  tail,
  color = K.white,
  out = 99999,
}) => {
  const frame = useCurrentFrame();
  const sIn = useSpring(delay, 10, 0.45);
  const sOut = interpolate(frame, [out, out + 6], [1, 0], clamp);
  const s = sIn * sOut;
  if (s <= 0.001) return null;
  return (
    <div style={{ position: "absolute", left: x, top: y, width: w, transform: `scale(${s})`, transformOrigin: tail === "left" ? "20% 120%" : "80% 120%" }}>
      <div
        style={{
          background: color,
          border: `7px solid ${K.ink}`,
          borderRadius: 46,
          padding: "26px 34px",
          fontFamily: FONT,
          fontWeight: 900,
          fontSize: 60,
          lineHeight: 1.25,
          letterSpacing: -2,
          color: K.ink,
          textAlign: "center",
          wordBreak: "keep-all",
          boxShadow: "0 16px 0 rgba(0,0,0,0.12)",
        }}
      >
        {text}
      </div>
      <svg width={90} height={70} style={{ position: "absolute", bottom: -58, [tail]: 70 } as React.CSSProperties}>
        <path d={tail === "left" ? "M8,0 L76,0 L12,62Z" : "M14,0 L82,0 L78,62Z"} fill={color} stroke={K.ink} strokeWidth={7} strokeLinejoin="round" />
        <rect x={10} y={-10} width={70} height={16} fill={color} />
      </svg>
    </div>
  );
};

/* ---------------------------------------------------------------- shared backdrops */
export const Office: React.FC<{ daylight?: number }> = ({ daylight = 1 }) => (
  <g>
    <rect x={-600} y={-400} width={2280} height={2000} fill={K.wall} />
    <rect x={-600} y={1250} width={2280} height={900} fill={K.floor} />
    <rect x={-600} y={1240} width={2280} height={20} fill="#9eabc6" />
    {/* windows */}
    {[-420, 100, 620].map((wx) => (
      <g key={wx}>
        <rect x={wx} y={260} width={420} height={520} rx={18} fill={K.sky} opacity={daylight} />
        <circle cx={wx + 320} cy={360} r={50} fill="#fff3b0" opacity={0.9 * daylight} />
        <rect x={wx + 30} y={600} width={80} height={180} fill="#cfe4fb" />
        <rect x={wx + 130} y={540} width={90} height={240} fill="#bcd7f5" />
        <rect x={wx + 240} y={630} width={70} height={150} fill="#cfe4fb" />
        <rect x={wx} y={260} width={420} height={520} rx={18} fill="none" stroke="#8c9bbb" strokeWidth={16} />
        <path d={`M${wx + 210},260 L${wx + 210},780`} stroke="#8c9bbb" strokeWidth={12} />
      </g>
    ))}
    {/* plant */}
    <g transform="translate(1000,1080)">
      <rect x={-50} y={60} width={100} height={110} rx={14} fill="#e98b5e" />
      {[-40, -10, 20, 45].map((a, i) => (
        <ellipse key={i} cx={Math.sin(a / 30) * 60} cy={-10 - i * 18} rx={28} ry={70} fill={i % 2 ? "#3bb07a" : "#2f9a68"} transform={`rotate(${a})`} />
      ))}
    </g>
  </g>
);

export const WallClock: React.FC<{ x: number; y: number; text: string; color?: string; scale?: number }> = ({ x, y, text, color = K.red, scale = 1 }) => {
  const frame = useCurrentFrame();
  const [h, m] = text.split(":");
  return (
    <g transform={`translate(${x},${y}) scale(${scale})`}>
      <rect x={-250} y={-100} width={500} height={200} rx={36} fill={K.ink} />
      <rect x={-226} y={-76} width={452} height={152} rx={20} fill="#0d0f18" />
      <text x={0} y={52} textAnchor="middle" fontFamily={FONT} fontWeight={900} fontSize={140} fill={color} letterSpacing={6}>
        {h}
        <tspan opacity={frame % 30 < 15 ? 1 : 0.25}>:</tspan>
        {m}
      </text>
    </g>
  );
};

/* ---------------------------------------------------------------- scenes */
const HookScene: React.FC = () => {
  const frame = useCurrentFrame();
  const runX = 540; // cover-ready: everything visible from frame 0 (frame 0 = Shorts/Reels thumbnail)
  const arrived = true;
  const minute = "59";
  const flip = spring({ frame: frame - 22, fps: 30, config: { damping: 9 } });
  const head = 1;
  const settle = 1 + (1 - spring({ frame, fps: 30, config: { damping: 12 } })) * 0.08;
  const lines = arrived ? 0 : 1;
  return (
    <AbsoluteFill style={{ background: K.wall, overflow: "hidden" }}>
      <Camera keys={[[0, 1.0, 540, 960], [40, 1.0, 540, 960], [120, 1.08, 540, 1000]]}>
        <svg viewBox="0 0 1080 1920" width={1080} height={1920} style={{ position: "absolute", inset: 0, overflow: "visible" }}>
          <Office />
          <g transform={`translate(540,600) scale(${1 + (1 - flip) * 0.15 * (frame >= 22 ? 1 : 0)})`}>
            <WallClock x={0} y={0} text={`08:${minute}`} />
          </g>
          {/* door */}
          <rect x={720} y={760} width={300} height={500} rx={12} fill="#c98a5a" />
          <rect x={740} y={780} width={260} height={460} rx={8} fill="#d89a69" />
          <circle cx={760} cy={1020} r={14} fill="#f2d28a" />
          {/* speed lines */}
          {lines === 1 &&
            [0, 1, 2, 3].map((i) => (
              <rect key={i} x={runX - 420 - i * 30} y={1000 + i * 70} width={220 - i * 30} height={14} rx={7} fill={K.ink} opacity={0.25} />
            ))}
          <Sawon x={runX} y={1060} s={0.95} lean={arrived ? 0 : 10} mood={arrived ? "worried" : "surprised"} sweat />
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
          transform: `scale(${settle})`,
          opacity: head,
        }}
      >
        <span style={{ textShadow: OUTLINE }}>8시 59분 도착,</span>
        <br />
        <span style={{ color: K.red, textShadow: OUTLINE }}>지각일까?</span>
      </div>
      <WordCaption id="n1" from={V.n1} />
      <Voice id="n1" from={V.n1} />
      <Sfx name="whoosh" at={2} volume={0.4} />
      <Sfx name="blip" at={22} volume={0.5} />
      <Sfx name="thud" at={34} volume={0.45} />
    </AbsoluteFill>
  );
};

const SkitScene: React.FC = () => {
  const frame = useCurrentFrame();
  const bMouth = useMouth("b1", V.b1);
  const dMouth = useMouth("d1", V.d1);
  const turn = V.d1 - 8;
  const bujangTalking = frame < turn;
  const watch = interpolate(frame, [40, 52], [0, 1], clamp) * interpolate(frame, [turn - 10, turn], [1, 0], clamp);
  const angryShake = frame > 10 && frame < 30 ? Math.sin(frame * 2) * 6 : 0;
  return (
    <AbsoluteFill style={{ background: K.wall, overflow: "hidden" }}>
      <Camera
        keys={[
          [0, 1.25, 330, 1000],
          [turn - 6, 1.3, 320, 980],
          [turn + 10, 1.25, 760, 1000],
          [V.d1 + TIMING.d1.dur, 1.3, 770, 990],
          [V.d1 + TIMING.d1.dur + 14, 1.0, 540, 960],
        ]}
      >
        <svg viewBox="0 0 1080 1920" width={1080} height={1920} style={{ position: "absolute", inset: 0, overflow: "visible" }}>
          <Office />
          <WallClock x={540} y={650} text="08:59" scale={0.42} />
          {/* bujang's desk */}
          <g transform={`translate(${angryShake},0)`}>
            <Bujang
              x={320}
              y={980}
              s={0.95}
              mood={bujangTalking ? "angry" : "surprised"}
              mouth={bMouth}
              watch={watch}
              vein={bujangTalking && frame > 12}
              lookX={1}
            />
          </g>
          <rect x={20} y={1230} width={620} height={40} rx={10} fill="#8a5a3c" />
          <rect x={40} y={1270} width={580} height={400} fill="#a06d4b" />
          <rect x={90} y={1150} width={150} height={84} rx={8} fill="#2b3a66" />
          <rect x={360} y={1180} width={120} height={54} rx={10} fill={K.white} />
          <path d="M480,1192 q30,0 30,20 q0,20 -30,20" stroke={K.white} strokeWidth={10} fill="none" />
          {/* sawon standing */}
          <Sawon
            x={790}
            y={1010}
            s={0.95}
            mood={bujangTalking ? (frame > 30 ? "worried" : "surprised") : "neutral"}
            mouth={dMouth}
            lookX={-1}
            question={!bujangTalking && frame < turn + 60}
          />
        </svg>
      </Camera>
      <Badge />
      <SpeechBubble text="지금 몇 시야?!" x={110} y={200} w={560} delay={V.b1 + 4} tail="left" color="#ffe1dc" out={turn - 4} />
      <SpeechBubble text="9시 전에만 오면 되는 거 아닌가요?" x={300} y={190} w={680} delay={turn + 6} tail="right" color="#fff5cc" />
      <WordCaption id="b1" from={V.b1} speaker={{ name: "50대 박 부장", color: K.suit }} top={1400} />
      <WordCaption id="d1" from={V.d1} speaker={{ name: "20대 김 사원", color: "#e0a21c" }} top={1400} />
      <Voice id="b1" from={V.b1} />
      <Voice id="d1" from={V.d1} />
      <Sfx name="thud" at={10} volume={0.35} />
      <Sfx name="whoosh" at={turn} volume={0.3} />
      <Sfx name="pop" at={turn + 6} volume={0.45} />
      <Sfx name="guitar-boing.mp3" at={V.d1 + TIMING.d1.dur + 2} volume={0.9} />
    </AbsoluteFill>
  );
};

export const PersonIcon: React.FC<{ x: number; y: number; on: number }> = ({ x, y, on }) => (
  <g transform={`translate(${x},${y}) scale(${0.9 + on * 0.1})`}>
    <circle cx={0} cy={-38} r={30} fill={on > 0.5 ? K.coral : "#c7cfe2"} />
    <path d="M-48,52 C-48,0 -26,-4 0,-4 C26,-4 48,0 48,52Z" fill={on > 0.5 ? K.coral : "#c7cfe2"} />
  </g>
);

const Data1Scene: React.FC = () => {
  const frame = useCurrentFrame();
  const title = useSpring(4, 12, 0.5);
  const pctT = interpolate(frame, [60, 120], [0, 61], { ...clamp, easing: Easing.out(Easing.cubic) });
  const labels = useSpring(122, 12, 0.5);
  return (
    <AbsoluteFill style={{ background: K.cream, overflow: "hidden" }}>
      <Badge />
      <div style={{ position: "absolute", top: 190, left: 0, right: 0, textAlign: "center", transform: `translateY(${(1 - title) * 40}px)`, opacity: title }}>
        <Pill bg={K.navy} color={K.white} size={44}>
          📋 직장인 3,000명에게 물었다
        </Pill>
        <div style={{ fontFamily: FONT, fontWeight: 900, fontSize: 84, color: K.ink, marginTop: 34, letterSpacing: -3, lineHeight: 1.15 }}>
          &ldquo;출근 시간&rdquo;이란?
        </div>
      </div>
      <svg viewBox="0 0 1080 1920" style={{ position: "absolute", inset: 0 }}>
        {[...Array(10)].map((_, i) => {
          const on = interpolate(frame, [60 + i * 9, 66 + i * 9], [0, 1], clamp) * (i < 6 ? 1 : 0);
          const pop = spring({ frame: frame - 24 - i * 3, fps: 30, config: { damping: 10, mass: 0.4 } });
          return (
            <g key={i} transform={`translate(0,${(1 - pop) * 60})`} opacity={pop}>
              <PersonIcon x={180 + (i % 5) * 180} y={620 + Math.floor(i / 5) * 190} on={on} />
            </g>
          );
        })}
      </svg>
      <div style={{ position: "absolute", top: 1000, left: 0, right: 0, textAlign: "center", fontFamily: FONT, fontWeight: 900, color: K.coral, fontSize: 200, letterSpacing: -6, lineHeight: 1 }}>
        {Math.round(pctT)}%
      </div>
      <div
        style={{
          position: "absolute",
          top: 1220,
          left: 80,
          right: 80,
          display: "flex",
          gap: 24,
          justifyContent: "center",
          transform: `scale(${labels})`,
          opacity: labels,
        }}
      >
        <div style={{ background: K.coral, color: K.white, borderRadius: 26, padding: "18px 28px", fontFamily: FONT, fontWeight: 900, fontSize: 44, border: `5px solid ${K.ink}` }}>
          출근 = 회사 <span style={{ color: K.yellow }}>도착</span> 시간
        </div>
      </div>
      <div
        style={{
          position: "absolute",
          top: 1320,
          left: 0,
          right: 0,
          textAlign: "center",
          fontFamily: FONT,
          fontWeight: 700,
          fontSize: 36,
          color: "rgba(27,27,38,0.6)",
          opacity: labels,
        }}
      >
        &lsquo;업무 시작 시간&rsquo;이라는 답은 약 39%
      </div>
      <WordCaption id="n2" from={V.n2} top={1450} />
      <Source />
      <Voice id="n2" from={V.n2} />
      {[0, 1, 2, 3, 4, 5].map((i) => (
        <Sfx key={i} name="pop" at={60 + i * 9} volume={0.25} />
      ))}
    </AbsoluteFill>
  );
};

const GEN = [
  { name: "Z세대", v: 33.6, c: K.mint },
  { name: "밀레니얼", v: 31.2, c: "#4aa3ff" },
  { name: "X세대", v: 34.0, c: K.amber },
  { name: "베이비부머", v: 33.6, c: "#a77bff" },
];

const Data2Scene: React.FC = () => {
  const frame = useCurrentFrame();
  const words = TIMING.n3.words;
  const thirtyAt = V.n3 + (words.find((w) => w.w.startsWith("삼십"))?.s ?? 120);
  const title = useSpring(4, 12, 0.5);
  const card = useSpring(thirtyAt, 10, 0.5);
  const crown = useSpring(64, 9, 0.5);
  const dim = interpolate(frame, [thirtyAt - 4, thirtyAt + 6], [1, 0.55], clamp);
  return (
    <AbsoluteFill style={{ background: K.cream, overflow: "hidden" }}>
      <Badge />
      <div style={{ position: "absolute", top: 190, left: 0, right: 0, textAlign: "center", transform: `translateY(${(1 - title) * 40}px)`, opacity: title }}>
        <div style={{ fontFamily: FONT, fontWeight: 900, fontSize: 70, color: K.ink, letterSpacing: -2.5, lineHeight: 1.2 }}>
          9시 출근이면
          <br />
          <span style={{ color: K.coral }}>몇 분 전</span>에 도착?
        </div>
      </div>
      <div style={{ position: "absolute", top: 470, left: 0, right: 0, textAlign: "center", transform: `scale(${crown})`, opacity: dim }}>
        <Pill bg={K.yellow} color={K.ink} size={46} style={{ border: `5px solid ${K.ink}` }}>
          🥇 모든 세대 1위 &lsquo;10분 전&rsquo;
        </Pill>
      </div>
      <div style={{ position: "absolute", top: 600, left: 90, right: 90, display: "flex", flexDirection: "column", gap: 34, opacity: dim }}>
        {GEN.map((g, i) => {
          const grow = interpolate(frame, [14 + i * 8, 54 + i * 8], [0, 1], { ...clamp, easing: Easing.out(Easing.cubic) });
          return (
            <div key={g.name} style={{ display: "flex", alignItems: "center", gap: 20 }}>
              <div style={{ width: 210, fontFamily: FONT, fontWeight: 800, fontSize: 40, color: K.ink, textAlign: "right" }}>{g.name}</div>
              <div style={{ flex: 1, height: 74, background: "#e7e1d3", borderRadius: 20, overflow: "hidden" }}>
                <div
                  style={{
                    width: `${(g.v / 40) * 100 * grow}%`,
                    height: "100%",
                    background: g.c,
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
      {/* 30-minutes card */}
      <div
        style={{
          position: "absolute",
          top: 1070,
          left: 110,
          right: 110,
          background: K.white,
          border: `8px solid ${K.ink}`,
          borderRadius: 40,
          padding: "26px 30px",
          textAlign: "center",
          transform: `scale(${card}) rotate(${(1 - card) * -8 - 2}deg)`,
          opacity: card,
          boxShadow: "0 20px 0 rgba(0,0,0,0.12)",
        }}
      >
        <div style={{ fontFamily: FONT, fontWeight: 800, fontSize: 42, color: K.ink }}>&lsquo;30분 전 출근&rsquo; 선택 비율</div>
        <div style={{ fontFamily: FONT, fontWeight: 900, fontSize: 64, color: "#7d55e0", marginTop: 10 }}>베이비부머 15.1%</div>
        <div style={{ marginTop: 14 }}>
          <Pill bg="#efe8ff" color="#5b3bb5" size={36}>
            전 세대 중 가장 높음
          </Pill>
        </div>
      </div>
      <WordCaption id="n3" from={V.n3} top={1450} />
      <Source />
      <Voice id="n3" from={V.n3} />
      <Sfx name="pop" at={64} volume={0.4} />
      <Sfx name="ding" at={thirtyAt} volume={0.35} />
    </AbsoluteFill>
  );
};

const AnswerScene: React.FC = () => {
  const frame = useCurrentFrame();
  const stamp = useSpring(18, 9, 0.6);
  const tip = useSpring(64, 11, 0.5);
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
      <div style={{ position: "absolute", top: 190, left: 0, right: 0, textAlign: "center", fontFamily: FONT, fontWeight: 900, fontSize: 80, color: K.white }}>
        결론!
      </div>
      <div style={{ position: "absolute", top: 330, left: 0, right: 0, textAlign: "center", transform: `scale(${interpolate(stamp, [0, 1], [2.4, 1])}) rotate(-4deg)`, opacity: stamp }}>
        <div
          style={{
            display: "inline-block",
            background: K.white,
            border: `12px solid ${K.green}`,
            borderRadius: 36,
            padding: "22px 46px",
            fontFamily: FONT,
            fontWeight: 900,
            fontSize: 100,
            color: K.green,
            letterSpacing: -3,
          }}
        >
          지각 아님 ✓
        </div>
      </div>
      <div style={{ position: "absolute", top: 560, left: 100, right: 100, textAlign: "center", transform: `translateY(${(1 - tip) * 60}px)`, opacity: tip }}>
        <div style={{ background: K.yellow, borderRadius: 30, border: `6px solid ${K.ink}`, padding: "22px 30px", fontFamily: FONT, fontWeight: 900, fontSize: 56, color: K.ink, letterSpacing: -2 }}>
          ⏰ 10분 여유 = 서로 편한 매너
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
  const frame = useCurrentFrame();
  const head = useSpring(4, 11, 0.5);
  const next = useSpring(70, 11, 0.6);
  const opts = ["30분 전", "10분 전", "5분 전", "9시 정각"];
  return (
    <AbsoluteFill style={{ background: `linear-gradient(180deg, ${K.navy} 0%, ${K.navy2} 100%)`, overflow: "hidden" }}>
      <Badge dark />
      <div style={{ position: "absolute", top: 210, left: 0, right: 0, textAlign: "center", fontFamily: FONT, fontWeight: 900, fontSize: 96, lineHeight: 1.15, letterSpacing: -3, color: K.white, transform: `scale(${0.8 + head * 0.2})`, opacity: head }}>
        여러분은
        <br />
        <span style={{ color: K.yellow }}>몇 분 전</span> 도착?
      </div>
      <div style={{ position: "absolute", top: 560, left: 120, right: 120, display: "grid", gridTemplateColumns: "1fr 1fr", gap: 30 }}>
        {opts.map((o, i) => {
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
                fontSize: 54,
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
      <div style={{ position: "absolute", top: 1010, left: 0, right: 0, textAlign: "center", transform: `translateY(${(1 - next) * 60}px)`, opacity: next }}>
        <div style={{ fontFamily: FONT, fontWeight: 700, fontSize: 38, color: "rgba(255,255,255,0.7)", marginBottom: 16 }}>다음 편 예고</div>
        <Pill bg={K.amber} color={K.ink} size={48}>
          점심 혼밥, 정 없는 걸까?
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

export const EtiquetteEp1: React.FC = () => {
  const { durationInFrames } = useVideoConfig();
  return (
    <AbsoluteFill style={{ background: "#000" }}>
      <TransitionSeries>
        <TransitionSeries.Sequence durationInFrames={EP1.hook} name="1 Hook">
          <HookScene />
        </TransitionSeries.Sequence>
        <TransitionSeries.Transition presentation={fade()} timing={timing} />
        <TransitionSeries.Sequence durationInFrames={EP1.skit} name="2 Skit">
          <SkitScene />
        </TransitionSeries.Sequence>
        <TransitionSeries.Transition presentation={wipe({ direction: "from-top" })} timing={timing} />
        <TransitionSeries.Sequence durationInFrames={EP1.data1} name="3 Data1">
          <Data1Scene />
        </TransitionSeries.Sequence>
        <TransitionSeries.Transition presentation={slide({ direction: "from-right" })} timing={timing} />
        <TransitionSeries.Sequence durationInFrames={EP1.data2} name="4 Data2">
          <Data2Scene />
        </TransitionSeries.Sequence>
        <TransitionSeries.Transition presentation={wipe({ direction: "from-bottom" })} timing={timing} />
        <TransitionSeries.Sequence durationInFrames={EP1.answer} name="5 Answer">
          <AnswerScene />
        </TransitionSeries.Sequence>
        <TransitionSeries.Transition presentation={slide({ direction: "from-bottom" })} timing={timing} />
        <TransitionSeries.Sequence durationInFrames={EP1.cta} name="6 CTA">
          <CtaScene />
        </TransitionSeries.Sequence>
      </TransitionSeries>
      <Audio
        src={staticFile("music/spring-in-my-step.mp3")}
        loop
        volume={(f) => interpolate(f, [0, 10, durationInFrames - 30, durationInFrames], [0, 0.055, 0.055, 0], clamp)}
      />
    </AbsoluteFill>
  );
};
