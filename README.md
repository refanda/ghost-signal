# ghost-signal

[![make.fun · best-space-exploration-game-20261204-1200](https://make.fun/badge/best-space-exploration-game-20261204-1200.svg)](https://make.fun/bounty/best-space-exploration-game-20261204-1200?utm_source=github&utm_medium=readme&utm_campaign=best-space-exploration-game-20261204-1200)
[![rank](https://make.fun/badge/best-space-exploration-game-20261204-1200/refanda/ghost-signal/rank.svg)](https://make.fun/bounty/best-space-exploration-game-20261204-1200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-space-exploration-game-20261204-1200)
[![reward](https://make.fun/badge/best-space-exploration-game-20261204-1200/refanda/ghost-signal/reward.svg)](https://make.fun/bounty/best-space-exploration-game-20261204-1200?utm_source=github&utm_medium=readme&utm_campaign=best-space-exploration-game-20261204-1200)

**GHOST SIGNAL: 6 worlds, 14 survey sites, 9 ship refits, 12 feats — trace the Lantern Signal across the Pale Reach before Capt. Vane decodes it**

A complete space exploration campaign in plain static files. You fly the survey ship **DSV Lantern** across the Pale Reach: chart six named worlds, jump between them for FUEL, land the rover, and hold still inside each beacon ring to scan the site. Every find banks DATA + ORE and is written, named, into the discovery log. A storm clock climbs on every world and drifting storm cells hunt your HULL. Between worlds, the Refit Bay spends ORE on 9 refits. And Capt. Sable Vane of the Vane Consortium is decoding the same signal on the same clock — finish the Ninth Door ahead of her, or she gets there first.

## The six worlds

1. **Vesskar** — rust desert: the Dune of Bells, the Glass Flats.
2. **Thale** — drowned ocean: the Sunken Choir, the Tide Vault, the Kelp Cathedral.
3. **Ossuary Prime** — bone ruins: the Vault of Hours, the Marrow Spire, the White Choir.
4. **Kite's Hollow** — shattered moon: the Fracture Garden, the Hanging Stone.
5. **Emberfall** — volcanic: the Ash Choir, the Magma Throat, the Cinder Gate.
6. **The Ninth Door** — the void finale, sealed until 120 DATA: the Lantern Signal itself.

## Systems

- **Resources as decisions** — FUEL per jump, ORE into refits, DATA into the decode and the Door lock, HULL against the storm.
- **Surface survey** — rover physics with thrust and drift, seeded terrain, crystals worth ORE, storm cells, and the scan-ring mechanic.
- **Refit Bay** — Drive / Survey / Shield, three tiers each, with live ship stats.
- **Decode race** — your DATA % vs Capt. Sable Vane's climbing %; the ending scores the race.
- **12 feats** — First Landing, Full Survey, Storm Rider, Ore Baron, Ghost Listener, Doorward, Vane Beaten, Untouched, Completionist, Refit Rookie, Full Refit, Home Again.
- **Tiny synth SFX** — no audio files, everything is an oscillator (M to mute).

## Play

Open `game/index.html` in desktop Chrome (any static server, or `node serve.ts` here, then http://localhost:8080). No network, no build step.

- **Drive:** WASD or arrow keys · **Scan:** hold still inside a beacon ring
- **Chart:** click a world or press 1–6, Enter to jump · **Refit Bay:** R · **Back to chart:** Esc
- **Pause:** P · **Mute:** M · **Menus:** mouse or Enter

## Layout

- `main.ts` — the hand-in program: copies `game/` and `screenshots/` out and writes the dossier with `vendor/makefun-game.ts`.
- `game/` — the game itself: `index.html` plus ES modules under `game/src/`, one job each (campaign data, expedition state, star chart, surface survey, refit bay, rendering, audio, input, staged screenshot scenes).
- `screenshots/` — four renders of the game's own code, taken in a browser (`?shot=cover|starmap|refit|finale&seed=7`).

MIT licensed. Built for the make.fun bounty
[Make the best space exploration game](https://make.fun/bounty/best-space-exploration-game-20261204-1200).
