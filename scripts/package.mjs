import { spawn } from "node:child_process";

const isWindows = process.platform === "win32";
const args = process.argv.slice(2);

process.env.ELECTRON_MIRROR ??= "https://npmmirror.com/mirrors/electron/";
process.env.ELECTRON_BUILDER_BINARIES_MIRROR ??=
  "https://npmmirror.com/mirrors/electron-builder-binaries/";

const command = isWindows ? "electron-builder.cmd" : "electron-builder";
const child = spawn(command, args, {
  env: process.env,
  shell: isWindows,
  stdio: "inherit"
});

child.on("exit", (code) => {
  process.exit(code ?? 0);
});
