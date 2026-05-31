import { spawn } from "node:child_process";
import http from "node:http";
import { setTimeout as delay } from "node:timers/promises";
import electronPath from "electron";

const rendererUrl = "http://127.0.0.1:5173";
const isWindows = process.platform === "win32";
const npmCommand = isWindows ? "npm" : "npm";

const children = new Set();

function spawnChild(command, args, options = {}) {
  const child = spawn(command, args, {
    stdio: "inherit",
    shell: isWindows,
    ...options
  });

  children.add(child);
  child.on("exit", () => children.delete(child));

  return child;
}

function run(command, args) {
  return new Promise((resolve, reject) => {
    const child = spawnChild(command, args);

    child.on("error", reject);
    child.on("exit", (code) => {
      if (code === 0) {
        resolve();
      } else {
        reject(new Error(`${command} ${args.join(" ")} exited with code ${code}`));
      }
    });
  });
}

async function waitForRenderer() {
  for (let attempt = 0; attempt < 80; attempt += 1) {
    if (await canConnect(rendererUrl)) {
      return;
    }

    await delay(250);
  }

  throw new Error(`Renderer dev server did not start at ${rendererUrl}`);
}

function canConnect(url) {
  return new Promise((resolve) => {
    const request = http.get(url, (response) => {
      response.resume();
      resolve(true);
    });

    request.on("error", () => resolve(false));
    request.setTimeout(1000, () => {
      request.destroy();
      resolve(false);
    });
  });
}

function shutdown() {
  for (const child of children) {
    if (!child.killed) {
      child.kill();
    }
  }
}

process.on("SIGINT", () => {
  shutdown();
  process.exit(130);
});

process.on("SIGTERM", () => {
  shutdown();
  process.exit(143);
});

let renderer;

try {
  renderer = spawnChild(npmCommand, ["run", "dev:renderer"]);
  await waitForRenderer();
  await run(npmCommand, ["run", "build:electron"]);

  const electron = spawnChild(electronPath, ["dist-electron/electron/main.js"], {
    env: {
      ...process.env,
      VITE_DEV_SERVER_URL: rendererUrl
    }
  });

  electron.on("exit", (code) => {
    shutdown();
    process.exit(code ?? 0);
  });
} catch (error) {
  console.error(error);
  renderer?.kill();
  process.exit(1);
}
