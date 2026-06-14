export const ENEMY_SCORE = 100;

export function getEnemyScore(difficultyLevel: number) {
  return ENEMY_SCORE + (difficultyLevel - 1) * 10;
}
