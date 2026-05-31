import type { GameApi, GameModule, GameStats } from "@shared/game";
import { useEffect, useMemo, useRef, useState } from "react";

interface GamePageProps {
  game: GameModule;
  onBack(): void;
}

export function GamePage({ game, onBack }: GamePageProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const [stats, setStats] = useState<GameStats>({ highScore: 0 });
  const statsRef = useRef<GameStats>({ highScore: 0 });

  const updateStats = (nextStats: GameStats) => {
    statsRef.current = nextStats;
    setStats(nextStats);
  };

  const api = useMemo<GameApi>(
    () => ({
      gameId: game.manifest.id,
      async getStats() {
        return (await window.alanGame?.getGameStats(game.manifest.id)) ?? { highScore: 0 };
      },
      async saveStats(nextStats) {
        const savedStats =
          (await window.alanGame?.updateGameStats(game.manifest.id, nextStats)) ?? {
            ...statsRef.current,
            ...nextStats
          };

        updateStats(savedStats);

        return savedStats;
      },
      onStatsChanged(nextStats) {
        updateStats(nextStats);
      },
      exit() {
        onBack();
      }
    }),
    [game.manifest.id, onBack]
  );

  useEffect(() => {
    let cancelled = false;

    async function loadStats() {
      const loadedStats = await api.getStats();

      if (!cancelled) {
        updateStats(loadedStats);
      }
    }

    void loadStats();

    return () => {
      cancelled = true;
    };
  }, [api]);

  useEffect(() => {
    const container = containerRef.current;

    if (!container) {
      return undefined;
    }

    game.mount(container, api);

    return () => {
      game.unmount();
    };
  }, [api, game]);

  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        event.preventDefault();
        onBack();
      }
    };

    window.addEventListener("keydown", handleKeyDown);

    return () => {
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [onBack]);

  return (
    <main className="game-shell">
      <header className="game-toolbar">
        <button className="secondary-button" type="button" onClick={onBack}>
          返回大厅
        </button>
        <div>
          <p className="eyebrow">Now Playing</p>
          <h1>{game.manifest.title}</h1>
        </div>
        <div className="score-chip">
          <span>最高分</span>
          <strong>{stats.highScore}</strong>
        </div>
      </header>

      <section className="game-stage-wrap">
        <div className="game-stage" ref={containerRef} />
      </section>
    </main>
  );
}
