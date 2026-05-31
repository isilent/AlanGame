import { getLevel, getLineClearScore } from "./scoring";
import { TETROMINO_ORDER, TETROMINOES, type BlockPoint, type TetrominoKind } from "./tetrominoes";

export const BOARD_COLUMNS = 10;
export const BOARD_ROWS = 20;

export interface BoardCell {
  kind: TetrominoKind;
  color: number;
}

export type Board = Array<Array<BoardCell | null>>;

export interface ActivePiece {
  kind: TetrominoKind;
  rotation: number;
  x: number;
  y: number;
}

export interface LockedResult {
  linesCleared: number;
  scoreAdded: number;
  gameOver: boolean;
}

export class TetrisEngine {
  board: Board = createEmptyBoard();
  activePiece: ActivePiece | null = null;
  nextKind: TetrominoKind = "I";
  score = 0;
  lines = 0;
  level = 1;
  gameOver = false;

  private bag: TetrominoKind[] = [];

  constructor() {
    this.reset();
  }

  reset() {
    this.board = createEmptyBoard();
    this.score = 0;
    this.lines = 0;
    this.level = 1;
    this.gameOver = false;
    this.bag = [];
    this.nextKind = this.takeFromBag();
    this.spawnNextPiece();
  }

  move(dx: number, dy: number) {
    if (!this.activePiece || this.gameOver) {
      return false;
    }

    const movedPiece = {
      ...this.activePiece,
      x: this.activePiece.x + dx,
      y: this.activePiece.y + dy
    };

    if (this.collides(movedPiece)) {
      return false;
    }

    this.activePiece = movedPiece;
    return true;
  }

  rotate() {
    if (!this.activePiece || this.gameOver) {
      return false;
    }

    const rotations = TETROMINOES[this.activePiece.kind].rotations;
    const rotatedPiece = {
      ...this.activePiece,
      rotation: (this.activePiece.rotation + 1) % rotations.length
    };

    if (this.collides(rotatedPiece)) {
      return false;
    }

    this.activePiece = rotatedPiece;
    return true;
  }

  softDrop() {
    if (this.move(0, 1)) {
      this.score += 1;
      return true;
    }

    return false;
  }

  hardDrop() {
    if (!this.activePiece || this.gameOver) {
      return { droppedRows: 0, lockResult: null };
    }

    let droppedRows = 0;

    while (this.move(0, 1)) {
      droppedRows += 1;
    }

    this.score += droppedRows * 2;

    return {
      droppedRows,
      lockResult: this.lockActivePiece()
    };
  }

  tick() {
    if (this.gameOver) {
      return null;
    }

    if (this.move(0, 1)) {
      return null;
    }

    return this.lockActivePiece();
  }

  getActiveBlocks(piece = this.activePiece): BlockPoint[] {
    if (!piece) {
      return [];
    }

    return TETROMINOES[piece.kind].rotations[piece.rotation].map((block) => ({
      x: piece.x + block.x,
      y: piece.y + block.y
    }));
  }

  getGhostPiece() {
    if (!this.activePiece) {
      return null;
    }

    const ghost = { ...this.activePiece };

    while (!this.collides({ ...ghost, y: ghost.y + 1 })) {
      ghost.y += 1;
    }

    return ghost;
  }

  private lockActivePiece(): LockedResult {
    if (!this.activePiece) {
      return { linesCleared: 0, scoreAdded: 0, gameOver: this.gameOver };
    }

    const piece = this.activePiece;

    for (const block of this.getActiveBlocks(piece)) {
      if (block.y < 0) {
        this.gameOver = true;
        this.activePiece = null;
        return { linesCleared: 0, scoreAdded: 0, gameOver: true };
      }

      this.board[block.y][block.x] = {
        kind: piece.kind,
        color: TETROMINOES[piece.kind].color
      };
    }

    const linesCleared = this.clearFullLines();
    const scoreAdded = getLineClearScore(linesCleared, this.level);
    this.score += scoreAdded;
    this.lines += linesCleared;
    this.level = getLevel(this.lines);
    this.spawnNextPiece();

    return {
      linesCleared,
      scoreAdded,
      gameOver: this.gameOver
    };
  }

  private spawnNextPiece() {
    const kind = this.nextKind;

    this.activePiece = {
      kind,
      rotation: 0,
      x: 3,
      y: 0
    };
    this.nextKind = this.takeFromBag();

    if (this.collides(this.activePiece)) {
      this.gameOver = true;
    }
  }

  private clearFullLines() {
    const remainingRows = this.board.filter((row) => row.some((cell) => cell === null));
    const linesCleared = BOARD_ROWS - remainingRows.length;

    while (remainingRows.length < BOARD_ROWS) {
      remainingRows.unshift(createEmptyRow());
    }

    this.board = remainingRows;
    return linesCleared;
  }

  private collides(piece: ActivePiece) {
    for (const block of this.getActiveBlocks(piece)) {
      if (block.x < 0 || block.x >= BOARD_COLUMNS || block.y >= BOARD_ROWS) {
        return true;
      }

      if (block.y >= 0 && this.board[block.y][block.x]) {
        return true;
      }
    }

    return false;
  }

  private takeFromBag() {
    if (this.bag.length === 0) {
      this.bag = shuffle([...TETROMINO_ORDER]);
    }

    return this.bag.pop() ?? "I";
  }
}

function createEmptyBoard(): Board {
  return Array.from({ length: BOARD_ROWS }, createEmptyRow);
}

function createEmptyRow(): Array<BoardCell | null> {
  return Array.from({ length: BOARD_COLUMNS }, () => null);
}

function shuffle<T>(items: T[]) {
  for (let index = items.length - 1; index > 0; index -= 1) {
    const swapIndex = Math.floor(Math.random() * (index + 1));
    [items[index], items[swapIndex]] = [items[swapIndex], items[index]];
  }

  return items;
}
