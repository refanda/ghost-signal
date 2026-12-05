// GHOST SIGNAL — game state and rules: driving, scanning, refits, jumps, the
// decode race against Capt. Sable Vane, the Void Storm, and the feats.

import {
  BASE_SCAN_RING, BASE_SCAN_SECONDS, BASE_SPEED, DOOR_DATA_REQUIRED,
  FEATS, FUEL_PER_PX, JUMP_LEGS, REFITS, SITES, SITE_DATA_BUDGET,
  START_FUEL, STORM_HIT_DAMAGE, STORM_RATE, VANE_RATE, WORLDS,
  jumpCost, mulberry32,
} from './campaign.js';

export const STEP = 1 / 60;
export const GROUND_Y = 585; // rover wheel line on the surface view
export const BEACON_Y = 520; // beacon ring centre: rings the landmark, clear of the bottom UI
export const BEACON_R = 100;
export const SURFACE_TOP = 56;
export const SURFACE_BOTTOM = 640;

export function newGame() {
  const rng = mulberry32(20261204);
  const state = {
    screen: 'surface',
    worldIndex: 0,
    rover: { x: 140, y: GROUND_Y, vx: 0, vy: 0, facing: 1 },
    fuel: START_FUEL,
    ore: 0,
    data: 0,
    hull: 100,
    storm: 0,
    vane: 0,
    time: 0,
    distanceDriven: 0,
    scanned: new Set(),
    refits: new Set(),
    feats: new Set(),
    log: [],
    banner: null,
    scan: null, // { siteId, progress }
    selectedWorld: 0,
    muted: false,
    won: false,
    lost: false,
    endReason: '',
    stormCooldown: 0,
    stormCells: [],
    keys: new Set(),
    frozen: false, // staged shots freeze time
    shotTime: 0,
    rng,
  };
  seedStormCells(state);
  return state;
}

export function seedStormCells(state) {
  const rng = mulberry32(777 + state.worldIndex * 131);
  state.stormCells = [];
  for (let i = 0; i < 3; i++) {
    state.stormCells.push({
      x: 200 + rng() * 800,
      y: 180 + rng() * 220,
      r: 52 + rng() * 22,
      angle: rng() * Math.PI * 2,
      drift: 6 + rng() * 10,
    });
  }
}

export function worldOf(state) {
  return WORLDS[state.worldIndex];
}

export function sitesOfWorld(worldIndex) {
  return SITES.filter((s) => s.world === worldIndex);
}

export function siteById(id) {
  return SITES.find((s) => s.id === id);
}

export function refitById(id) {
  return REFITS.find((r) => r.id === id);
}

// --- derived stats from fitted refits --------------------------------------

export function statsOf(state) {
  const has = (id) => state.refits.has(id);
  const speedMul = 1
    + (has('ion-skids') ? 0.25 : 0)
    + (has('plasma-keel') ? 0.25 : 0)
    + (has('starfall-drive') ? 0.35 : 0);
  const handling = 1
    + (has('plasma-keel') ? 0.2 : 0)
    + (has('starfall-drive') ? 0.2 : 0);
  const scanSpeedMul = 1
    + (has('wideband-ear') ? 0.3 : 0)
    + (has('deep-scan') ? 0.3 : 0)
    + (has('ghost-tuner') ? 0.4 : 0);
  const scanRingMul = 1
    + (has('deep-scan') ? 0.25 : 0)
    + (has('ghost-tuner') ? 0.25 : 0);
  const stormDamageMul = Math.max(0.05, 1
    - (has('ablative-veil') ? 0.25 : 0)
    - (has('storm-lattice') ? 0.25 : 0)
    - (has('aegis-hull') ? 0.35 : 0));
  const stormClockMul = 1
    - (has('storm-lattice') ? 0.2 : 0)
    - (has('aegis-hull') ? 0.2 : 0);
  return {
    topSpeed: Math.round(BASE_SPEED * speedMul),
    handling: Math.round(handling * 100),
    scanSeconds: +(BASE_SCAN_SECONDS / scanSpeedMul).toFixed(2),
    scanRing: Math.round(BASE_SCAN_RING * scanRingMul),
    stormDamage: +(STORM_HIT_DAMAGE * stormDamageMul).toFixed(1),
    stormClock: Math.round(stormClockMul * 100),
    speedMul, handlingMul: handling, scanSpeedMul, scanRingMul,
    stormDamageMul, stormClockMul,
  };
}

export function decodePercent(state) {
  return Math.min(100, (state.data / DOOR_DATA_REQUIRED) * 100);
}

// --- feats -------------------------------------------------------------------

export function awardFeat(state, id) {
  if (state.feats.has(id)) return false;
  state.feats.add(id);
  const feat = FEATS.find((f) => f.id === id);
  if (feat) state.banner = { title: `FEAT — ${feat.name}`, sub: feat.hint, until: state.time + 3 };
  return true;
}

export function checkFeats(state) {
  const scanned = [...state.scanned];
  const surveyScanned = scanned.filter((id) => !siteById(id).door).length;
  if (surveyScanned >= 13) awardFeat(state, 'master-surveyor');
  if (state.data >= 100) awardFeat(state, 'century');
  if (state.data >= 150) awardFeat(state, 'one-fifty');
  if (state.data >= 60 && state.vane < 50) awardFeat(state, 'beat-vane-50');
  if (state.data >= DOOR_DATA_REQUIRED && state.vane < 100) awardFeat(state, 'beat-vane-100');
  if (state.storm >= 80) awardFeat(state, 'storm-survivor');
  for (const world of WORLDS) {
    const sites = sitesOfWorld(WORLDS.indexOf(world));
    if (sites.length > 0 && sites.every((s) => state.scanned.has(s.id))) {
      awardFeat(state, 'world-complete');
    }
  }
  for (const line of ['DRIVE', 'SURVEY', 'SHIELD']) {
    const lineRefits = REFITS.filter((r) => r.line === line);
    if (lineRefits.every((r) => state.refits.has(r.id))) awardFeat(state, 'full-line');
  }
}

// --- scanning ----------------------------------------------------------------

export function scanTarget(state) {
  const stats = statsOf(state);
  const ring = stats.scanRing;
  let best = null;
  let bestDist = Infinity;
  for (const site of sitesOfWorld(state.worldIndex)) {
    if (state.scanned.has(site.id)) continue;
    const dx = site.x - state.rover.x;
    const dy = BEACON_Y - state.rover.y;
    const d = Math.hypot(dx, dy);
    if (d < ring && d < bestDist) {
      best = site;
      bestDist = d;
    }
  }
  return best;
}

export function completeScan(state, site) {
  state.scanned.add(site.id);
  state.data += site.data;
  state.ore += site.ore;
  state.log.unshift({ find: site.find, data: site.data, ore: site.ore, world: worldOf(state).name });
  state.log = state.log.slice(0, 6);
  state.banner = {
    title: site.door ? 'DECODE COMPLETE — THE DOOR IS OPEN' : `DISCOVERY — ${site.find}`,
    sub: site.door
      ? 'The Lantern Signal answers. Expedition complete.'
      : `+${site.data} DATA · +${site.ore} ORE — ${site.name}`,
    until: state.time + 4,
  };
  awardFeat(state, 'first-light');
  if (site.door) {
    awardFeat(state, 'scan-door');
    state.won = true;
    state.endReason = 'The Ninth Door is open. The Lantern Signal is decoded.';
  }
  checkFeats(state);
}

// --- refits ------------------------------------------------------------------

export function refitState(state, refit) {
  if (state.refits.has(refit.id)) return 'FITTED';
  if (refit.tier > 1) {
    const prev = REFITS.find((r) => r.line === refit.line && r.tier === refit.tier - 1);
    if (!state.refits.has(prev.id)) return 'LOCKED';
  }
  return state.ore >= refit.cost ? 'BUY' : 'POOR';
}

export function buyRefit(state, refitId) {
  const refit = refitById(refitId);
  if (!refit) return { ok: false, reason: 'no such refit' };
  if (refitState(state, refit) !== 'BUY') return { ok: false, reason: `refit is ${refitState(state, refit)}` };
  state.ore -= refit.cost;
  state.refits.add(refit.id);
  awardFeat(state, 'first-refit');
  checkFeats(state);
  return { ok: true, cost: refit.cost };
}

// --- jumping -------------------------------------------------------------------

export function jumpTo(state, worldIndex) {
  if (worldIndex === state.worldIndex) return { ok: false, reason: 'already there' };
  const cost = jumpCost(state.worldIndex, worldIndex);
  if (state.fuel < cost) return { ok: false, reason: 'not enough FUEL' };
  state.fuel -= cost;
  state.worldIndex = worldIndex;
  state.selectedWorld = worldIndex;
  state.rover.x = 140;
  state.rover.y = GROUND_Y;
  state.rover.vx = 0;
  state.rover.vy = 0;
  state.scan = null;
  seedStormCells(state);
  awardFeat(state, 'first-jump');
  state.banner = {
    title: `ARRIVED — ${worldOf(state).name}`,
    sub: `${worldOf(state).kind} · ${sitesOfWorld(worldIndex).length} sites to survey`,
    until: state.time + 3,
  };
  return { ok: true, cost };
}

// --- simulation step -----------------------------------------------------------

export function step(state) {
  if (state.won || state.lost || state.frozen) return;
  const dt = STEP;
  state.time += dt;
  const stats = statsOf(state);

  // The decode race: Vane advances steadily; the storm clock rises too.
  state.vane = Math.min(100, state.vane + VANE_RATE * dt);
  state.storm = Math.min(100, state.storm + STORM_RATE * stats.stormClockMul * dt);
  if (state.vane >= 100) {
    state.lost = true;
    state.endReason = 'Capt. Sable Vane decoded the Lantern Signal first.';
    return;
  }
  if (state.storm >= 80) awardFeat(state, 'storm-survivor');

  // Driving: WASD / arrows, with drift. Fuel drains per pixel travelled.
  const k = state.keys;
  const accel = 900 * stats.handlingMul;
  let ax = 0;
  let ay = 0;
  if (k.has('KeyA') || k.has('ArrowLeft')) ax -= accel;
  if (k.has('KeyD') || k.has('ArrowRight')) ax += accel;
  if (k.has('KeyW') || k.has('ArrowUp')) ay -= accel * 0.7;
  if (k.has('KeyS') || k.has('ArrowDown')) ay += accel * 0.7;
  const topSpeed = BASE_SPEED * stats.speedMul;
  state.rover.vx += ax * dt;
  state.rover.vy += ay * dt;
  // drag: the rover drifts, it does not stop dead
  state.rover.vx *= Math.pow(0.12, dt);
  state.rover.vy *= Math.pow(0.12, dt);
  const speed = Math.hypot(state.rover.vx, state.rover.vy);
  if (speed > topSpeed) {
    state.rover.vx = (state.rover.vx / speed) * topSpeed;
    state.rover.vy = (state.rover.vy / speed) * topSpeed;
  }
  const nx = state.rover.x + state.rover.vx * dt;
  const ny = state.rover.y + state.rover.vy * dt;
  const moved = Math.hypot(nx - state.rover.x, ny - state.rover.y);
  if (moved > 0) {
    state.distanceDriven += moved;
    state.fuel = Math.max(0, state.fuel - moved * FUEL_PER_PX);
    if (Math.abs(state.rover.vx) > 4) state.rover.facing = state.rover.vx > 0 ? 1 : -1;
  }
  state.rover.x = Math.max(60, Math.min(950, nx));
  state.rover.y = Math.max(520, Math.min(622, ny));
  if (state.fuel <= 0 && moved > 0) {
    state.rover.vx = 0;
    state.rover.vy = 0;
  }

  // Storm cells drift toward the rover and hurt on contact.
  state.stormCooldown = Math.max(0, state.stormCooldown - dt);
  const stormSpeed = 1 + state.storm / 50;
  for (const cell of state.stormCells) {
    cell.angle += dt * 0.6;
    const dx = state.rover.x - cell.x;
    const dy = state.rover.y - cell.y;
    const d = Math.hypot(dx, dy) || 1;
    cell.x += (dx / d) * cell.drift * stormSpeed * dt;
    cell.y += (dy / d) * cell.drift * stormSpeed * dt * 0.4;
    if (d < cell.r + 34 && state.stormCooldown <= 0) {
      state.hull = Math.max(0, state.hull - stats.stormDamage);
      state.stormCooldown = 1;
      state.banner = { title: 'STORM HIT', sub: `Hull −${stats.stormDamage} — get clear of the cell`, until: state.time + 2 };
      if (state.hull <= 0) {
        state.lost = true;
        state.endReason = 'Hull breached by the Void Storm.';
        return;
      }
    }
  }

  // Scanning: hold still inside a site's beacon ring and the ring fills.
  const target = scanTarget(state);
  const still = Math.hypot(state.rover.vx, state.rover.vy) < 8;
  if (target && still) {
    if (target.door && state.data < DOOR_DATA_REQUIRED) {
      state.scan = { siteId: target.id, progress: 0, locked: true };
    } else {
      if (!state.scan || state.scan.siteId !== target.id) {
        state.scan = { siteId: target.id, progress: 0, locked: false };
      }
      state.scan.progress += dt / (target.door ? 5 : stats.scanSeconds);
      if (state.scan.progress >= 1) {
        completeScan(state, target);
        state.scan = null;
      }
    }
  } else if (state.scan) {
    state.scan.progress = Math.max(0, state.scan.progress - dt * 0.5);
    if (state.scan.progress <= 0) state.scan = null;
  }
}

export { SITE_DATA_BUDGET, JUMP_LEGS };
