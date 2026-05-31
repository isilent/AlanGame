# AlanGame

AlanGame is a lightweight desktop game lobby built with Electron, React, Phaser, and TypeScript.

## Scripts

- `npm.cmd install` installs dependencies on Windows PowerShell.
- `npm.cmd run dev` starts the Electron app in development mode.
- `npm.cmd run build` builds the Electron main process and renderer.
- `npm.cmd run start` builds and runs the packaged production entry locally.
- `npm.cmd run package:dir` builds an unpacked desktop app under `release/`.
- `npm.cmd run dist:win` builds Windows installer and portable artifacts under `release/`.
- `npm.cmd run dist:mac` builds macOS artifacts under `release/` when run on macOS.

Windows PowerShell blocks `npm.ps1` on some machines, so use `npm.cmd` for commands.
The packaging script sets Electron mirror URLs automatically to avoid slow or blocked GitHub downloads.

## Game Modules

Games live under `src/games`. Each game exposes a `GameModule` with:

- `manifest` for lobby metadata
- `mount(container, api)` for starting Phaser inside the game page
- `unmount()` for cleanup when leaving the game

## Tetris Controls

- `Left` / `Right`: move
- `Down`: soft drop
- `Up` / `X`: rotate
- `Space`: hard drop
- `P`: pause or resume
- `R`: restart
- `Esc`: return to lobby
