import type { GameApi, GameModule } from "@shared/game";
import Phaser from "phaser";
import { tetrisManifest } from "./manifest";
import { TetrisScene } from "./scenes/TetrisScene";

let phaserGame: Phaser.Game | null = null;

export const tetrisGame: GameModule = {
  manifest: tetrisManifest,

  mount(container: HTMLElement, api: GameApi) {
    phaserGame = new Phaser.Game({
      type: Phaser.AUTO,
      parent: container,
      width: 960,
      height: 640,
      backgroundColor: "#101828",
      scene: [TetrisScene],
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
