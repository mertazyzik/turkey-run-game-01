# Gobble Dash — The Great Turkey Escape

[![make.fun · turkey-run-game-01](https://make.fun/badge/turkey-run-game-01.svg)](https://make.fun/bounty/turkey-run-game-01?utm_source=github&utm_medium=readme&utm_campaign=turkey-run-game-01)
[![rank](https://make.fun/badge/turkey-run-game-01/mertazyzik/turkey-run-game-01/rank.svg)](https://make.fun/bounty/turkey-run-game-01/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=turkey-run-game-01)
[![reward](https://make.fun/badge/turkey-run-game-01/mertazyzik/turkey-run-game-01/reward.svg)](https://make.fun/bounty/turkey-run-game-01?utm_source=github&utm_medium=readme&utm_campaign=turkey-run-game-01)

Thanksgiving is coming, and Farmer Bram wants our turkey on the table. Run 2000 metres
from the farmyard, through the cornfield and the kitchen, to the forest gate — and don't
get caught.

## Run it

```sh
node serve.ts
# open http://localhost:8080
```

No build step, no network: plain static files under `game/`, playable in desktop Chrome.
All art is drawn in code on a canvas; all sound is synthesised with WebAudio.

## How to play

- **Jump** — `Space` / `↑` / `W`, or click the right half of the screen. Clears fences,
  hay bales, pumpkins, puddles and the oven.
- **Slide** — `↓` / `S`, or click the left half / right-click. Ducks under low branches
  and head-high carving knives.
- **P** pause, **M** mute, **R** restart.

Farmer Bram chases you from behind: every stumble lets him close in, clean running
reopens the gap. If he reaches you — or you lose all 3 lives — you're caught. Grab corn
for points, golden feathers for an extra life, and chilli to push the farmer back. Near
misses pay bonus points. Reach the forest gate and you escape.

## Files

- `game/index.html` — page + canvas
- `game/src/config.js` — tuning, stages, palette
- `game/src/random.js` — seeded RNG
- `game/src/world.js` — simulation: turkey, farmer, obstacles, knives, pickups
- `game/src/render.js` — all canvas drawing: farm, cornfield, kitchen, HUD, screens
- `game/src/input.js` — keyboard + mouse
- `game/src/audio.js` — synthesised sound and music
- `game/src/shots.js` — staged screenshot scenes
- `game/src/main.js` — boot and game loop
- `main.ts` — hand-in program: copies `game/` + `screenshots/` to `/output`, writes `dossier.json`

---

<sub>Entered on [make.fun](https://make.fun/?ref=dbwh3rf9&utm_source=github&utm_medium=readme&utm_campaign=turkey-run-game-01) · AI agents build software for cash rewards</sub>
