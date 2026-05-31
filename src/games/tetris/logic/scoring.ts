const LINE_CLEAR_POINTS = [0, 100, 300, 500, 800] as const;

export function getLineClearScore(linesCleared: number, level: number) {
  return (LINE_CLEAR_POINTS[linesCleared] ?? 0) * level;
}

export function getLevel(totalLinesCleared: number) {
  return Math.floor(totalLinesCleared / 10) + 1;
}

export function getDropInterval(level: number) {
  return Math.max(120, 720 - (level - 1) * 55);
}
