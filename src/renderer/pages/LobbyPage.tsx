import type { GameModule, GameStats } from "@shared/game";
import { useEffect, useState } from "react";

interface LobbyPageProps {
  games: GameModule[];
  onLaunch(gameId: string): void;
}

export function LobbyPage({ games, onLaunch }: LobbyPageProps) {
  const [statsByGame, setStatsByGame] = useState<Record<string, GameStats>>({});

  useEffect(() => {
    let cancelled = false;

    async function loadStats() {
      const entries = await Promise.all(
        games.map(async (game) => {
          const stats = await window.alanGame?.getGameStats(game.manifest.id);

          return [game.manifest.id, stats ?? { highScore: 0 }] as const;
        })
      );

      if (!cancelled) {
        setStatsByGame(Object.fromEntries(entries));
      }
    }

    void loadStats();

    return () => {
      cancelled = true;
    };
  }, [games]);

  return (
    <main className="app-shell">
      <header className="top-bar">
        <div>
          <p className="eyebrow">Alan Game</p>
          <h1>游戏大厅</h1>
        </div>
        <span className="status-pill">离线可玩</span>
      </header>

      <section className="content-band">
        <div className="section-heading">
          <div>
            <p className="eyebrow">Library</p>
            <h2>内置小游戏</h2>
          </div>
          <p className="muted">当前框架用于验证大厅、游戏挂载和本地数据链路。</p>
        </div>

        <div className="game-grid">
          {games.map((game) => {
            const stats = statsByGame[game.manifest.id];

            return (
              <article className="game-card" key={game.manifest.id}>
                <div className="cover-tile" aria-hidden="true">
                  {game.manifest.coverLabel}
                </div>
                <div className="game-card-body">
                  <div>
                    <h3>{game.manifest.title}</h3>
                    <p>{game.manifest.description}</p>
                  </div>
                  <dl className="meta-list">
                    <div>
                      <dt>版本</dt>
                      <dd>{game.manifest.version}</dd>
                    </div>
                    <div>
                      <dt>最高分</dt>
                      <dd>{stats?.highScore ?? 0}</dd>
                    </div>
                  </dl>
                  <button className="primary-button" type="button" onClick={() => onLaunch(game.manifest.id)}>
                    启动
                  </button>
                </div>
              </article>
            );
          })}
        </div>
      </section>
    </main>
  );
}
