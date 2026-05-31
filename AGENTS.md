# AGENTS.md

This file defines how coding agents should work in the AlanGame repository.

## Product Goal

AlanGame is an offline desktop mini-game lobby for learning and experimenting with game development. The first built-in game is Tetris. The app is not a store, not a launcher for downloaded games, and not an account-based platform.

The first priority is a simple, understandable architecture that works well with AI coding and helps new developers learn by reading and changing small game modules.

## Behavior Rules

- Keep changes small, readable, and aligned with the existing structure.
- Do not add account systems, networking, payments, remote game downloads, or developer tooling unless the user explicitly asks.
- Prefer TypeScript types and explicit module boundaries over clever dynamic behavior.
- Keep the lobby independent from individual game internals. The lobby should know a game's manifest and lifecycle methods, not its scene logic.
- Preserve offline use. New games and assets should be bundled with the desktop app.
- Use `npm.cmd` on Windows PowerShell because `npm.ps1` may be blocked by execution policy.
- Do not commit generated folders such as `node_modules`, `dist-electron`, `dist-renderer`, or `release`.
- Before finishing code changes, run at least:

```powershell
npm.cmd run typecheck
npm.cmd run build
```

For packaging changes, also run:

```powershell
npm.cmd run dist:win
```

## Tech Stack

- Runtime: Electron
- Renderer: Vite + React
- Game engine: Phaser 3
- Language: TypeScript
- Local storage: `electron-store`
- Packaging: `electron-builder`
- Target desktop platforms: Windows and macOS

## Useful Commands

```powershell
npm.cmd install
npm.cmd run dev
npm.cmd run typecheck
npm.cmd run build
npm.cmd run package:dir
npm.cmd run dist:win
npm.cmd run dist:mac
```

Notes:

- `npm.cmd run dev` starts the Vite renderer and Electron app for development.
- `npm.cmd run package:dir` creates an unpacked app in `release/win-unpacked`.
- `npm.cmd run dist:win` creates Windows installer and portable artifacts in `release`.
- `npm.cmd run dist:mac` must be run on macOS to produce macOS artifacts.
- Packaging scripts set Electron mirror URLs automatically to avoid slow or blocked GitHub binary downloads.

## Repository Layout

```text
src/
  electron/
    main.ts              # Electron main process, window creation, IPC, local storage
    preload.cts          # Safe renderer-facing bridge exposed as window.alanGame

  shared/
    game.ts              # Shared GameManifest, GameApi, GameModule types

  renderer/
    app/
      App.tsx            # Hash-based route selection between lobby and game page
    pages/
      LobbyPage.tsx      # Game list UI
      GamePage.tsx       # Phaser mount container and GameApi adapter
    gameRegistry.ts      # Registers built-in games shown in the lobby
    main.tsx             # React entry
    styles.css           # App styling

  games/
    tetris/
      manifest.ts        # Lobby metadata for Tetris
      TetrisGame.ts      # GameModule implementation and Phaser bootstrapping
      logic/
        scoring.ts       # Score and level helpers
        tetrominoes.ts   # Seven tetromino definitions and colors
        TetrisEngine.ts  # Pure TypeScript board, movement, collision, and line-clear logic
      scenes/
        TetrisScene.ts   # Phaser scene for rendering, input, pause, audio, and local stats
```

## Game Module Contract

Every built-in game must expose a `GameModule`:

```ts
export interface GameModule {
  manifest: GameManifest;
  mount(container: HTMLElement, api: GameApi): void;
  unmount(): void;
}
```

The lobby uses:

- `manifest` to show title, description, version, and cover label.
- `mount(container, api)` to start Phaser inside the game page.
- `unmount()` to destroy Phaser and clean up when leaving the game.

The game can use `GameApi` to read and write local stats:

```ts
api.getStats();
api.saveStats({ highScore: 1000 });
api.exit();
```

## Current Lobby Flow

1. `src/renderer/app/App.tsx` reads the hash route.
2. `/` renders `LobbyPage`.
3. `#/game/tetris` renders `GamePage`.
4. `GamePage` creates a `GameApi` adapter for the selected game.
5. The selected game module mounts Phaser into the page container.
6. Leaving the page calls `game.unmount()`.

## Local Data

Local data is stored through Electron IPC and `electron-store`.

Current data shape:

```ts
{
  settings: {
    masterVolume: number;
    soundEnabled: boolean;
  },
  games: {
    [gameId: string]: {
      highScore: number;
      lastPlayedAt?: string;
    }
  }
}
```

Renderer code should access this through `window.alanGame`, not by importing Electron APIs directly.

## Adding A New Game

Use this process when adding another built-in game.

1. Create a new folder under `src/games`.

```text
src/games/my-game/
  manifest.ts
  MyGame.ts
  scenes/
    GameScene.ts
  assets/
```

2. Add a manifest.

```ts
import type { GameManifest } from "@shared/game";

export const myGameManifest: GameManifest = {
  id: "my-game",
  title: "My Game",
  description: "A short lobby description.",
  version: "0.1.0",
  coverLabel: "M"
};
```

Rules for `id`:

- Use lowercase kebab-case.
- Keep it stable after release.
- Use it as the local storage key.

3. Implement the game module.

```ts
import type { GameApi, GameModule } from "@shared/game";
import Phaser from "phaser";
import { myGameManifest } from "./manifest";
import { GameScene } from "./scenes/GameScene";

let phaserGame: Phaser.Game | null = null;

export const myGame: GameModule = {
  manifest: myGameManifest,

  mount(container: HTMLElement, api: GameApi) {
    phaserGame = new Phaser.Game({
      type: Phaser.AUTO,
      parent: container,
      width: 960,
      height: 640,
      backgroundColor: "#101828",
      scene: [GameScene],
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
```

4. Register the game in `src/renderer/gameRegistry.ts`.

```ts
import { myGame } from "@games/my-game/MyGame";

export const gameModules: GameModule[] = [tetrisGame, myGame];
```

5. Use `GameApi` inside scenes when needed.

```ts
const api = this.registry.get("alanGameApi") as GameApi | undefined;
await api?.saveStats({ highScore: nextHighScore });
api?.exit();
```

6. Run verification.

```powershell
npm.cmd run typecheck
npm.cmd run build
npm.cmd run dev
```

7. Package when the new game should be distributed.

```powershell
npm.cmd run dist:win
```

## UI Direction

The lobby should feel like a quiet learning tool:

- Clean and minimal.
- Game cards are useful and direct.
- Avoid heavy arcade styling unless requested.
- Keep the first screen as the actual game library, not a marketing page.
- Avoid visible tutorial text about how the app is built unless the user asks.

## Packaging Notes

The app product name is `AlanGame`, without spaces. Windows artifacts should keep this name:

```text
release/
  AlanGame-0.1.0-win-x64-setup.exe
  AlanGame-0.1.0-win-x64-portable.exe
  win-unpacked/
    AlanGame.exe
```

The Windows build config disables `signAndEditExecutable` so local packaging can run without Windows symlink privileges needed by the code-signing helper package.

## Git Notes

The repository currently uses `main` and tracks:

```text
origin git@github.com:isilent/AlanGame.git
```

Use SSH for GitHub from this machine. HTTPS to GitHub may time out.
