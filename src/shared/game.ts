export interface GameManifest {
  id: string;
  title: string;
  description: string;
  version: string;
  coverLabel: string;
}

export interface GameStats {
  highScore: number;
  lastPlayedAt?: string;
}

export interface GameApi {
  gameId: string;
  getStats(): Promise<GameStats>;
  saveStats(stats: Partial<GameStats>): Promise<GameStats>;
  onStatsChanged(stats: GameStats): void;
  exit(): void;
}

export interface GameModule {
  manifest: GameManifest;
  mount(container: HTMLElement, api: GameApi): void;
  unmount(): void;
}

export interface AppSettings {
  masterVolume: number;
  soundEnabled: boolean;
}
