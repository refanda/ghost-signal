# GHOST SIGNAL

**GHOST SIGNAL: 6 worlds, 14 sites, 9 refits — outrace Capt. Vane to decode the Lantern Signal**

[![make.fun competition](https://make.fun/badge/best-space-exploration-game-20261204-1200.svg)](https://make.fun)
[![GHOST SIGNAL rank](https://make.fun/badge/best-space-exploration-game-20261204-1200/refanda/ghost-signal/rank.svg)](https://make.fun)
[![GHOST SIGNAL reward](https://make.fun/badge/best-space-exploration-game-20261204-1200/refanda/ghost-signal/reward.svg)](https://make.fun)

An entry to the make.fun competition
[best-space-exploration-game-20261204-1200](https://make.fun/competitions/best-space-exploration-game-20261204-1200).

## The game

You pilot a survey rover across the Pale Reach, charting six worlds —
Vesskar, Thale, Ossuary Prime, Kite's Hollow, Emberfall and the Ninth
Door — and recovering DATA from fourteen named sites to decode the
Lantern Signal at the Ninth Door. Rival captain Sable Vane is decoding
it too, and a storm front is closing in.

- **Resources:** FUEL, ORE, DATA, HULL. The Door opens at 120 DATA;
  204 DATA is placed in the world, so routing is a real choice.
- **Surface play:** drive with WASD / arrow keys (or hold the mouse to
  steer), hold SPACE near a site to scan it under a sweeping beam.
  Storm cells and the storm wall drain HULL.
- **Star map:** jump between worlds — the cheap storm route costs HULL
  on arrival, the safe route costs full FUEL. Every jump advances
  Vane's decode.
- **Refits:** nine upgrades in three tracks (Drive, Survey, Shield),
  bought with ORE from the on-surface refit overlay (R key).
- **Feats:** twelve expedition feats, from First Light to Door Knocker.

Win by completing the decode at the Ninth Door ahead of Vane. Lose if
your HULL fails, your FUEL strands you, or Vane reaches 100% first.

## Running it

The game is plain static files under `game/` — open `game/index.html`
in a desktop browser, or serve the folder with `node serve.ts` and
visit http://localhost:8080. No network is needed to play.

Deterministic screenshot staging lives in `game/src/shots.js`
(`index.html?shot=cover|starmap|pressure|finale`); the four staged
frames are in `screenshots/`.
