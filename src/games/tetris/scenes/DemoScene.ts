import type { GameApi, GameStats } from "@shared/game";
import Phaser from "phaser";

export class DemoScene extends Phaser.Scene {
  private score = 0;
  private paused = false;
  private scoreText?: Phaser.GameObjects.Text;
  private pauseText?: Phaser.GameObjects.Text;
  private highScoreText?: Phaser.GameObjects.Text;
  private api?: GameApi;
  private stats: GameStats = { highScore: 0 };

  constructor() {
    super("tetris-demo");
  }

  async create() {
    this.api = this.registry.get("alanGameApi") as GameApi | undefined;

    if (this.api) {
      this.stats = await this.api.getStats();
      await this.api.saveStats({
        lastPlayedAt: new Date().toISOString()
      });
    }

    this.drawBoardPlaceholder();
    this.drawHud();
    this.registerInput();
  }

  private drawBoardPlaceholder() {
    const graphics = this.add.graphics();
    const boardX = 286;
    const boardY = 72;
    const cellSize = 24;
    const columns = 10;
    const rows = 20;

    graphics.fillStyle(0x172033, 1);
    graphics.fillRoundedRect(boardX - 14, boardY - 14, columns * cellSize + 28, rows * cellSize + 28, 10);
    graphics.lineStyle(1, 0x334155, 1);

    for (let column = 0; column <= columns; column += 1) {
      const x = boardX + column * cellSize;

      graphics.lineBetween(x, boardY, x, boardY + rows * cellSize);
    }

    for (let row = 0; row <= rows; row += 1) {
      const y = boardY + row * cellSize;

      graphics.lineBetween(boardX, y, boardX + columns * cellSize, y);
    }

    const sampleBlocks = [
      [4, 2, 0x38bdf8],
      [5, 2, 0x38bdf8],
      [4, 3, 0x38bdf8],
      [5, 3, 0x38bdf8],
      [3, 17, 0xf97316],
      [4, 17, 0xf97316],
      [5, 17, 0xf97316],
      [5, 18, 0xf97316]
    ];

    for (const [column, row, color] of sampleBlocks) {
      graphics.fillStyle(color, 1);
      graphics.fillRoundedRect(boardX + column * cellSize + 2, boardY + row * cellSize + 2, 20, 20, 4);
    }
  }

  private drawHud() {
    this.add.text(64, 72, "俄罗斯方块 Demo", {
      color: "#f8fafc",
      fontFamily: "Arial",
      fontSize: "30px",
      fontStyle: "bold"
    });

    this.add.text(64, 126, "用于测试大厅 -> 游戏页 -> Phaser 挂载链路", {
      color: "#aab4c3",
      fontFamily: "Arial",
      fontSize: "16px"
    });

    this.scoreText = this.add.text(682, 106, "", {
      color: "#f8fafc",
      fontFamily: "Arial",
      fontSize: "22px",
      fontStyle: "bold"
    });

    this.highScoreText = this.add.text(682, 146, "", {
      color: "#cbd5e1",
      fontFamily: "Arial",
      fontSize: "16px"
    });

    this.pauseText = this.add.text(682, 220, "", {
      color: "#facc15",
      fontFamily: "Arial",
      fontSize: "18px",
      fontStyle: "bold"
    });

    this.add.text(682, 292, "Space: +100 测试分\nP: 暂停/继续\nEsc: 返回大厅", {
      color: "#aab4c3",
      fontFamily: "Arial",
      fontSize: "16px",
      lineSpacing: 10
    });

    this.syncHud();
  }

  private registerInput() {
    this.input.keyboard?.on("keydown-SPACE", () => {
      if (this.paused) {
        return;
      }

      void this.addDemoScore();
    });

    this.input.keyboard?.on("keydown-P", () => {
      this.paused = !this.paused;
      this.syncHud();
    });

    this.input.keyboard?.on("keydown-ESC", () => {
      this.api?.exit();
    });
  }

  private async addDemoScore() {
    this.score += 100;

    if (this.score > this.stats.highScore) {
      this.stats = await this.api?.saveStats({
        highScore: this.score
      }) ?? { highScore: this.score };
      this.api?.onStatsChanged(this.stats);
    }

    this.syncHud();
  }

  private syncHud() {
    this.scoreText?.setText(`分数 ${this.score}`);
    this.highScoreText?.setText(`本地最高分 ${this.stats.highScore}`);
    this.pauseText?.setText(this.paused ? "已暂停" : "");
  }
}
