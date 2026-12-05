// GHOST SIGNAL — browser bootstrap: the game loop, screen switching, clicks,
// and the deterministic self-test (?selftest=1) the headless playtest runs.

import { newGame, step, STEP, buyRefit, jumpTo, statsOf, sitesOfWorld, scanTarget } from './state.js';
import { SITES, jumpCost } from './campaign.js';
import { drawSurface } from './surface.js';
import { drawStarmap, planetAt, jumpButtonRect } from './starmap.js';
import { drawRefit, refitCardAt } from './refit.js';
import { bindInput } from './input.js';
import { applyShot } from './shots.js';
import {
  playBuyClunk, playFindChime, playJumpWhoosh, playScanTick,
  playStormAlarm, setMuted,
} from './audio.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');

let state = newGame();
let lastScanned = 0;
let lastHull = 100;
let lastScanTick = -1;

function restart() {
  // mutate the same object: input handlers and test hooks hold this reference
  const fresh = newGame();
  for (const key of Object.keys(fresh)) state[key] = fresh[key];
  lastScanned = 0;
  lastHull = 100;
  lastScanTick = -1;
}

function onKey(code) {
  if (code === 'Escape') {
    state.screen = state.screen === 'starmap' ? 'surface' : 'starmap';
    return;
  }
  if (code === 'KeyR') {
    state.screen = state.screen === 'refit' ? 'surface' : 'refit';
    return;
  }
  if (code === 'KeyM') {
    state.muted = !state.muted;
    setMuted(state.muted);
    return;
  }
  if (code === 'Enter') {
    if (state.won || state.lost) {
      restart();
      return;
    }
    if (state.screen === 'starmap') {
      const res = jumpTo(state, state.selectedWorld);
      if (res.ok) playJumpWhoosh();
    }
    return;
  }
  if (state.screen === 'starmap' && /^Digit[1-6]$/.test(code)) {
    state.selectedWorld = Number(code.slice(5)) - 1;
  }
}

function onClick(x, y) {
  if (state.screen === 'starmap') {
    const planet = planetAt(x, y);
    if (planet >= 0) {
      state.selectedWorld = planet;
      return;
    }
    const btn = jumpButtonRect();
    if (x >= btn.x && x <= btn.x + btn.w && y >= btn.y && y <= btn.y + btn.h) {
      const res = jumpTo(state, state.selectedWorld);
      if (res.ok) playJumpWhoosh();
    }
    return;
  }
  if (state.screen === 'refit') {
    const refitId = refitCardAt(x, y);
    if (refitId) {
      const res = buyRefit(state, refitId);
      if (res.ok) playBuyClunk();
    }
  }
}

bindInput(state, canvas, onKey, onClick);

function render() {
  ctx.clearRect(0, 0, 1280, 800);
  if (state.screen === 'surface') drawSurface(ctx, state);
  else if (state.screen === 'starmap') drawStarmap(ctx, state);
  else drawRefit(ctx, state);
}

function frame(now) {
  if (!state.frozen && !state.won && !state.lost) {
    const dt = Math.min(0.1, (now - frame.last) / 1000 || 0);
    frame.acc = (frame.acc || 0) + dt;
    let n = 0;
    while (frame.acc >= STEP && n < 8) {
      step(state);
      frame.acc -= STEP;
      n++;
    }
    // sounds for what just happened
    if (state.scanned.size > lastScanned) {
      playFindChime();
      lastScanned = state.scanned.size;
    }
    if (state.hull < lastHull) {
      playStormAlarm();
      lastHull = state.hull;
    }
    if (state.scan && !state.scan.locked) {
      const tick = Math.floor(state.scan.progress * 10);
      if (tick !== lastScanTick) {
        playScanTick();
        lastScanTick = tick;
      }
    }
  }
  frame.last = now;
  render();
  requestAnimationFrame(frame);
}

// --- deterministic staged shots (?shot=cover|starmap|refit|finale) -------------
const params = new URLSearchParams(location.search);
const shot = params.get('shot');
if (shot) {
  applyShot(state, shot);
  render();
  requestAnimationFrame(frame);
} else if (params.get('selftest') === '1') {
  runSelfTest();
  render();
  requestAnimationFrame(frame);
} else {
  requestAnimationFrame(frame);
}

// --- scripted playtest: drives, scans, buys, jumps through the real rules ------

function driveToSite(site, maxSteps) {
  // autopilot through the same key input the player uses
  for (let i = 0; i < maxSteps; i++) {
    const dx = site.x - state.rover.x;
    const dy = 585 - state.rover.y;
    state.keys.clear();
    if (Math.abs(dx) > 30) state.keys.add(dx > 0 ? 'KeyD' : 'KeyA');
    if (Math.abs(dy) > 20) state.keys.add(dy > 0 ? 'KeyS' : 'KeyW');
    step(state);
    const speed = Math.hypot(state.rover.vx, state.rover.vy);
    const inRing = Math.hypot(site.x - state.rover.x, 520 - state.rover.y) < 130;
    if (inRing && speed < 8 && Math.abs(dx) <= 30) break;
  }
  // coast to a stop, then hold still until the scan lands
  state.keys.clear();
  for (let i = 0; i < 600; i++) {
    step(state);
    if (state.scanned.has(site.id)) return true;
    if (state.won || state.lost) return false;
  }
  return state.scanned.has(site.id);
}

function runSelfTest() {
  const out = { asserts: [], ok: true };
  const check = (name, actual, expected, tol = 0.0001) => {
    const pass = Math.abs(actual - expected) <= tol;
    out.asserts.push({ name, actual, expected, pass });
    if (!pass) out.ok = false;
  };

  // start: fresh expedition
  check('start fuel', state.fuel, 120);
  check('start data', state.data, 0);
  check('start ore', state.ore, 0);
  check('start top speed', statsOf(state).topSpeed, 150);

  // scan site 1: Dune of Bells (+12 DATA, +14 ORE)
  const site1 = SITES.find((s) => s.id === 'dune-bells');
  const fuelBefore1 = state.fuel;
  const distBefore1 = state.distanceDriven;
  const scanned1 = driveToSite(site1, 3000);
  check('scan site 1 landed', scanned1 ? 1 : 0, 1);
  check('data after site 1', state.data, 12);
  check('ore after site 1', state.ore, 14);
  check('fuel drained by distance (site 1)',
    fuelBefore1 - state.fuel, (state.distanceDriven - distBefore1) * 0.02, 0.001);

  // scan site 2: The Glass Flats (+13 DATA, +12 ORE)
  const site2 = SITES.find((s) => s.id === 'glass-flats');
  const scanned2 = driveToSite(site2, 3000);
  check('scan site 2 landed', scanned2 ? 1 : 0, 1);
  check('data after site 2', state.data, 25);
  check('ore after site 2', state.ore, 26);
  check('feat first-light', state.feats.has('first-light') ? 1 : 0, 1);

  // jump Vesskar -> Thale: exactly 14 FUEL
  const fuelBeforeJump = state.fuel;
  const jumped = jumpTo(state, 1);
  check('jump ok', jumped.ok ? 1 : 0, 1);
  check('jump cost', jumped.cost, 14);
  check('fuel after jump', state.fuel, fuelBeforeJump - 14);
  check('world after jump', state.worldIndex, 1);
  check('feat first-jump', state.feats.has('first-jump') ? 1 : 0, 1);

  // scan site 3: Sunken Choir (+14 DATA, +13 ORE) and site 4: Tide Vault (+15, +15)
  const site3 = SITES.find((s) => s.id === 'sunken-choir');
  const site4 = SITES.find((s) => s.id === 'tide-vault');
  check('scan site 3 landed', driveToSite(site3, 3000) ? 1 : 0, 1);
  check('scan site 4 landed', driveToSite(site4, 3000) ? 1 : 0, 1);
  check('data after 4 sites', state.data, 54);
  check('ore after 4 sites', state.ore, 54);

  // buy a tier-1 refit: Ion Skids, exactly 40 ORE; top speed 150 -> 188
  const speedBefore = statsOf(state).topSpeed;
  const bought = buyRefit(state, 'ion-skids');
  check('buy refit ok', bought.ok ? 1 : 0, 1);
  check('refit cost', bought.cost, 40);
  check('ore after refit', state.ore, 14);
  check('top speed before', speedBefore, 150);
  check('top speed after', statsOf(state).topSpeed, 188);
  check('feat first-refit', state.feats.has('first-refit') ? 1 : 0, 1);

  // jump Thale -> Ossuary Prime: exactly 18 FUEL
  const fuelBeforeJump2 = state.fuel;
  const jumped2 = jumpTo(state, 2);
  check('jump 2 ok', jumped2.ok ? 1 : 0, 1);
  check('jump 2 cost', jumped2.cost, 18);
  check('fuel after jump 2', state.fuel, fuelBeforeJump2 - 18);
  check('world after jump 2', state.worldIndex, 2);

  // race + storm clocks advanced with time, and nothing broke
  check('vane advanced', state.vane > 0 ? 1 : 0, 1);
  check('storm advanced', state.storm > 0 ? 1 : 0, 1);
  check('not won', state.won ? 1 : 0, 0);
  check('not lost', state.lost ? 1 : 0, 0);
  check('jump cost chart matches', jumpCost(0, 2), 32);

  out.final = {
    fuel: +state.fuel.toFixed(3),
    data: state.data,
    ore: state.ore,
    hull: Math.round(state.hull),
    vane: +state.vane.toFixed(2),
    storm: +state.storm.toFixed(2),
    world: state.worldIndex,
    scanned: state.scanned.size,
    feats: state.feats.size,
    distanceDriven: +state.distanceDriven.toFixed(1),
    time: +state.time.toFixed(1),
  };
  window.__selftest = out;
  document.title = `SELFTEST ${out.ok ? 'PASS' : 'FAIL'}`;
  const pre = document.createElement('pre');
  pre.id = 'selftest';
  pre.textContent = JSON.stringify(out);
  document.body.appendChild(pre);
}

// test hooks for the headless playtest (drive / click through the real handlers)
window.__ghost = {
  state,
  step: (n = 1) => { for (let i = 0; i < n; i++) step(state); },
  pressKey: (code, steps = 1) => {
    state.keys.add(code);
    for (let i = 0; i < steps; i++) step(state);
    state.keys.delete(code);
  },
  click: onClick,
  key: onKey,
  buyRefit: (id) => buyRefit(state, id),
  jumpTo: (i) => jumpTo(state, i),
  sitesOfWorld,
  scanTarget: () => scanTarget(state),
};
