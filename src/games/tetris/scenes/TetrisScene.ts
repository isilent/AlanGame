import type { GameApi, GameStats } from "@shared/game";
import Phaser from "phaser";
import { BOARD_COLUMNS, BOARD_ROWS, TetrisEngine, type LockedResult } from "../logic/TetrisEngine";
import { getDropInterval } from "../logic/scoring";
import { TETROMINOES, type TetrominoKind } from "../logic/tetrominoes";

const BOARD_X = 330;
const BOARD_Y = 58;
const CELL_SIZE = 26;
const BOARD_WIDTH = BOARD_COLUMNS * CELL_SIZE;
const BOARD_HEIGHT = BOARD_ROWS * CELL_SIZE;

export class TetrisScene extends Phaser.Scene {
  private api?: GameApi;
  private stats: GameStats = { highScore: 0 };
  private engine = new TetrisEngine();
  private boardLayer?: Phaser.GameObjects.Graphics;
  private ghostLayer?: Phaser.GameObjects.Graphics;
  private pieceLayer?: Phaser.GameObjects.Graphics;
  private previewLayer?: Phaser.GameObjects.Graphics;
  private scoreText?: Phaser.GameObjects.Text;
  private highScoreText?: Phaser.GameObjects.Text;
  private linesText?: Phaser.GameObjects.Text;
  private levelText?: Phaser.GameObjects.Text;
  private statusText?: Phaser.GameObjects.Text;
  private dropTimer = 0;
  private paused = false;
  private gameEnded = false;
  private cursors?: Phaser.Types.Input.Keyboard.CursorKeys;
  private rotateKey?: Phaser.Input.Keyboard.Key;
  private hardDropKey?: Phaser.Input.Keyboard.Key;
  private pauseKey?: Phaser.Input.Keyboard.Key;
  private restartKey?: Phaser.Input.Keyboard.Key;
  private exitKey?: Phaser.Input.Keyboard.Key;
  private softDropTimer = 0;
  private audioContext?: AudioContext;

  constructor() {
    super("tetris");
  }

  async create() {
    this.api = this.registry.get("alanGameApi") as GameApi | undefined;

    if (this.api) {
      this.stats = await this.api.getStats();
      await this.api.saveStats({
        lastPlayedAt: new Date().toISOString()
      });
    }

    this.drawStaticUi();
    this.registerInput();
    this.syncHud();
    this.renderGame();
  }

  update(_time: number, delta: number) {
    if (this.paused || this.gameEnded) {
      return;
    }

    this.dropTimer += delta;

    if (this.cursors?.down.isDown) {
      this.softDropTimer += delta;

      if (this.softDropTimer > 42) {
        this.softDropTimer = 0;
        if (this.engine.softDrop()) {
          this.playTone(170, 0.025, "triangle", 0.025);
          this.syncHud();
          this.renderGame();
        }
      }
    } else {
      this.softDropTimer = 0;
    }

    if (this.dropTimer >= getDropInterval(this.engine.level)) {
      this.dropTimer = 0;
      this.handleLockResult(this.engine.tick());
      this.renderGame();
    }
  }

  private drawStaticUi() {
    this.cameras.main.setBackgroundColor("#101828");

    this.add.text(56, 48, "俄罗斯方块", {
      color: "#f8fafc",
      fontFamily: "Arial",
      fontSize: "32px",
      fontStyle: "bold"
    });

    this.add.text(56, 92, "第一版可玩原型", {
      color: "#94a3b8",
      fontFamily: "Arial",
      fontSize: "16px"
    });

    this.add.text(56, 152, "操作", {
      color: "#e2e8f0",
      fontFamily: "Arial",
      fontSize: "18px",
      fontStyle: "bold"
    });

    this.add.text(56, 188, "← / →  移动\n↓       软降\n↑ / X   旋转\nSpace   硬降\nP       暂停\nR       重新开始\nEsc     返回大厅", {
      color: "#aab4c3",
      fontFamily: "Arial",
      fontSize: "15px",
      lineSpacing: 9
    });

    this.add.rectangle(BOARD_X - 14, BOARD_Y - 14, BOARD_WIDTH + 28, BOARD_HEIGHT + 28, 0x172033, 1).setOrigin(0, 0);
    this.add
      .rectangle(BOARD_X - 14, BOARD_Y - 14, BOARD_WIDTH + 28, BOARD_HEIGHT + 28)
      .setOrigin(0, 0)
      .setStrokeStyle(1, 0x334155);

    this.boardLayer = this.add.graphics();
    this.ghostLayer = this.add.graphics();
    this.pieceLayer = this.add.graphics();

    const grid = this.add.graphics();
    grid.lineStyle(1, 0x263449, 0.78);

    for (let column = 0; column <= BOARD_COLUMNS; column += 1) {
      const x = BOARD_X + column * CELL_SIZE;
      grid.lineBetween(x, BOARD_Y, x, BOARD_Y + BOARD_HEIGHT);
    }

    for (let row = 0; row <= BOARD_ROWS; row += 1) {
      const y = BOARD_Y + row * CELL_SIZE;
      grid.lineBetween(BOARD_X, y, BOARD_X + BOARD_WIDTH, y);
    }

    this.add.text(660, 62, "下一块", {
      color: "#e2e8f0",
      fontFamily: "Arial",
      fontSize: "18px",
      fontStyle: "bold"
    });
    this.add.rectangle(660, 94, 180, 128, 0x172033, 1).setOrigin(0, 0);
    this.add.rectangle(660, 94, 180, 128).setOrigin(0, 0).setStrokeStyle(1, 0x334155);
    this.previewLayer = this.add.graphics();

    this.scoreText = this.add.text(660, 262, "", hudTextStyle(24, "#f8fafc", true));
    this.highScoreText = this.add.text(660, 312, "", hudTextStyle(16, "#cbd5e1"));
    this.linesText = this.add.text(660, 360, "", hudTextStyle(16, "#cbd5e1"));
    this.levelText = this.add.text(660, 396, "", hudTextStyle(16, "#cbd5e1"));
    this.statusText = this.add.text(660, 470, "", hudTextStyle(18, "#facc15", true));
  }

  private registerInput() {
    this.cursors = this.input.keyboard?.createCursorKeys();
    this.rotateKey = this.input.keyboard?.addKey(Phaser.Input.Keyboard.KeyCodes.X);
    this.hardDropKey = this.input.keyboard?.addKey(Phaser.Input.Keyboard.KeyCodes.SPACE);
    this.pauseKey = this.input.keyboard?.addKey(Phaser.Input.Keyboard.KeyCodes.P);
    this.restartKey = this.input.keyboard?.addKey(Phaser.Input.Keyboard.KeyCodes.R);
    this.exitKey = this.input.keyboard?.addKey(Phaser.Input.Keyboard.KeyCodes.ESC);

    this.input.keyboard?.on("keydown-LEFT", () => this.tryAction(() => this.engine.move(-1, 0), 220));
    this.input.keyboard?.on("keydown-RIGHT", () => this.tryAction(() => this.engine.move(1, 0), 260));
    this.input.keyboard?.on("keydown-UP", () => this.tryAction(() => this.engine.rotate(), 460));
    this.rotateKey?.on("down", () => this.tryAction(() => this.engine.rotate(), 460));
    this.hardDropKey?.on("down", () => {
      if (!this.canPlay()) {
        return;
      }

      const result = this.engine.hardDrop();
      this.playTone(120, 0.08, "square", 0.045);
      this.handleLockResult(result.lockResult);
      this.syncHud();
      this.renderGame();
    });
    this.pauseKey?.on("down", () => {
      if (this.gameEnded) {
        return;
      }

      this.paused = !this.paused;
      this.playTone(this.paused ? 280 : 420, 0.08, "sine", 0.04);
      this.syncHud();
    });
    this.restartKey?.on("down", () => {
      this.restart();
    });
    this.exitKey?.on("down", () => {
      this.api?.exit();
    });
  }

  private tryAction(action: () => boolean, frequency: number) {
    if (!this.canPlay()) {
      return;
    }

    if (action()) {
      this.playTone(frequency, 0.035, "square", 0.025);
      this.renderGame();
    }
  }

  private canPlay() {
    return !this.paused && !this.gameEnded;
  }

  private handleLockResult(result: LockedResult | null) {
    if (!result) {
      return;
    }

    if (result.linesCleared > 0) {
      this.playLineClearSound(result.linesCleared);
    } else {
      this.playTone(90, 0.05, "sawtooth", 0.025);
    }

    if (result.gameOver) {
      void this.finishGame();
    }

    this.syncHud();
  }

  private async finishGame() {
    this.gameEnded = true;
    this.playGameOverSound();

    if (this.engine.score > this.stats.highScore) {
      this.stats = await this.api?.saveStats({
        highScore: this.engine.score,
        lastPlayedAt: new Date().toISOString()
      }) ?? {
        highScore: this.engine.score
      };
      this.api?.onStatsChanged(this.stats);
    }

    this.syncHud();
  }

  private restart() {
    this.engine.reset();
    this.dropTimer = 0;
    this.softDropTimer = 0;
    this.paused = false;
    this.gameEnded = false;
    this.playTone(520, 0.08, "sine", 0.045);
    this.syncHud();
    this.renderGame();
  }

  private renderGame() {
    this.boardLayer?.clear();
    this.ghostLayer?.clear();
    this.pieceLayer?.clear();
    this.previewLayer?.clear();

    this.drawBoardCells();
    this.drawGhostPiece();
    this.drawActivePiece();
    this.drawPreview(this.engine.nextKind);
  }

  private drawBoardCells() {
    if (!this.boardLayer) {
      return;
    }

    for (let row = 0; row < BOARD_ROWS; row += 1) {
      for (let column = 0; column < BOARD_COLUMNS; column += 1) {
        const cell = this.engine.board[row][column];

        if (cell) {
          this.drawBlock(this.boardLayer, BOARD_X + column * CELL_SIZE, BOARD_Y + row * CELL_SIZE, cell.color, 1);
        }
      }
    }
  }

  private drawGhostPiece() {
    if (!this.ghostLayer || !this.engine.activePiece) {
      return;
    }

    const ghost = this.engine.getGhostPiece();

    if (!ghost) {
      return;
    }

    for (const block of this.engine.getActiveBlocks(ghost)) {
      if (block.y >= 0) {
        this.drawBlock(
          this.ghostLayer,
          BOARD_X + block.x * CELL_SIZE,
          BOARD_Y + block.y * CELL_SIZE,
          TETROMINOES[ghost.kind].color,
          0.22
        );
      }
    }
  }

  private drawActivePiece() {
    if (!this.pieceLayer || !this.engine.activePiece) {
      return;
    }

    const piece = this.engine.activePiece;

    for (const block of this.engine.getActiveBlocks(piece)) {
      if (block.y >= 0) {
        this.drawBlock(
          this.pieceLayer,
          BOARD_X + block.x * CELL_SIZE,
          BOARD_Y + block.y * CELL_SIZE,
          TETROMINOES[piece.kind].color,
          1
        );
      }
    }
  }

  private drawPreview(kind: TetrominoKind) {
    if (!this.previewLayer) {
      return;
    }

    const shape = TETROMINOES[kind].rotations[0];
    const minX = Math.min(...shape.map((block) => block.x));
    const maxX = Math.max(...shape.map((block) => block.x));
    const minY = Math.min(...shape.map((block) => block.y));
    const maxY = Math.max(...shape.map((block) => block.y));
    const offsetX = 750 - ((maxX - minX + 1) * CELL_SIZE) / 2 - minX * CELL_SIZE;
    const offsetY = 158 - ((maxY - minY + 1) * CELL_SIZE) / 2 - minY * CELL_SIZE;

    for (const block of shape) {
      this.drawBlock(
        this.previewLayer,
        offsetX + block.x * CELL_SIZE,
        offsetY + block.y * CELL_SIZE,
        TETROMINOES[kind].color,
        1
      );
    }
  }

  private drawBlock(
    graphics: Phaser.GameObjects.Graphics,
    x: number,
    y: number,
    color: number,
    alpha: number
  ) {
    graphics.fillStyle(color, alpha);
    graphics.fillRoundedRect(x + 2, y + 2, CELL_SIZE - 4, CELL_SIZE - 4, 4);
    graphics.lineStyle(1, 0xffffff, alpha * 0.25);
    graphics.strokeRoundedRect(x + 2, y + 2, CELL_SIZE - 4, CELL_SIZE - 4, 4);
  }

  private syncHud() {
    this.scoreText?.setText(`分数\n${this.engine.score}`);
    this.highScoreText?.setText(`本地最高分 ${Math.max(this.stats.highScore, this.engine.score)}`);
    this.linesText?.setText(`消除行数 ${this.engine.lines}`);
    this.levelText?.setText(`等级 ${this.engine.level}`);

    if (this.gameEnded) {
      this.statusText?.setText("游戏结束\n按 R 重新开始");
    } else if (this.paused) {
      this.statusText?.setText("已暂停\n按 P 继续");
    } else {
      this.statusText?.setText("");
    }
  }

  private playLineClearSound(linesCleared: number) {
    const base = linesCleared === 4 ? 520 : 420;

    for (let index = 0; index < linesCleared; index += 1) {
      this.time.delayedCall(index * 55, () => {
        this.playTone(base + index * 90, 0.08, "triangle", 0.055);
      });
    }
  }

  private playGameOverSound() {
    [320, 220, 140].forEach((frequency, index) => {
      this.time.delayedCall(index * 90, () => {
        this.playTone(frequency, 0.12, "sawtooth", 0.045);
      });
    });
  }

  private playTone(
    frequency: number,
    duration: number,
    type: OscillatorType,
    volume: number
  ) {
    const audioWindow = window as Window & typeof globalThis & {
      webkitAudioContext?: typeof AudioContext;
    };
    const AudioContextCtor = audioWindow.AudioContext ?? audioWindow.webkitAudioContext;

    if (!AudioContextCtor) {
      return;
    }

    this.audioContext ??= new AudioContextCtor();

    const oscillator = this.audioContext.createOscillator();
    const gain = this.audioContext.createGain();
    oscillator.type = type;
    oscillator.frequency.value = frequency;
    gain.gain.value = volume;
    oscillator.connect(gain);
    gain.connect(this.audioContext.destination);
    oscillator.start();
    gain.gain.exponentialRampToValueAtTime(0.0001, this.audioContext.currentTime + duration);
    oscillator.stop(this.audioContext.currentTime + duration);
  }
}

function hudTextStyle(fontSize: number, color: string, bold = false): Phaser.Types.GameObjects.Text.TextStyle {
  return {
    color,
    fontFamily: "Arial",
    fontSize: `${fontSize}px`,
    fontStyle: bold ? "bold" : ""
  };
}
