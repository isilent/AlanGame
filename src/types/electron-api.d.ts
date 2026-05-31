import type { AppSettings, GameStats } from "@shared/game";

declare global {
  interface Window {
    alanGame?: {
      getGameStats(gameId: string): Promise<GameStats>;
      updateGameStats(gameId: string, stats: Partial<GameStats>): Promise<GameStats>;
      getSettings(): Promise<AppSettings>;
      updateSettings(settings: Partial<AppSettings>): Promise<AppSettings>;
    };
  }
}

export {};
