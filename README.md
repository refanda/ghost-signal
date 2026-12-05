# GHOST SIGNAL

[![make.fun · best-space-exploration-game-20261204-1200](https://make.fun/badge/best-space-exploration-game-20261204-1200.svg)](https://make.fun/bounty/best-space-exploration-game-20261204-1200?utm_source=github&utm_medium=readme&utm_campaign=best-space-exploration-game-20261204-1200)
[![rank](https://make.fun/badge/best-space-exploration-game-20261204-1200/refanda/ghost-signal/rank.svg)](https://make.fun/bounty/best-space-exploration-game-20261204-1200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-space-exploration-game-20261204-1200)
[![reward](https://make.fun/badge/best-space-exploration-game-20261204-1200/refanda/ghost-signal/reward.svg)](https://make.fun/bounty/best-space-exploration-game-20261204-1200?utm_source=github&utm_medium=readme&utm_campaign=best-space-exploration-game-20261204-1200)

Pilot the survey rover of the ship DSV LANTERN across the Pale Reach — six
worlds, fourteen survey sites, nine refits — and outrace the rival Capt. Sable
Vane to decode the Lantern Signal before the Void Storm closes in. Built for the
[best space exploration game bounty](https://make.fun/c/best-space-exploration-game-20261204-1200)
on make.fun.

## How to play

- **WASD / arrows** — drive the rover (it drifts; fuel drains per metre driven)
- **Hold still inside a beacon ring** — the scan fills, then the find lands
- **ESC** — star chart (every jump burns FUEL; longer routes cost more)
- **R** — refit bay (9 refits in 3 lines × 3 tiers, bought with ORE)
- **M** — mute the WebAudio bleeps

Win by gathering **120 DATA** and scanning the Ninth Door. Lose if your HULL
reaches 0 in a storm cell, or if Vane decodes the Signal first.

## The campaign

- **6 worlds**: Vesskar (rust desert), Thale (drowned ocean), Ossuary Prime
  (bone ruins), Kite's Hollow (shattered moon), Emberfall (volcanic),
  the Ninth Door (void finale) — each with its own sky and ground palette.
- **14 survey sites** with named finds (188 DATA and 192 ORE across them).
- **9 refits**: Drive / Survey / Shield, three tiers each, tier-gated.
- **12 feats**, a live decode race against Capt. Vane, and a rising storm clock.

## Run it

```sh
node serve.ts   # then open http://localhost:8080
```

Static files only — no build step, no network requests. Screenshots are
deterministic staged scenes: `?shot=cover|starmap|refit|finale`.

## License

MIT — see `LICENSE`.
