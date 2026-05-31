import { app, BrowserWindow, ipcMain } from "electron";
import Store from "electron-store";
import path from "node:path";
import { fileURLToPath } from "node:url";
import type { AppSettings, GameStats } from "../shared/game.js";

interface StoreShape {
  settings: AppSettings;
  games: Record<string, GameStats>;
}

const dirname = path.dirname(fileURLToPath(import.meta.url));
const rendererDevUrl = process.env.VITE_DEV_SERVER_URL;
const store = new Store<StoreShape>({
  defaults: {
    settings: {
      masterVolume: 0.8,
      soundEnabled: true
    },
    games: {}
  }
});

function getGameStats(gameId: string): GameStats {
  return store.get(`games.${gameId}`, { highScore: 0 }) as GameStats;
}

function createMainWindow() {
  const mainWindow = new BrowserWindow({
    width: 1120,
    height: 760,
    minWidth: 920,
    minHeight: 620,
    title: "AlanGame",
    backgroundColor: "#f6f7fb",
    webPreferences: {
      contextIsolation: true,
      nodeIntegration: false,
      preload: path.join(dirname, "preload.cjs")
    }
  });

  if (rendererDevUrl) {
    void mainWindow.loadURL(rendererDevUrl);
    mainWindow.webContents.openDevTools({ mode: "detach" });
  } else {
    void mainWindow.loadFile(path.join(dirname, "../../dist-renderer/index.html"));
  }
}

ipcMain.handle("store:get-game-stats", (_event, gameId: string) => getGameStats(gameId));

ipcMain.handle(
  "store:update-game-stats",
  (_event, gameId: string, stats: Partial<GameStats>) => {
    const nextStats: GameStats = {
      ...getGameStats(gameId),
      ...stats
    };

    store.set(`games.${gameId}`, nextStats);

    return nextStats;
  }
);

ipcMain.handle("store:get-settings", () => store.get("settings"));

ipcMain.handle("store:update-settings", (_event, settings: Partial<AppSettings>) => {
  const nextSettings: AppSettings = {
    ...store.get("settings"),
    ...settings
  };

  store.set("settings", nextSettings);

  return nextSettings;
});

void app.whenReady().then(() => {
  createMainWindow();

  app.on("activate", () => {
    if (BrowserWindow.getAllWindows().length === 0) {
      createMainWindow();
    }
  });
});

app.on("window-all-closed", () => {
  if (process.platform !== "darwin") {
    app.quit();
  }
});
