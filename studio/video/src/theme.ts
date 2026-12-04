import { loadFont } from "@remotion/fonts";
import { staticFile } from "remotion";

export const FONT = "Pretendard";

for (const [file, weight] of [
  ["Pretendard-Black.woff2", "900"],
  ["Pretendard-ExtraBold.woff2", "800"],
  ["Pretendard-Bold.woff2", "700"],
  ["Pretendard-SemiBold.woff2", "600"],
] as const) {
  loadFont({ family: FONT, url: staticFile(`fonts/${file}`), weight });
}

export const C = {
  night: "#141a3a",
  night2: "#252c5c",
  cream: "#fff6ea",
  coral: "#ff5a5f",
  coralDark: "#e0403f",
  yellow: "#ffd23f",
  mint: "#2ec4b6",
  mintDark: "#1a9e92",
  ink: "#1b1b24",
  skin: "#ffd2b0",
  skinShade: "#f4b48d",
  white: "#ffffff",
  slate: "#2b2f3a",
  amber: "#ffb020",
};

export const FPS = 30;

// Scene lengths in frames (narration length + breathing room)
export const SCENES = {
  hook: 92,
  install: 128,
  bend: 122,
  price: 138,
  review: 134,
  caution: 100,
  cta: 110,
};
export const TRANSITION = 10;
