# Miner's Quest (Web Prototype)

A lightweight HTML5 Canvas prototype of your 2D mining game. **Images are NOT included** on purpose. 
The code draws simple placeholder rectangles if images are missing. You can drop your own pixel art into `/assets` without changing code.

## Features Implemented
- Central shaft with auto-extending **ladder** (press SPACE to mine block under it).
- **Depth-based generation** with ore rarities; guaranteed **Super Pickaxe chest** at layer 100.
- Big blocky tiles (32px) in a narrow 9-tile-wide world.
- Item **drop chances** and **shop prices** as specified.
- **Pickaxe tiers** with cooldowns, durability, repairs (coins + materials), upgrades.
- Two **NPCs** on the surface: Shop (sell), Smith (upgrade/repair).
- **Main menu** (Start, Load, Quit), **Pause** (Save/Load/Resume).
- **Save/Load** to `localStorage`.

## Controls
- **Arrow keys**: move (Left/Right). On ladder: **Up/Down** to climb.
- **SPACE**: mine the target tile (below if on ladder, otherwise side).
- **E**: at Shop (surface left) — sell all.
- **U**: at Smith (surface right) — upgrade pickaxe.
- **R**: at Smith — repair pickaxe.
- **ESC/P**: pause/resume (save/load available in pause).

## Art Assets
Place these optional PNGs into `/assets/` (any sizes; code scales via tiles):
- `miner.png`
- `tileset.png`
- `ladder.png`
- `npc_shop.png`
- `npc_smith.png`
- `menu_bg.png`
- `chest.png`

If a file is missing, the game uses simple colored rectangles so you can play immediately.

## Run
Open `index.html` in a modern browser. (For strict browsers, serve with a local web server.)

