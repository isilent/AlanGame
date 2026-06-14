export interface ShooterDifficulty {
  level: number;
  enemySpeed: number;
  spawnIntervalMs: number;
  maxEnemies: number;
}

export function getShooterDifficulty(elapsedSeconds: number): ShooterDifficulty {
  const elapsedLevel = Math.floor(elapsedSeconds / 30);
  const level = elapsedLevel + 1;

  return {
    level,
    enemySpeed: Math.min(122, 30 + elapsedLevel * 12),
    spawnIntervalMs: Math.max(450, 1200 - (level - 1) * 90),
    maxEnemies: Math.min(28, 8 + (level - 1) * 2)
  };
}
