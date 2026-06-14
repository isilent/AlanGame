import type { GameApi, GameStats } from "@shared/game";
import Phaser from "phaser";
import { getShooterDifficulty, type ShooterDifficulty } from "../logic/difficulty";
import { getEnemyScore } from "../logic/scoring";

const GAME_WIDTH = 960;
const GAME_HEIGHT = 640;
const ARENA_X = 34;
const ARENA_Y = 86;
const ARENA_WIDTH = 636;
const ARENA_HEIGHT = 508;
const ARMORY_X = 700;
const ARMORY_Y = 86;
const ARMORY_WIDTH = 226;
const ARMORY_HEIGHT = 508;
const ARMORY_ROW_START_Y = ARMORY_Y + 80;
const ARMORY_ROW_HEIGHT = 34;
const ARMORY_ROW_GAP = 5;
const PLAYER_RADIUS = 18;
const PLAYER_SPEED = 260;
const PLAYER_MAX_HEALTH = 6;
const DAMAGE_INVULNERABLE_MS = 820;
const ENEMY_RADIUS = 15;
const ENEMY_HEALTH = 2;

interface WeaponConfig {
  id: string;
  name: string;
  detail: string;
  color: number;
  bulletRadius: number;
  bulletSpeed: number;
  bulletLifetimeMs: number;
  shotIntervalMs: number;
  pelletCount: number;
  spreadRadians: number;
  pierce: number;
}

interface MedicineConfig {
  id: string;
  name: string;
  detail: string;
  heal: number;
  startingStock: number;
  cooldownMs: number;
  color: number;
}

const WEAPONS: WeaponConfig[] = [
  {
    id: "pulse-pistol",
    name: "脉冲手枪",
    detail: "稳定单发",
    color: 0xfacc15,
    bulletRadius: 4,
    bulletSpeed: 620,
    bulletLifetimeMs: 1100,
    shotIntervalMs: 160,
    pelletCount: 1,
    spreadRadians: 0,
    pierce: 1
  },
  {
    id: "scatter-gun",
    name: "散射枪",
    detail: "近距多弹",
    color: 0xfb923c,
    bulletRadius: 4,
    bulletSpeed: 560,
    bulletLifetimeMs: 760,
    shotIntervalMs: 420,
    pelletCount: 5,
    spreadRadians: 0.18,
    pierce: 1
  },
  {
    id: "rapid-carbine",
    name: "速射卡宾",
    detail: "高速压制",
    color: 0x67e8f9,
    bulletRadius: 3,
    bulletSpeed: 700,
    bulletLifetimeMs: 900,
    shotIntervalMs: 95,
    pelletCount: 1,
    spreadRadians: 0,
    pierce: 1
  },
  {
    id: "heavy-revolver",
    name: "重型左轮",
    detail: "慢射重弹",
    color: 0xf97316,
    bulletRadius: 6,
    bulletSpeed: 680,
    bulletLifetimeMs: 980,
    shotIntervalMs: 310,
    pelletCount: 1,
    spreadRadians: 0,
    pierce: 1
  },
  {
    id: "rail-rifle",
    name: "轨道步枪",
    detail: "穿透直线",
    color: 0xa78bfa,
    bulletRadius: 4,
    bulletSpeed: 900,
    bulletLifetimeMs: 820,
    shotIntervalMs: 520,
    pelletCount: 1,
    spreadRadians: 0,
    pierce: 3
  },
  {
    id: "plasma-cannon",
    name: "等离子炮",
    detail: "大弹慢速",
    color: 0x22c55e,
    bulletRadius: 8,
    bulletSpeed: 430,
    bulletLifetimeMs: 1200,
    shotIntervalMs: 620,
    pelletCount: 1,
    spreadRadians: 0,
    pierce: 1
  },
  {
    id: "fan-sprayer",
    name: "扇形喷枪",
    detail: "宽角清场",
    color: 0xf472b6,
    bulletRadius: 3,
    bulletSpeed: 520,
    bulletLifetimeMs: 640,
    shotIntervalMs: 470,
    pelletCount: 7,
    spreadRadians: 0.16,
    pierce: 1
  },
  {
    id: "spark-smg",
    name: "星火微冲",
    detail: "双发速射",
    color: 0x2dd4bf,
    bulletRadius: 3,
    bulletSpeed: 760,
    bulletLifetimeMs: 760,
    shotIntervalMs: 130,
    pelletCount: 2,
    spreadRadians: 0.05,
    pierce: 1
  }
];

const MEDICINES: MedicineConfig[] = [
  {
    id: "bandage",
    name: "止血绷带",
    detail: "+1",
    heal: 1,
    startingStock: 3,
    cooldownMs: 850,
    color: 0x86efac
  },
  {
    id: "medkit",
    name: "医疗包",
    detail: "+2",
    heal: 2,
    startingStock: 2,
    cooldownMs: 1400,
    color: 0x22c55e
  },
  {
    id: "stimulant",
    name: "强心针",
    detail: "+3",
    heal: 3,
    startingStock: 1,
    cooldownMs: 2200,
    color: 0xfacc15
  }
];

interface Bullet {
  shape: Phaser.GameObjects.Arc;
  vx: number;
  vy: number;
  lifeMs: number;
  radius: number;
  lifetimeMs: number;
  hitsLeft: number;
  color: number;
}

interface Enemy {
  shape: Phaser.GameObjects.Arc;
  speed: number;
  radius: number;
  health: number;
}

interface ArmoryRow {
  background: Phaser.GameObjects.Rectangle;
  nameText: Phaser.GameObjects.Text;
  detailText: Phaser.GameObjects.Text;
}

export class StressShooterScene extends Phaser.Scene {
  private api?: GameApi;
  private stats: GameStats = { highScore: 0 };
  private player?: Phaser.GameObjects.Polygon;
  private scoreText?: Phaser.GameObjects.Text;
  private highScoreText?: Phaser.GameObjects.Text;
  private healthText?: Phaser.GameObjects.Text;
  private levelText?: Phaser.GameObjects.Text;
  private statusText?: Phaser.GameObjects.Text;
  private currentWeaponText?: Phaser.GameObjects.Text;
  private armoryHintText?: Phaser.GameObjects.Text;
  private medicineText?: Phaser.GameObjects.Text;
  private armoryRows: ArmoryRow[] = [];
  private moveKeys?: {
    up: Phaser.Input.Keyboard.Key;
    down: Phaser.Input.Keyboard.Key;
    left: Phaser.Input.Keyboard.Key;
    right: Phaser.Input.Keyboard.Key;
  };
  private pauseKey?: Phaser.Input.Keyboard.Key;
  private restartKey?: Phaser.Input.Keyboard.Key;
  private exitKey?: Phaser.Input.Keyboard.Key;
  private bullets: Bullet[] = [];
  private enemies: Enemy[] = [];
  private medicineStock = MEDICINES.map((medicine) => medicine.startingStock);
  private selectedWeaponIndex = 0;
  private playerHealth = PLAYER_MAX_HEALTH;
  private score = 0;
  private elapsedMs = 0;
  private spawnTimerMs = 0;
  private lastShotAtMs = Number.NEGATIVE_INFINITY;
  private medicineCooldownUntilMs = 0;
  private medicineStatus = "";
  private medicineStatusUntilMs = 0;
  private invulnerableUntilMs = 0;
  private paused = false;
  private armoryPaused = false;
  private gameEnded = false;

  constructor() {
    super("stress-shooter");
  }

  create() {
    this.api = this.registry.get("alanGameApi") as GameApi | undefined;

    this.drawArena();
    this.drawHud();
    this.drawArmory();
    this.createPlayer();
    this.registerInput();
    this.syncHud(getShooterDifficulty(0));
    this.syncArmory();
    this.syncMedicine();
    void this.loadStats();
  }

  update(time: number, delta: number) {
    if (this.paused || this.gameEnded || !this.player) {
      return;
    }

    const difficulty = getShooterDifficulty(this.elapsedMs / 1000);

    this.elapsedMs += delta;
    this.updatePlayer(delta);
    this.updateAim();
    this.updateSpawning(delta, difficulty);
    this.updateBullets(delta);
    this.updateEnemies(delta);
    this.handleBulletEnemyCollisions(difficulty);
    this.handlePlayerEnemyCollisions(time);
    this.updatePlayerFeedback(time);

    if (this.input.activePointer.leftButtonDown()) {
      this.tryShoot(time);
    }

    this.syncHud(difficulty);
    this.syncMedicine();
  }

  private get selectedWeapon() {
    return WEAPONS[this.selectedWeaponIndex];
  }

  private async loadStats() {
    if (!this.api) {
      return;
    }

    this.stats = await this.api.getStats();
    this.syncHud(getShooterDifficulty(this.elapsedMs / 1000));

    this.stats = await this.api.saveStats({
      lastPlayedAt: new Date().toISOString()
    });
    this.syncHud(getShooterDifficulty(this.elapsedMs / 1000));
  }

  private drawArena() {
    this.cameras.main.setBackgroundColor("#0f172a");

    const grid = this.add.graphics();
    grid.fillStyle(0x111827, 1);
    grid.fillRect(0, 0, GAME_WIDTH, GAME_HEIGHT);
    grid.fillStyle(0x172033, 1);
    grid.fillRoundedRect(ARENA_X, ARENA_Y, ARENA_WIDTH, ARENA_HEIGHT, 8);
    grid.lineStyle(1, 0x263449, 0.9);

    for (let x = ARENA_X; x <= ARENA_X + ARENA_WIDTH; x += 32) {
      grid.lineBetween(x, ARENA_Y, x, ARENA_Y + ARENA_HEIGHT);
    }

    for (let y = ARENA_Y; y <= ARENA_Y + ARENA_HEIGHT; y += 32) {
      grid.lineBetween(ARENA_X, y, ARENA_X + ARENA_WIDTH, y);
    }

    grid.lineStyle(2, 0x475569, 1);
    grid.strokeRoundedRect(ARENA_X, ARENA_Y, ARENA_WIDTH, ARENA_HEIGHT, 8);

    this.add.text(
      36,
      608,
      "WASD 移动   左键射击   右键军火库/切枪   R 使用药品   P 暂停   Esc 返回大厅",
      smallTextStyle("#94a3b8")
    );
  }

  private drawHud() {
    this.add.text(36, 22, "解压射击", {
      color: "#f8fafc",
      fontFamily: textFont(),
      fontSize: "28px",
      fontStyle: "bold"
    });
    this.add.text(36, 54, "战场收缩，右侧军火库可暂停切换枪械。", smallTextStyle("#94a3b8"));

    this.healthText = this.add.text(286, 26, "", hudTextStyle("#fca5a5"));
    this.scoreText = this.add.text(412, 26, "", hudTextStyle("#f8fafc"));
    this.highScoreText = this.add.text(522, 26, "", hudTextStyle("#c4b5fd"));
    this.levelText = this.add.text(636, 26, "", hudTextStyle("#93c5fd"));
    this.statusText = this.add
      .text(ARENA_X + ARENA_WIDTH / 2, ARENA_Y + ARENA_HEIGHT / 2, "", {
        align: "center",
        color: "#f8fafc",
        fontFamily: textFont(),
        fontSize: "28px",
        fontStyle: "bold",
        lineSpacing: 12
      })
      .setOrigin(0.5);
  }

  private drawArmory() {
    const panel = this.add.graphics();
    panel.fillStyle(0x0f172a, 1);
    panel.fillRoundedRect(ARMORY_X, ARMORY_Y, ARMORY_WIDTH, ARMORY_HEIGHT, 8);
    panel.lineStyle(1, 0x334155, 1);
    panel.strokeRoundedRect(ARMORY_X, ARMORY_Y, ARMORY_WIDTH, ARMORY_HEIGHT, 8);

    this.add.text(ARMORY_X + 18, ARMORY_Y + 20, "军火库", {
      color: "#f8fafc",
      fontFamily: textFont(),
      fontSize: "22px",
      fontStyle: "bold"
    });
    this.armoryHintText = this.add.text(
      ARMORY_X + 18,
      ARMORY_Y + 52,
      "右键暂停后循环切换",
      smallTextStyle("#94a3b8")
    );
    this.currentWeaponText = this.add.text(
      ARMORY_X + 18,
      ARMORY_Y + ARMORY_HEIGHT - 38,
      "",
      {
        color: "#f8fafc",
        fontFamily: textFont(),
        fontSize: "13px",
        fontStyle: "bold",
        lineSpacing: 5
      }
    );
    this.medicineText = this.add.text(
      ARMORY_X + 18,
      ARMORY_Y + ARMORY_HEIGHT - 116,
      "",
      {
        color: "#d1fae5",
        fontFamily: textFont(),
        fontSize: "12px",
        fontStyle: "bold",
        lineSpacing: 4
      }
    );

    WEAPONS.forEach((weapon, index) => {
      const y = ARMORY_ROW_START_Y + index * (ARMORY_ROW_HEIGHT + ARMORY_ROW_GAP);
      const background = this.add
        .rectangle(ARMORY_X + 18, y, ARMORY_WIDTH - 36, ARMORY_ROW_HEIGHT, 0x111827, 1)
        .setOrigin(0, 0);
      background.setStrokeStyle(1, 0x334155, 1);

      const nameText = this.add.text(ARMORY_X + 30, y + 5, weapon.name, {
        color: "#cbd5e1",
        fontFamily: textFont(),
        fontSize: "14px",
        fontStyle: "bold"
      });
      const detailText = this.add.text(ARMORY_X + 30, y + 22, "", tinyTextStyle("#94a3b8"));

      this.armoryRows.push({ background, nameText, detailText });
    });
  }

  private createPlayer() {
    this.player = this.add.polygon(
      ARENA_X + ARENA_WIDTH / 2,
      ARENA_Y + ARENA_HEIGHT / 2,
      [24, 0, -16, -14, -9, 0, -16, 14],
      0x38bdf8,
      1
    );
    this.player.setStrokeStyle(2, 0xe0f2fe, 0.9);
  }

  private registerInput() {
    const keyboard = this.input.keyboard;
    this.input.mouse?.disableContextMenu();

    if (!keyboard) {
      return;
    }

    this.moveKeys = {
      up: keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.W),
      down: keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.S),
      left: keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.A),
      right: keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.D)
    };
    this.pauseKey = keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.P);
    this.restartKey = keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.R);
    this.exitKey = keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.ESC);

    this.pauseKey.on("down", () => this.togglePause());
    this.restartKey.on("down", () => this.handleRKey());
    this.exitKey.on("down", () => this.api?.exit());
    this.input.on("pointerdown", (pointer: Phaser.Input.Pointer) => {
      if (pointer.rightButtonDown()) {
        this.pauseAndCycleWeapon();
        return;
      }

      if (!pointer.leftButtonDown()) {
        return;
      }

      if (this.armoryPaused) {
        this.resumeFromArmory();
        return;
      }

      this.tryShoot(this.time.now);
    });
  }

  private updatePlayer(delta: number) {
    if (!this.player || !this.moveKeys) {
      return;
    }

    const move = new Phaser.Math.Vector2(0, 0);

    if (this.moveKeys.up.isDown) {
      move.y -= 1;
    }

    if (this.moveKeys.down.isDown) {
      move.y += 1;
    }

    if (this.moveKeys.left.isDown) {
      move.x -= 1;
    }

    if (this.moveKeys.right.isDown) {
      move.x += 1;
    }

    if (move.lengthSq() === 0) {
      return;
    }

    move.normalize().scale(PLAYER_SPEED * (delta / 1000));
    this.player.x = Phaser.Math.Clamp(this.player.x + move.x, ARENA_X + PLAYER_RADIUS, ARENA_X + ARENA_WIDTH - PLAYER_RADIUS);
    this.player.y = Phaser.Math.Clamp(this.player.y + move.y, ARENA_Y + PLAYER_RADIUS, ARENA_Y + ARENA_HEIGHT - PLAYER_RADIUS);
  }

  private updateAim() {
    if (!this.player) {
      return;
    }

    const pointer = this.input.activePointer;
    const angle = Phaser.Math.Angle.Between(this.player.x, this.player.y, pointer.worldX, pointer.worldY);
    this.player.setRotation(angle);
  }

  private updateSpawning(delta: number, difficulty: ShooterDifficulty) {
    if (this.enemies.length >= difficulty.maxEnemies) {
      return;
    }

    this.spawnTimerMs += delta;

    if (this.spawnTimerMs < difficulty.spawnIntervalMs) {
      return;
    }

    this.spawnTimerMs = 0;
    this.spawnEnemy(difficulty.enemySpeed);
  }

  private spawnEnemy(speed: number) {
    const side = Phaser.Math.Between(0, 3);
    let x = ARENA_X;
    let y = ARENA_Y;

    if (side === 0) {
      x = Phaser.Math.Between(ARENA_X + ENEMY_RADIUS, ARENA_X + ARENA_WIDTH - ENEMY_RADIUS);
      y = ARENA_Y + ENEMY_RADIUS;
    } else if (side === 1) {
      x = ARENA_X + ARENA_WIDTH - ENEMY_RADIUS;
      y = Phaser.Math.Between(ARENA_Y + ENEMY_RADIUS, ARENA_Y + ARENA_HEIGHT - ENEMY_RADIUS);
    } else if (side === 2) {
      x = Phaser.Math.Between(ARENA_X + ENEMY_RADIUS, ARENA_X + ARENA_WIDTH - ENEMY_RADIUS);
      y = ARENA_Y + ARENA_HEIGHT - ENEMY_RADIUS;
    } else {
      x = ARENA_X + ENEMY_RADIUS;
      y = Phaser.Math.Between(ARENA_Y + ENEMY_RADIUS, ARENA_Y + ARENA_HEIGHT - ENEMY_RADIUS);
    }

    const shape = this.add.circle(x, y, ENEMY_RADIUS, 0xef4444, 1);
    shape.setStrokeStyle(2, 0x7f1d1d, 0.9);
    this.enemies.push({ shape, speed, radius: ENEMY_RADIUS, health: ENEMY_HEALTH });
  }

  private updateBullets(delta: number) {
    for (let index = this.bullets.length - 1; index >= 0; index -= 1) {
      const bullet = this.bullets[index];
      bullet.lifeMs += delta;
      bullet.shape.x += bullet.vx * (delta / 1000);
      bullet.shape.y += bullet.vy * (delta / 1000);

      if (bullet.lifeMs >= bullet.lifetimeMs || !this.isInsideArena(bullet.shape.x, bullet.shape.y, -bullet.radius)) {
        this.removeBullet(index);
      }
    }
  }

  private updateEnemies(delta: number) {
    if (!this.player) {
      return;
    }

    for (const enemy of this.enemies) {
      const angle = Phaser.Math.Angle.Between(enemy.shape.x, enemy.shape.y, this.player.x, this.player.y);
      enemy.shape.x += Math.cos(angle) * enemy.speed * (delta / 1000);
      enemy.shape.y += Math.sin(angle) * enemy.speed * (delta / 1000);
    }
  }

  private handleBulletEnemyCollisions(difficulty: ShooterDifficulty) {
    for (let bulletIndex = this.bullets.length - 1; bulletIndex >= 0; bulletIndex -= 1) {
      const bullet = this.bullets[bulletIndex];
      let bulletRemoved = false;

      for (let enemyIndex = this.enemies.length - 1; enemyIndex >= 0; enemyIndex -= 1) {
        const enemy = this.enemies[enemyIndex];

        if (!circlesOverlap(bullet.shape.x, bullet.shape.y, bullet.radius, enemy.shape.x, enemy.shape.y, enemy.radius)) {
          continue;
        }

        enemy.health -= 1;
        this.createEnemyHitEffect(enemy.shape.x, enemy.shape.y, bullet.color);

        if (enemy.health <= 0) {
          this.createPopEffect(enemy.shape.x, enemy.shape.y, bullet.color);
          this.removeEnemy(enemyIndex);
          this.score += getEnemyScore(difficulty.level);
        } else {
          enemy.shape.setFillStyle(0xfb7185, 1);
        }

        bullet.hitsLeft -= 1;

        if (bullet.hitsLeft <= 0) {
          this.removeBullet(bulletIndex);
          bulletRemoved = true;
          break;
        }
      }

      if (bulletRemoved) {
        continue;
      }
    }
  }

  private handlePlayerEnemyCollisions(time: number) {
    if (!this.player || time < this.invulnerableUntilMs) {
      return;
    }

    for (let index = this.enemies.length - 1; index >= 0; index -= 1) {
      const enemy = this.enemies[index];

      if (!circlesOverlap(this.player.x, this.player.y, PLAYER_RADIUS, enemy.shape.x, enemy.shape.y, enemy.radius)) {
        continue;
      }

      this.removeEnemy(index);
      this.playerHealth -= 1;
      this.invulnerableUntilMs = time + DAMAGE_INVULNERABLE_MS;
      this.createPopEffect(this.player.x, this.player.y, 0xfb7185);

      if (this.playerHealth <= 0) {
        void this.finishGame();
      }

      return;
    }
  }

  private updatePlayerFeedback(time: number) {
    if (!this.player) {
      return;
    }

    if (time < this.invulnerableUntilMs) {
      this.player.setAlpha(Math.floor(time / 90) % 2 === 0 ? 0.35 : 1);
    } else {
      this.player.setAlpha(1);
    }
  }

  private tryShoot(time: number) {
    if (!this.player || !this.canPlay() || time - this.lastShotAtMs < this.selectedWeapon.shotIntervalMs) {
      return;
    }

    const pointer = this.input.activePointer;
    const baseAngle = Phaser.Math.Angle.Between(this.player.x, this.player.y, pointer.worldX, pointer.worldY);
    const weapon = this.selectedWeapon;
    const centerOffset = (weapon.pelletCount - 1) / 2;

    for (let index = 0; index < weapon.pelletCount; index += 1) {
      const angle = baseAngle + (index - centerOffset) * weapon.spreadRadians;
      this.createBullet(angle, weapon);
    }

    this.lastShotAtMs = time;
  }

  private handleRKey() {
    if (this.gameEnded) {
      this.restart();
      return;
    }

    this.useMedicine();
  }

  private useMedicine() {
    if (this.paused || this.armoryPaused) {
      return;
    }

    const now = this.time.now;

    if (now < this.medicineCooldownUntilMs) {
      this.setMedicineStatus("药品冷却中", 650);
      return;
    }

    if (this.playerHealth >= PLAYER_MAX_HEALTH) {
      this.setMedicineStatus("生命已满", 650);
      return;
    }

    const medicineIndex = this.chooseMedicineIndex();

    if (medicineIndex === undefined) {
      this.setMedicineStatus("药品已用完", 800);
      return;
    }

    const medicine = MEDICINES[medicineIndex];
    const previousHealth = this.playerHealth;
    this.medicineStock[medicineIndex] -= 1;
    this.playerHealth = Math.min(PLAYER_MAX_HEALTH, this.playerHealth + medicine.heal);
    this.medicineCooldownUntilMs = now + medicine.cooldownMs;
    this.setMedicineStatus(`${medicine.name} +${this.playerHealth - previousHealth}`, 900);
    this.createHealEffect(this.playerHealth - previousHealth, medicine.color);
    this.syncHud(getShooterDifficulty(this.elapsedMs / 1000));
    this.syncMedicine();
  }

  private chooseMedicineIndex() {
    const missingHealth = PLAYER_MAX_HEALTH - this.playerHealth;

    if (missingHealth <= 0) {
      return undefined;
    }

    const available = MEDICINES
      .map((medicine, index) => ({ medicine, index }))
      .filter(({ index }) => this.medicineStock[index] > 0);

    if (available.length === 0) {
      return undefined;
    }

    const exactOrEnough = available
      .filter(({ medicine }) => medicine.heal >= missingHealth)
      .sort((left, right) => left.medicine.heal - right.medicine.heal);

    if (exactOrEnough[0]) {
      return exactOrEnough[0].index;
    }

    return available.sort((left, right) => right.medicine.heal - left.medicine.heal)[0].index;
  }

  private createBullet(angle: number, weapon: WeaponConfig) {
    if (!this.player) {
      return;
    }

    const direction = new Phaser.Math.Vector2(Math.cos(angle), Math.sin(angle));
    const shape = this.add.circle(
      this.player.x + direction.x * (PLAYER_RADIUS + weapon.bulletRadius),
      this.player.y + direction.y * (PLAYER_RADIUS + weapon.bulletRadius),
      weapon.bulletRadius,
      weapon.color,
      1
    );

    this.bullets.push({
      shape,
      vx: direction.x * weapon.bulletSpeed,
      vy: direction.y * weapon.bulletSpeed,
      lifeMs: 0,
      radius: weapon.bulletRadius,
      lifetimeMs: weapon.bulletLifetimeMs,
      hitsLeft: weapon.pierce,
      color: weapon.color
    });
  }

  private pauseAndCycleWeapon() {
    if (this.gameEnded) {
      return;
    }

    this.paused = true;
    this.armoryPaused = true;
    this.selectedWeaponIndex = (this.selectedWeaponIndex + 1) % WEAPONS.length;
    this.lastShotAtMs = this.time.now;
    this.syncArmory();
    this.syncHud(getShooterDifficulty(this.elapsedMs / 1000));
  }

  private resumeFromArmory() {
    if (this.gameEnded) {
      return;
    }

    this.paused = false;
    this.armoryPaused = false;
    this.lastShotAtMs = this.time.now;
    this.syncArmory();
    this.syncHud(getShooterDifficulty(this.elapsedMs / 1000));
  }

  private togglePause() {
    if (this.gameEnded) {
      return;
    }

    if (this.armoryPaused) {
      this.resumeFromArmory();
      return;
    }

    this.paused = !this.paused;
    this.syncArmory();
    this.syncHud(getShooterDifficulty(this.elapsedMs / 1000));
  }

  private restart() {
    this.clearDynamicObjects();
    this.playerHealth = PLAYER_MAX_HEALTH;
    this.score = 0;
    this.elapsedMs = 0;
    this.spawnTimerMs = 0;
    this.lastShotAtMs = Number.NEGATIVE_INFINITY;
    this.medicineStock = MEDICINES.map((medicine) => medicine.startingStock);
    this.medicineCooldownUntilMs = 0;
    this.medicineStatus = "";
    this.medicineStatusUntilMs = 0;
    this.invulnerableUntilMs = 0;
    this.paused = false;
    this.armoryPaused = false;
    this.gameEnded = false;

    if (this.player) {
      this.player.setPosition(ARENA_X + ARENA_WIDTH / 2, ARENA_Y + ARENA_HEIGHT / 2);
      this.player.setAlpha(1);
    }

    this.syncArmory();
    this.syncMedicine();
    this.syncHud(getShooterDifficulty(0));
  }

  private async finishGame() {
    if (this.gameEnded) {
      return;
    }

    this.gameEnded = true;
    this.armoryPaused = false;
    this.clearBullets();

    if (this.score > this.stats.highScore) {
      this.stats = await this.api?.saveStats({
        highScore: this.score,
        lastPlayedAt: new Date().toISOString()
      }) ?? {
        highScore: this.score
      };
      this.api?.onStatsChanged(this.stats);
    }

    this.syncArmory();
    this.syncMedicine();
    this.syncHud(getShooterDifficulty(this.elapsedMs / 1000));
  }

  private clearDynamicObjects() {
    this.clearBullets();

    for (const enemy of this.enemies) {
      enemy.shape.destroy();
    }

    this.enemies = [];
  }

  private clearBullets() {
    for (const bullet of this.bullets) {
      bullet.shape.destroy();
    }

    this.bullets = [];
  }

  private removeBullet(index: number) {
    this.bullets[index].shape.destroy();
    this.bullets.splice(index, 1);
  }

  private removeEnemy(index: number) {
    this.enemies[index].shape.destroy();
    this.enemies.splice(index, 1);
  }

  private createEnemyHitEffect(x: number, y: number, color: number) {
    const spark = this.add.circle(x, y, 6, color, 0.8);

    this.tweens.add({
      targets: spark,
      alpha: 0,
      duration: 120,
      scale: 1.6,
      onComplete: () => spark.destroy()
    });
  }

  private createPopEffect(x: number, y: number, color: number) {
    const ring = this.add.circle(x, y, 12, color, 0);
    ring.setStrokeStyle(2, color, 0.7);

    this.tweens.add({
      targets: ring,
      alpha: 0,
      duration: 180,
      scale: 2.2,
      onComplete: () => ring.destroy()
    });
  }

  private createHealEffect(amount: number, color: number) {
    if (!this.player || amount <= 0) {
      return;
    }

    const ring = this.add.circle(this.player.x, this.player.y, 20, color, 0);
    ring.setStrokeStyle(3, color, 0.78);

    const text = this.add
      .text(this.player.x, this.player.y - 34, `+${amount}`, {
        color: "#bbf7d0",
        fontFamily: textFont(),
        fontSize: "20px",
        fontStyle: "bold"
      })
      .setOrigin(0.5);

    this.tweens.add({
      targets: ring,
      alpha: 0,
      duration: 360,
      scale: 2,
      onComplete: () => ring.destroy()
    });
    this.tweens.add({
      targets: text,
      alpha: 0,
      duration: 620,
      y: text.y - 24,
      onComplete: () => text.destroy()
    });
  }

  private canPlay() {
    return !this.paused && !this.gameEnded;
  }

  private isInsideArena(x: number, y: number, padding = 0) {
    return (
      x >= ARENA_X - padding &&
      x <= ARENA_X + ARENA_WIDTH + padding &&
      y >= ARENA_Y - padding &&
      y <= ARENA_Y + ARENA_HEIGHT + padding
    );
  }

  private syncHud(difficulty: ShooterDifficulty) {
    this.healthText?.setText(`生命 ${this.playerHealth}/${PLAYER_MAX_HEALTH}`);
    this.scoreText?.setText(`分数 ${this.score}`);
    this.highScoreText?.setText(`最高 ${Math.max(this.stats.highScore, this.score)}`);
    this.levelText?.setText(`压力 ${difficulty.level}`);

    if (this.gameEnded) {
      this.statusText?.setText("游戏结束\nR 重新开始   Esc 返回大厅");
    } else if (this.armoryPaused) {
      this.statusText?.setText("军火库已暂停\n右键切换枪械   左键继续");
    } else if (this.paused) {
      this.statusText?.setText("已暂停\nP 继续");
    } else {
      this.statusText?.setText("");
    }
  }

  private setMedicineStatus(message: string, durationMs: number) {
    this.medicineStatus = message;
    this.medicineStatusUntilMs = this.time.now + durationMs;
    this.syncMedicine();
  }

  private syncMedicine() {
    const now = this.time.now;

    if (this.medicineStatus && now >= this.medicineStatusUntilMs) {
      this.medicineStatus = "";
    }

    const cooldownMs = Math.max(0, this.medicineCooldownUntilMs - now);
    const cooldownText = cooldownMs > 0 ? `${(cooldownMs / 1000).toFixed(1)}s` : "就绪";
    const statusLine = this.medicineStatus ? `\n${this.medicineStatus}` : "";

    this.medicineText?.setText(
      `药品  R回血\n绷带x${this.medicineStock[0]}  包x${this.medicineStock[1]}  针x${this.medicineStock[2]}\n冷却: ${cooldownText}${statusLine}`
    );
  }

  private syncArmory() {
    this.armoryHintText?.setText(this.armoryPaused ? "右键继续切换，左键返回战场" : "右键暂停后循环切换");

    WEAPONS.forEach((weapon, index) => {
      const row = this.armoryRows[index];
      const selected = index === this.selectedWeaponIndex;

      row.background.setFillStyle(selected ? 0x1d4ed8 : 0x111827, selected ? 1 : 0.95);
      row.background.setStrokeStyle(1, selected ? 0x93c5fd : 0x334155, 1);
      row.nameText.setText(`${selected ? "● " : ""}${weapon.name}`);
      row.nameText.setColor(selected ? "#f8fafc" : "#cbd5e1");
      const pierceText = weapon.pierce > 1 ? ` / 穿${weapon.pierce}` : "";
      row.detailText.setText(`${weapon.detail} / ${weapon.pelletCount}弹 / ${weapon.shotIntervalMs}ms${pierceText}`);
      row.detailText.setColor(selected ? "#dbeafe" : "#94a3b8");
    });

    this.currentWeaponText?.setText(
      `当前: ${this.selectedWeapon.name}\n${this.selectedWeapon.detail} / ${this.selectedWeapon.pelletCount}弹`
    );
  }
}

function circlesOverlap(
  ax: number,
  ay: number,
  ar: number,
  bx: number,
  by: number,
  br: number
) {
  const dx = ax - bx;
  const dy = ay - by;
  const radius = ar + br;

  return dx * dx + dy * dy <= radius * radius;
}

function textFont() {
  return '"Microsoft YaHei", "PingFang SC", Arial, sans-serif';
}

function hudTextStyle(color: string): Phaser.Types.GameObjects.Text.TextStyle {
  return {
    color,
    fontFamily: textFont(),
    fontSize: "17px",
    fontStyle: "bold"
  };
}

function smallTextStyle(color: string): Phaser.Types.GameObjects.Text.TextStyle {
  return {
    color,
    fontFamily: textFont(),
    fontSize: "14px"
  };
}

function tinyTextStyle(color: string): Phaser.Types.GameObjects.Text.TextStyle {
  return {
    color,
    fontFamily: textFont(),
    fontSize: "11px"
  };
}
