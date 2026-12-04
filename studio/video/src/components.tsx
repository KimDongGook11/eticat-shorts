import React from "react";
import {
  AbsoluteFill,
  interpolate,
  spring,
  useCurrentFrame,
  useVideoConfig,
} from "remotion";
import { C, FONT } from "./theme";

export const useSpring = (delay = 0, damping = 12, mass = 0.6) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  return spring({ frame: frame - delay, fps, config: { damping, mass } });
};

/* ---------- Text ---------- */

export const Headline: React.FC<{
  lines: string[];
  color?: string;
  accent?: string;
  delay?: number;
  top?: number;
  size?: number;
}> = ({ lines, color = C.ink, accent = C.coral, delay = 0, top = 210, size = 104 }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  return (
    <div
      style={{
        position: "absolute",
        top,
        left: 60,
        right: 60,
        textAlign: "center",
        fontFamily: FONT,
        fontWeight: 900,
        letterSpacing: -3,
        lineHeight: 1.12,
      }}
    >
      {lines.map((line, i) => {
        const s = spring({ frame: frame - delay - i * 6, fps, config: { damping: 11, mass: 0.5 } });
        // *word* marks the accented part
        const parts = line.split("*");
        return (
          <div
            key={i}
            style={{
              fontSize: size,
              color,
              transform: `translateY(${(1 - s) * 60}px) scale(${0.85 + s * 0.15})`,
              opacity: s,
            }}
          >
            {parts.map((p, j) =>
              j % 2 === 1 ? (
                <span key={j} style={{ color: accent }}>
                  {p}
                </span>
              ) : (
                <span key={j}>{p}</span>
              ),
            )}
          </div>
        );
      })}
    </div>
  );
};

export const Caption: React.FC<{ text: string; start?: number; dark?: boolean }> = ({
  text,
  start = 4,
}) => {
  const frame = useCurrentFrame();
  const s = useSpring(start, 14, 0.5);
  const parts = text.split("*");
  return (
    <div
      style={{
        position: "absolute",
        left: 70,
        right: 70,
        top: 1450,
        display: "flex",
        justifyContent: "center",
        opacity: interpolate(frame, [start, start + 4], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" }),
        transform: `translateY(${(1 - s) * 24}px)`,
      }}
    >
      <div
        style={{
          background: "rgba(20,20,30,0.82)",
          borderRadius: 28,
          padding: "22px 36px",
          fontFamily: FONT,
          fontWeight: 800,
          fontSize: 50,
          lineHeight: 1.3,
          color: C.white,
          textAlign: "center",
          letterSpacing: -1,
          wordBreak: "keep-all",
          textWrap: "balance",
          boxShadow: "0 12px 30px rgba(0,0,0,0.25)",
        }}
      >
        {parts.map((p, j) =>
          j % 2 === 1 ? (
            <span key={j} style={{ color: C.yellow }}>
              {p}
            </span>
          ) : (
            <span key={j}>{p}</span>
          ),
        )}
      </div>
    </div>
  );
};

export const Pill: React.FC<{
  children: React.ReactNode;
  bg: string;
  color?: string;
  size?: number;
  style?: React.CSSProperties;
}> = ({ children, bg, color = C.white, size = 44, style }) => (
  <div
    style={{
      display: "inline-flex",
      alignItems: "center",
      gap: 14,
      background: bg,
      color,
      fontFamily: FONT,
      fontWeight: 800,
      fontSize: size,
      padding: `${size * 0.32}px ${size * 0.7}px`,
      borderRadius: 999,
      letterSpacing: -1,
      ...style,
    }}
  >
    {children}
  </div>
);

/* ---------- Background decoration ---------- */

export const Blobs: React.FC<{ colors: string[]; seed?: number }> = ({ colors, seed = 0 }) => {
  const frame = useCurrentFrame();
  const spots = [
    [140, 380, 260],
    [960, 620, 220],
    [120, 1500, 240],
    [980, 1700, 300],
    [880, 160, 160],
  ];
  return (
    <svg viewBox="0 0 1080 1920" style={{ position: "absolute", inset: 0 }}>
      {spots.map(([x, y, r], i) => (
        <circle
          key={i}
          cx={x + Math.sin((frame + i * 40 + seed) / 30) * 18}
          cy={y + Math.cos((frame + i * 25 + seed) / 34) * 18}
          r={r}
          fill={colors[i % colors.length]}
          opacity={0.55}
        />
      ))}
    </svg>
  );
};

export const Sparkle: React.FC<{ x: number; y: number; size: number; color: string; delay?: number }> = ({
  x,
  y,
  size,
  color,
  delay = 0,
}) => {
  const frame = useCurrentFrame();
  const s = Math.max(0, Math.sin((frame - delay) / 6));
  const d = `M0,-1 C0.12,-0.12 0.12,-0.12 1,0 C0.12,0.12 0.12,0.12 0,1 C-0.12,0.12 -0.12,0.12 -1,0 C-0.12,-0.12 -0.12,-0.12 0,-1Z`;
  return (
    <path
      d={d}
      fill={color}
      transform={`translate(${x},${y}) scale(${size * (0.5 + s * 0.5)})`}
      opacity={frame < delay ? 0 : 0.9}
    />
  );
};

export const Burst: React.FC<{ x: number; y: number; r: number; fill: string; points?: number; scale: number; rot?: number }> = ({
  x,
  y,
  r,
  fill,
  points = 12,
  scale,
  rot = 0,
}) => {
  const pts: string[] = [];
  for (let i = 0; i < points * 2; i++) {
    const a = (Math.PI * i) / points;
    const rr = i % 2 === 0 ? r : r * 0.68;
    pts.push(`${Math.cos(a) * rr},${Math.sin(a) * rr}`);
  }
  return (
    <polygon
      points={pts.join(" ")}
      fill={fill}
      stroke={C.ink}
      strokeWidth={8}
      strokeLinejoin="round"
      transform={`translate(${x},${y}) rotate(${rot}) scale(${scale})`}
    />
  );
};

/* ---------- Product illustration ---------- */

export const PhoneShape: React.FC<{ w?: number; h?: number; screen?: "video" | "dark"; t?: number }> = ({
  w = 170,
  h = 340,
  screen = "video",
  t = 0,
}) => (
  <g>
    <rect x={-w / 2} y={-h / 2} width={w} height={h} rx={w * 0.17} fill={C.ink} />
    <rect
      x={-w / 2 + 10}
      y={-h / 2 + 10}
      width={w - 20}
      height={h - 20}
      rx={w * 0.13}
      fill={screen === "video" ? "url(#screenGrad)" : "#2a2a35"}
    />
    {screen === "video" && (
      <>
        <circle cx={0} cy={0} r={w * 0.2} fill="rgba(255,255,255,0.9)" />
        <path d={`M${-w * 0.06},${-w * 0.1} L${w * 0.11},0 L${-w * 0.06},${w * 0.1}Z`} fill={C.coral} />
        <rect x={-w / 2 + 26} y={h / 2 - 46} width={w - 52} height={8} rx={4} fill="rgba(255,255,255,0.4)" />
        <rect x={-w / 2 + 26} y={h / 2 - 46} width={(w - 52) * ((t % 90) / 90)} height={8} rx={4} fill={C.white} />
      </>
    )}
    <rect x={-w * 0.12} y={-h / 2 + 18} width={w * 0.24} height={10} rx={5} fill={C.ink} />
  </g>
);

export const SvgDefs: React.FC = () => (
  <defs>
    <linearGradient id="screenGrad" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stopColor="#7b61ff" />
      <stop offset="100%" stopColor="#ff7aa8" />
    </linearGradient>
    <linearGradient id="metal" x1="0" y1="0" x2="1" y2="0">
      <stop offset="0%" stopColor="#9aa0ab" />
      <stop offset="45%" stopColor="#eef0f4" />
      <stop offset="100%" stopColor="#8b919c" />
    </linearGradient>
    <linearGradient id="tabletGrad" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stopColor="#3ad1c3" />
      <stop offset="100%" stopColor="#3b82f6" />
    </linearGradient>
    <filter id="soft" x="-20%" y="-20%" width="140%" height="140%">
      <feDropShadow dx="0" dy="18" stdDeviation="18" floodColor="#000" floodOpacity="0.22" />
    </filter>
  </defs>
);

type P = { x: number; y: number };
const lerp = (a: P, b: P, t: number): P => ({ x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t });

export const bezierPoint = (p0: P, p1: P, p2: P, p3: P, t: number) => {
  const a = lerp(p0, p1, t), b = lerp(p1, p2, t), c = lerp(p2, p3, t);
  const d = lerp(a, b, t), e = lerp(b, c, t);
  return lerp(d, e, t);
};

/** Clamp + gooseneck + cradle with a device. Coordinates in a 1080x1920 svg. */
export const Holder: React.FC<{
  base: P;
  c1: P;
  c2: P;
  end: P;
  device?: "phone" | "tablet";
  deviceAngle?: number;
  deviceScale?: number;
  clampOpen?: number;
  frame?: number;
}> = ({ base, c1, c2, end, device = "phone", deviceAngle = 0, deviceScale = 1, clampOpen = 0, frame = 0 }) => {
  const d = `M${base.x},${base.y} C${c1.x},${c1.y} ${c2.x},${c2.y} ${end.x},${end.y}`;
  return (
    <g filter="url(#soft)">
      {/* clamp */}
      <g transform={`translate(${base.x},${base.y + 70})`}>
        <rect x={-70} y={-40} width={140} height={190} rx={26} fill="url(#metal)" stroke="#6d727c" strokeWidth={4} />
        <rect x={-70} y={150 + clampOpen * 40} width={140} height={34} rx={14} fill="#2d2f38" />
        <rect x={-14} y={150 + clampOpen * 40} width={28} height={90} rx={10} fill="#5a5e68" />
        <circle cx={0} cy={250 + clampOpen * 40} r={34} fill={C.coral} stroke={C.coralDark} strokeWidth={5} />
        <rect x={-50} y={-10} width={100} height={18} rx={9} fill="rgba(0,0,0,0.12)" />
      </g>
      {/* gooseneck */}
      <path d={d} stroke="#22222b" strokeWidth={36} fill="none" strokeLinecap="round" />
      <path d={d} stroke="#3b3c48" strokeWidth={36} fill="none" strokeDasharray="5 9" />
      <path d={d} stroke="rgba(255,255,255,0.22)" strokeWidth={6} fill="none" strokeLinecap="round" transform="translate(-8,-6)" />
      {/* device + cradle */}
      <g transform={`translate(${end.x},${end.y}) rotate(${deviceAngle}) scale(${deviceScale})`}>
        {device === "phone" ? (
          <>
            <PhoneShape t={frame} />
            <rect x={-100} y={-70} width={24} height={140} rx={10} fill="#22222b" />
            <rect x={76} y={-70} width={24} height={140} rx={10} fill="#22222b" />
          </>
        ) : (
          <>
            <rect x={-260} y={-180} width={520} height={360} rx={34} fill={C.ink} />
            <rect x={-244} y={-164} width={488} height={328} rx={24} fill="url(#tabletGrad)" />
            <circle cx={0} cy={0} r={52} fill="rgba(255,255,255,0.9)" />
            <path d="M-16,-26 L30,0 L-16,26Z" fill="#3b82f6" />
            <rect x={-284} y={-60} width={30} height={120} rx={10} fill="#22222b" />
            <rect x={254} y={-60} width={30} height={120} rx={10} fill="#22222b" />
          </>
        )}
      </g>
    </g>
  );
};

/* ---------- Person lying in bed (top view) ---------- */

export const BedScene: React.FC<{
  mood: "calm" | "ouch" | "happy";
  handsUp?: number;
  frame: number;
}> = ({ mood, handsUp = 0, frame }) => {
  const blink = frame % 70 > 64 && mood === "calm";
  return (
    <g>
      {/* mattress */}
      <rect x={60} y={760} width={960} height={1300} rx={70} fill="#f2e6ff" />
      <rect x={60} y={760} width={960} height={70} rx={35} fill="#e4d2fa" />
      {/* pillow */}
      <rect x={210} y={830} width={660} height={330} rx={130} fill={C.white} stroke="#e9e1f3" strokeWidth={8} />
      {/* hair + face */}
      <ellipse cx={540} cy={960} rx={190} ry={175} fill="#3a2a2a" />
      <ellipse cx={540} cy={1000} rx={165} ry={165} fill={C.skin} />
      <ellipse cx={540} cy={890} rx={175} ry={80} fill="#3a2a2a" />
      {/* cheeks */}
      <ellipse cx={450} cy={1050} rx={30} ry={18} fill="#ff9e9e" opacity={0.6} />
      <ellipse cx={630} cy={1050} rx={30} ry={18} fill="#ff9e9e" opacity={0.6} />
      {/* eyes */}
      {mood === "ouch" ? (
        <g stroke={C.ink} strokeWidth={10} strokeLinecap="round">
          <path d="M455,975 l40,40 M495,975 l-40,40" />
          <path d="M585,975 l40,40 M625,975 l-40,40" />
        </g>
      ) : mood === "happy" ? (
        <g stroke={C.ink} strokeWidth={10} strokeLinecap="round" fill="none">
          <path d="M450,1000 q25,-30 50,0" />
          <path d="M580,1000 q25,-30 50,0" />
        </g>
      ) : (
        <g fill={C.ink}>
          <ellipse cx={475} cy={995} rx={16} ry={blink ? 3 : 20} />
          <ellipse cx={605} cy={995} rx={16} ry={blink ? 3 : 20} />
        </g>
      )}
      {/* mouth */}
      {mood === "ouch" ? (
        <ellipse cx={540} cy={1085} rx={26} ry={20} fill="#7a2e2e" />
      ) : (
        <path d="M500,1070 q40,36 80,0" stroke={C.ink} strokeWidth={9} fill={mood === "happy" ? "#7a2e2e" : "none"} strokeLinecap="round" />
      )}
      {/* blanket */}
      <path d="M60,1180 Q300,1140 540,1170 T1020,1170 L1020,2060 L60,2060Z" fill={C.coral} />
      <path d="M60,1180 Q300,1140 540,1170 T1020,1170" stroke={C.coralDark} strokeWidth={14} fill="none" />
      {[0, 1, 2, 3].map((i) => (
        <circle key={i} cx={180 + i * 240} cy={1380} r={22} fill="rgba(255,255,255,0.35)" />
      ))}
      {/* hands */}
      {handsUp > 0 &&
        [-1, 1].map((side) => {
          const wave = Math.sin(frame / 5 + side) * 10 * handsUp;
          return (
            <g key={side} transform={`translate(${540 + side * 300},${1330 - handsUp * 140}) rotate(${side * 15 + wave})`}>
              <rect x={-38} y={0} width={76} height={200} rx={36} fill={C.coralDark} />
              <ellipse cx={0} cy={0} rx={58} ry={64} fill={C.skin} stroke={C.skinShade} strokeWidth={6} />
            </g>
          );
        })}
    </g>
  );
};

export const SceneFill: React.FC<{ bg: string; children: React.ReactNode; shake?: number }> = ({ bg, children, shake = 0 }) => {
  const frame = useCurrentFrame();
  const dx = shake ? Math.sin(frame * 2.3) * shake : 0;
  const dy = shake ? Math.cos(frame * 3.1) * shake : 0;
  return (
    <AbsoluteFill style={{ background: bg, overflow: "hidden" }}>
      <AbsoluteFill style={{ transform: `translate(${dx}px,${dy}px)` }}>{children}</AbsoluteFill>
    </AbsoluteFill>
  );
};
