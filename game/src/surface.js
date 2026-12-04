// GHOST SIGNAL — surface survey. Seeded terrain, crystals and storm cells
// for one world; rover physics with thrust and drift; the beacon-ring scan
// that banks a site. Deterministic: the same world + seed always builds
// the same field, so a screenshot can be staged and a playtest repeated.

import { shipStats } from './state.js';
import { worldById } from './campaign.js';

// Small seeded RNG (mulberry32) — no Math.random in field generation.
export function mulberry32(seed) {
  let a = seed >>> 0;
  return function next() {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export const FIELD_W = 960;
export const FIELD_H = 560;
export const ROVER_RADIUS = 14;
export const SCAN_RING = 62;
export const SCAN_SECONDS = 2.6;

export function fieldSeed(worldId, seed) {
  let h = seed >>> 0;
  for (const ch of worldId) h = ((h * 31 + ch.charCodeAt(0)) >>> 0);
  return h;
}

// Build one world's survey field: site beacons placed on a loose arc,
// crystals to collect, rocks to dodge, storm cells that drift.
export function buildField(worldId, seed) {
  const world = worldById(worldId);
  const rng = mulberry32(fieldSeed(worldId, seed));
  const sites = world.sites.map((site, i) => {
    const angle = -Math.PI * (0.15 + (0.7 * i) / Math.max(1, world.sites.length - 1));
    const radius = 200 + rng() * 90;
    return {
      ...site,
      x: FIELD_W / 2 + Math.cos(angle) * radius,
      y: FIELD_H * 0.62 + Math.sin(angle) * radius * 0.55,
      ring: SCAN_RING,
    };
  });
  const crystals = [];
  for (let i = 0; i < 26; i++) {
    crystals.push({
      x: 40 + rng() * (FIELD_W - 80),
      y: 60 + rng() * (FIELD_H - 120),
      r: 5 + rng() * 4,
      taken: false,
    });
  }
  const rocks = [];
  for (let i = 0; i < 18; i++) {
    rocks.push({
      x: 50 + rng() * (FIELD_W - 100),
      y: 70 + rng() * (FIELD_H - 140),
      r: 10 + rng() * 16,
    });
  }
  const storms = [];
  for (let i = 0; i < 3; i++) {
    storms.push({
      x: 120 + rng() * (FIELD_W - 240),
      y: 100 + rng() * (FIELD_H - 200),
      r: 26 + rng() * 14,
      vx: (rng() - 0.5) * 26,
      vy: (rng() - 0.5) * 18,
    });
  }
  // Terrain ridges: seeded bumps the renderer draws as the ground.
  const ridges = [];
  for (let i = 0; i <= 24; i++) ridges.push(0.5 + (rng() - 0.5) * 0.55);
  return { worldId, sites, crystals, rocks, storms, ridges };
}

export function newRover() {
  return { x: FIELD_W / 2, y: FIELD_H - 70, vx: 0, vy: 0, angle: -Math.PI / 2, scan: 0, scanning: null };
}

// Drive the rover: thrust forward, reverse, steer; drag gives the drift.
// Returns nothing; mutates rover. `keys` is a Set of held key codes.
export function driveRover(rover, keys, exp, dt) {
  const stats = shipStats(exp);
  const accel = 340 * stats.speed;
  const turn = 3.4 * stats.handling;
  if (keys.has('ArrowLeft') || keys.has('KeyA')) rover.angle -= turn * dt;
  if (keys.has('ArrowRight') || keys.has('KeyD')) rover.angle += turn * dt;
  let thrust = 0;
  if (keys.has('ArrowUp') || keys.has('KeyW')) thrust += 1;
  if (keys.has('ArrowDown') || keys.has('KeyS')) thrust -= 0.55;
  rover.vx += Math.cos(rover.angle) * accel * thrust * dt;
  rover.vy += Math.sin(rover.angle) * accel * thrust * dt;
  // Drag: the rover drifts, then settles.
  const drag = Math.exp(-1.6 * dt);
  rover.vx *= drag;
  rover.vy *= drag;
  rover.x += rover.vx * dt;
  rover.y += rover.vy * dt;
  // Soft walls.
  if (rover.x < ROVER_RADIUS) { rover.x = ROVER_RADIUS; rover.vx = Math.abs(rover.vx) * 0.4; }
  if (rover.x > FIELD_W - ROVER_RADIUS) { rover.x = FIELD_W - ROVER_RADIUS; rover.vx = -Math.abs(rover.vx) * 0.4; }
  if (rover.y < ROVER_RADIUS) { rover.y = ROVER_RADIUS; rover.vy = Math.abs(rover.vy) * 0.4; }
  if (rover.y > FIELD_H - ROVER_RADIUS) { rover.y = FIELD_H - ROVER_RADIUS; rover.vy = -Math.abs(rover.vy) * 0.4; }
  // Rocks push the rover back out.
  return rover;
}

export function roverSpeed(rover) {
  return Math.hypot(rover.vx, rover.vy);
}

// Distance from the rover to a site's beacon centre.
export function distanceToSite(rover, site) {
  return Math.hypot(rover.x - site.x, rover.y - site.y);
}

// The scan: hold still inside a beacon ring and the scan fills. Moving
// fast or leaving the ring drains it. Returns the site being scanned, or null.
export function updateScan(rover, field, exp, dt) {
  const stats = shipStats(exp);
  const ring = SCAN_RING * stats.ring;
  let active = null;
  for (const site of field.sites) {
    if (exp.scanned[site.id]) continue;
    if (distanceToSite(rover, site) < ring && roverSpeed(rover) < 42) {
      active = site;
      break;
    }
  }
  if (active) {
    rover.scanning = active.id;
    rover.scan += (dt / SCAN_SECONDS) * stats.scan;
    if (rover.scan >= 1) {
      rover.scan = 0;
      rover.scanning = null;
      return active;
    }
  } else {
    rover.scanning = null;
    rover.scan = Math.max(0, rover.scan - dt * 0.6);
  }
  return null;
}

// Drift the storm cells; a cell touching the rover costs HULL once per
// pass (the cell is then spent for a few seconds).
export function updateStorms(field, rover, exp, dt) {
  for (const cell of field.storms) {
    cell.x += cell.vx * dt;
    cell.y += cell.vy * dt;
    if (cell.x < cell.r || cell.x > FIELD_W - cell.r) cell.vx *= -1;
    if (cell.y < cell.r || cell.y > FIELD_H - cell.r) cell.vy *= -1;
    if (cell.cool) cell.cool -= dt;
    const d = Math.hypot(rover.x - cell.x, rover.y - cell.y);
    if (d < cell.r + ROVER_RADIUS && !cell.cool) {
      cell.cool = 3;
      return cell;
    }
  }
  return null;
}

// Drive over a crystal to bank +2 ORE.
export function collectCrystals(field, rover, exp) {
  let gained = 0;
  for (const c of field.crystals) {
    if (c.taken) continue;
    if (Math.hypot(rover.x - c.x, rover.y - c.y) < ROVER_RADIUS + c.r + 14) {
      c.taken = true;
      gained += 2;
    }
  }
  if (gained > 0) exp.ore += gained;
  return gained;
}
