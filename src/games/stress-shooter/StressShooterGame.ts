import type { GameApi, GameModule } from "@shared/game";
import Phaser from "phaser";
import { stressShooterManifest } from "./manifest";
import { StressShooterScene } from "./scenes/StressShooterScene";

let phaserGame: Phaser.Game | null = null;

export const stressShooterGame: GameModule = {
  manifest: stressShooterManifest,

  mount(container: HTMLElement, api: GameApi) {
    phaserGame = new Phaser.Game({
      type: Phaser.AUTO,
      parent: container,
      width: 960,
      height: 640,
      backgroundColor: "#0f172a",
      disableContextMenu: true,
      scene: [StressShooterScene],
      scale: {
        mode: Phaser.Scale.FIT,
        autoCenter: Phaser.Scale.CENTER_BOTH
      },
      callbacks: {
        postBoot(game) {
          game.registry.set("alanGameApi", api);
        }
      }
    });
  },

  unmount() {
    phaserGame?.destroy(true);
    phaserGame = null;
  }
};
