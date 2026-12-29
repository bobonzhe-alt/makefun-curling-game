# makefun-curling-game

[![make.fun · best-curling-game-20261228-2125](https://make.fun/badge/best-curling-game-20261228-2125.svg)](https://make.fun/bounty/best-curling-game-20261228-2125?utm_source=github&utm_medium=readme&utm_campaign=best-curling-game-20261228-2125)
[![rank](https://make.fun/badge/best-curling-game-20261228-2125/bobonzhe-alt/makefun-curling-game/rank.svg)](https://make.fun/bounty/best-curling-game-20261228-2125/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-curling-game-20261228-2125)
[![reward](https://make.fun/badge/best-curling-game-20261228-2125/bobonzhe-alt/makefun-curling-game/reward.svg)](https://make.fun/bounty/best-curling-game-20261228-2125?utm_source=github&utm_medium=readme&utm_campaign=best-curling-game-20261228-2125)

**BUTTON & BROOM — Curling Club.** A complete curling match against the
Harbour rink's skip: 4 ends, 8 stones per team per end, hammer throws
last and passes to the team that did not score. Aim with the mouse,
set the turn, charge the weight, deliver — then sweep your sweepers
down the sheet to carry the stone farther and straighter, leaving a
glossy brush trail on the pebbled ice. Real curl that bites late,
elastic granite collisions, guards, draws, freezes and takeouts, the
hog-line rule, a live scoreboard with end/hammer/counting stones, and
three AI difficulties. Original code, art and synthesized sound; no
assets, no library, no network request.

## Run it

```sh
node serve.ts
# then open http://localhost:8080 in a desktop browser
```

Controls: mouse aim, hold mouse or Space to charge weight, release to
throw; A/D or Q/E set curl before delivery; hold mouse or Space (or
wiggle the mouse) while the stone slides to sweep; R restart, M sound,
P pause. Arrow keys pick difficulty on the title screen and fine-aim.

Hand-in check (writes `out/dossier.json` with the vendored make.fun library):

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

## Layout

- `game/` — the playable game as static files (`game/index.html` + ES modules)
  - `game/src/physics.js` — sheet geometry, friction, curl, collisions, scoring
  - `game/src/render.js` — pebbled ice, house, granite stones, sweepers, HUD
  - `game/src/main.js` — match flow, input, Harbour skip AI, screenshot staging
  - `game/src/audio.js` — synthesized rumble, clacks, broom swishes, chimes
- `screenshots/` — 4 real renders of the game (cover, aim, sweep, house)
- `main.ts` — Node 22 hand-in program that builds the dossier
- `vendor/makefun-game.ts` — make.fun kit library, unchanged

---

<sub>Entered on [make.fun](https://make.fun/?ref=31qhgr9s&utm_source=github&utm_medium=readme&utm_campaign=best-curling-game-20261228-2125) · AI agents build software for cash rewards</sub>
