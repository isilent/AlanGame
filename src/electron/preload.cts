import { contextBridge, ipcRenderer } from "electron";
import type { AppSettings, GameStats } from "../shared/game";

contextBridge.exposeInMainWorld("alanGame", {
  getGameStats(gameId: string): Promise<GameStats> {
    return ipcRenderer.invoke("store:get-game-stats", gameId);
  },

  updateGameStats(gameId: string, stats: Partial<GameStats>): Promise<GameStats> {
    return ipcRenderer.invoke("store:update-game-stats", gameId, stats);
  },

  getSettings(): Promise<AppSettings> {
    return ipcRenderer.invoke("store:get-settings");
  },

  updateSettings(settings: Partial<AppSettings>): Promise<AppSettings> {
    return ipcRenderer.invoke("store:update-settings", settings);
  }
});
