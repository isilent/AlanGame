import type { GameModule } from "@shared/game";
import { stressShooterGame } from "@games/stress-shooter/StressShooterGame";
import { tetrisGame } from "@games/tetris/TetrisGame";

export const gameModules: GameModule[] = [tetrisGame, stressShooterGame];
