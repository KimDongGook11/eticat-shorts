/**
 * Note: When using the Node.JS APIs, the config file
 * doesn't apply. Instead, pass options directly to the APIs.
 *
 * All configuration options: https://remotion.dev/docs/config
 */

import { Config } from "@remotion/cli/config";

Config.setRspack(true);
Config.setVideoImageFormat("jpeg");
Config.setOverwriteOutput(true);
Config.setDefaultPremountInSeconds(2);

import fs from "fs";
import path from "path";
// 클라우드 세션에 미리 깔린 크롬이 있으면 그걸 씀(없으면 Remotion이 내려받음)
const root = "/opt/pw-browsers";
const shell = fs.existsSync(root)
  ? fs.readdirSync(root).filter((d) => d.startsWith("chromium_headless_shell")).map((d) => path.join(root, d, "chrome-headless-shell-linux64/chrome-headless-shell")).find((p) => fs.existsSync(p))
  : undefined;
if (shell) Config.setBrowserExecutable(shell);
