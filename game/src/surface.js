// The surface scene: driving the rover, scanning sites under a sweeping scan
// beam, storm cells that drain the hull, and the per-world storm clock whose
// expiry brings a storm wall. Travel, refits and the end of the expedition
// are decided here and handed to main.js through the returned events.

import { FEATS } from './campaign.js';
import { sfx } from './audio.js';
import { driveVector, scanHeld } from './input.js';
import {
  addBanner, currentWorld, damageHull, earnFeat, gainScanRewards, hasRefit,
} from './state.js';
import {
  drawBackdrop, drawBanner, drawButton, drawHud, drawLandmark, drawScanBeam,
  drawSprite, drawSpriteBottom, drawToast, pointInRect,
} from './render.js';

const ROVER_H = 190;
export const STORM_WALL_SECONDS = 12;

export function createSurface(world, seed = 7) {
  // small deterministic LCG so storm layouts are stable for a given seed
  let s = seed * 2654435761 % 4294967296;
  const rand = () => {
    s = (s * 1664525 + 1013904223) % 4294967296;
    return s / 4294967296;
  };
  const cells = [];
  const count = world.id === 'door' ? 0 : 2 + (world.sites.length ? 1 : 0);
  for (let i = 0; i < count; i++) {
    cells.push({
      x: 140 + rand() * 1000,
      y: 260 + rand() * 380,
      vx: (rand() - 0.5) * 56,
      vy: (rand() - 0.5) * 30,
      size: 150 + rand() * 110,
      spin: rand() * Math.PI * 2,
    });
  }
  return {
    world,
    rover: { x: 330, y: 640, dir: 1 },
    cells,
    stormLeft: world.stormSeconds,
    wallLeft: 0,
    scan: null, // { site, progress }
    scanSfxAt: 0,
    rumbleAt: 0,
    finished: false,
  };
}

export function scanDurationSeconds(state) {
  return hasRefit(state, 'deep-pulse') ? 1.25 : 2.5;
}

export function scanRadiusPx(state) {
  return hasRefit(state, 'wide-scanner') ? 285 : 190;
}

function roverSpeed(state) {
  return hasRefit(state, 'plasma-treads') ? 336 : 240;
}

function stormDamageScale(state) {
  return hasRefit(state, 'hull-plating') ? 0.5 : 1;
}

function feat(id) {
  return FEATS.find((f) => f.id === id);
}

function checkWorldFeats(state, surf, now) {
  const world = surf.world;
  const scannedHere = world.sites.every((site) => state.scannedSiteIds.includes(site.id));
  if (world.id === 'ossuary' && scannedHere) earnFeat(state, feat('bone-reader'), now);
  if (world.id === 'kites' && scannedHere) earnFeat(state, feat('kite-tamer'), now);
  if (state.oreEarnedTotal >= 100) earnFeat(state, feat('prospector'), now);
  if (state.data >= 150) earnFeat(state, feat('archivist'), now);
}

function completeScan(state, surf, site, now) {
  const lensBonus = hasRefit(state, 'relic-lens') ? Math.ceil(site.data * 0.25) : 0;
  const dataGain = site.data + lensBonus;
  gainScanRewards(state, site, dataGain);
  if (hasRefit(state, 'solar-sails')) state.fuel = Math.min(999, state.fuel + 2);
  state.log.push({ find: site.find, site: site.name, world: surf.world.name, data: dataGain, ore: site.ore });
  addBanner(state, `FOUND: ${site.find.toUpperCase()} +${dataGain} DATA`, site.ore ? `+${site.ore} ORE · ${site.name}, ${surf.world.name}` : `${site.name}, ${surf.world.name}`, now);
  sfx.findChime();
  if (state.log.length === 1) earnFeat(state, feat('first-light'), now);
  if (site.id === 'sunken-choir-bell') earnFeat(state, feat('choir-heard'), now);
  if (surf.world.id === 'emberfall') earnFeat(state, feat('ember-walker'), now);
  checkWorldFeats(state, surf, now);
  surf.scan = null;
}

export function updateSurface(state, surf, input, dt, now) {
  const events = [];
  const world = surf.world;

  // --- driving -------------------------------------------------------------
  const vec = driveVector(input);
  let moving = vec.dx !== 0 || vec.dy !== 0;
  if (!moving && input.pointer.down && !surf.scan) {
    const dx = input.pointer.x - surf.rover.x;
    const dy = input.pointer.y + 60 - surf.rover.y;
    const dist = Math.hypot(dx, dy);
    if (dist > 26) {
      vec.dx = dx / dist;
      vec.dy = dy / dist;
      moving = true;
    }
  }
  if (moving && !surf.scan) {
    const speed = roverSpeed(state);
    surf.rover.x += vec.dx * speed * dt;
    surf.rover.y += vec.dy * speed * dt;
    if (vec.dx !== 0) surf.rover.dir = vec.dx > 0 ? 1 : -1;
    state.fuel = Math.max(0, state.fuel - dt * 0.55);
  }
  surf.rover.x = Math.min(1210, Math.max(80, surf.rover.x));
  surf.rover.y = Math.min(730, Math.max(300, surf.rover.y));

  // --- scanning ------------------------------------------------------------
  const radius = scanRadiusPx(state);
  let nearSite = null;
  let nearDist = Infinity;
  for (const site of world.sites) {
    if (state.scannedSiteIds.includes(site.id)) continue;
    const d = Math.hypot(site.x - surf.rover.x, site.y + 20 - surf.rover.y);
    if (d < nearDist) {
      nearDist = d;
      nearSite = site;
    }
  }
  const wantScan = scanHeld(input) && nearSite && nearDist <= radius;
  if (wantScan) {
    if (!surf.scan || surf.scan.site.id !== nearSite.id) {
      surf.scan = { site: nearSite, progress: 0 };
    }
    surf.scan.progress += dt / scanDurationSeconds(state);
    if (now - surf.scanSfxAt > 0.22) {
      surf.scanSfxAt = now;
      sfx.scanHum(surf.scan.progress);
    }
    if (surf.scan.progress >= 1) completeScan(state, surf, nearSite, now);
  } else if (surf.scan) {
    surf.scan.progress = Math.max(0, surf.scan.progress - dt * 1.6);
    if (surf.scan.progress <= 0) surf.scan = null;
  }

  // --- storms ---------------------------------------------------------------
  let inStorm = false;
  for (const cell of surf.cells) {
    cell.x += cell.vx * dt;
    cell.y += cell.vy * dt;
    cell.spin += dt * 0.7;
    if (cell.x < 90 || cell.x > 1190) cell.vx *= -1;
    if (cell.y < 230 || cell.y > 700) cell.vy *= -1;
    const d = Math.hypot(cell.x - surf.rover.x, cell.y - surf.rover.y);
    if (d < cell.size * 0.42) inStorm = true;
  }
  const scanningSafe = surf.scan && hasRefit(state, 'storm-anchor');
  if (inStorm && !scanningSafe) {
    damageHull(state, 7 * stormDamageScale(state) * dt);
    if (now - surf.rumbleAt > 0.6) {
      surf.rumbleAt = now;
      sfx.stormRumble();
    }
  }

  if (surf.wallLeft > 0) {
    surf.wallLeft -= dt;
    if (!scanningSafe) damageHull(state, 5 * stormDamageScale(state) * dt);
    if (surf.wallLeft <= 0) events.push('storm-passed');
  } else if (world.stormSeconds < 900) {
    surf.stormLeft -= dt;
    if (surf.stormLeft <= 0) {
      surf.wallLeft = STORM_WALL_SECONDS;
      surf.stormLeft = world.stormSeconds;
      state.stormExpiries += 1;
      events.push('storm-wall');
      sfx.alarm();
    }
  }

  // Aegis Field regeneration
  if (hasRefit(state, 'aegis-field') && state.hull > 0) {
    state.hull = Math.min(state.maxHull, state.hull + dt * 0.7);
  }

  // --- expedition end conditions -------------------------------------------
  if (state.hull <= 0) {
    state.endReason = 'Your rover was torn apart by the storm.';
    events.push('gameover');
  } else if (state.fuel <= 0 && !surf.scan) {
    const anyUnscanned = world.sites.some((site) => !state.scannedSiteIds.includes(site.id));
    if (!anyUnscanned || nearDist > radius) {
      state.endReason = 'Out of FUEL, stranded on ' + world.name + '.';
      events.push('gameover');
    }
  }
  return events;
}

export function surfaceButtons(state) {
  const buttons = [{ id: 'starmap', rect: { x: 1052, y: 706, w: 210, h: 56 }, label: 'STAR MAP ⭑' }];
  if (currentWorld(state).sites.length > 0) {
    buttons.unshift({ id: 'refit', rect: { x: 826, y: 706, w: 210, h: 56 }, label: 'REFIT (R)' });
  }
  return buttons;
}

export function drawSurface(ctx, state, surf, now, opts = {}) {
  const world = surf.world;
  drawBackdrop(ctx, world.backdrop);
  // storm wall sweeping in from the left while it lasts
  if (surf.wallLeft > 0) {
    const t = 1 - surf.wallLeft / STORM_WALL_SECONDS;
    const wallX = -320 + t * 1050;
    drawSprite(ctx, 'assets/vortex.png', wallX, 430, 660, 0.4);
    drawSprite(ctx, 'assets/vortex.png', wallX + 190, 300, 460, 1.2);
  }
  for (const cell of surf.cells) {
    drawSprite(ctx, 'assets/vortex.png', cell.x, cell.y, cell.size, cell.spin);
  }
  for (const site of world.sites) {
    drawLandmark(ctx, site, state.scannedSiteIds.includes(site.id), (Math.sin(now * 2 + site.x) + 1) / 2);
  }
  // the rover
  const rover = surf.rover;
  const roverH = ROVER_H * (surf.roverScale || 1);
  ctx.save();
  ctx.translate(rover.x, rover.y);
  ctx.scale(rover.dir, 1);
  ctx.translate(-rover.x, -rover.y);
  drawSpriteBottom(ctx, 'assets/rover.png', rover.x, rover.y + 78, roverH);
  ctx.restore();
  if (surf.scan) {
    drawScanBeam(ctx, rover.x, rover.y + 78 - roverH * 0.94, surf.scan.site.x, surf.scan.site.y, surf.scan.progress, now);
  }
  drawHud(ctx, state, world, surf.stormLeft, world.stormSeconds);
  for (const b of surfaceButtons(state)) drawButton(ctx, b.rect, b.label, { size: 22 });
  if (!opts.hideLog && state.log.length) {
    const recent = state.log[state.log.length - 1];
    ctx.fillStyle = 'rgba(10,8,24,0.55)';
    ctx.beginPath();
    ctx.roundRect(18, 706, 560, 56);
    ctx.fill();
    ctx.fillStyle = '#f4ead8';
    ctx.font = 'bold 20px Georgia, serif';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText(`LOG: ${recent.find} — ${recent.site}, ${recent.world}`, 36, 734);
  }
  drawBanner(ctx, state.banner && now <= state.banner.until ? state.banner : null);
  drawToast(ctx, state.toast && now <= state.toast.until ? state.toast : null);
  if (world.id === 'door') {
    ctx.fillStyle = 'rgba(10,8,24,0.6)';
    ctx.beginPath();
    ctx.roundRect(340, 640, 600, 52);
    ctx.fill();
    ctx.fillStyle = '#ffd9a0';
    ctx.font = 'bold 22px Georgia, serif';
    ctx.textAlign = 'center';
    ctx.fillText('The Lantern Signal hums behind the gate…', 640, 666);
  }
}

export function surfaceClick(state, surf, x, y) {
  for (const b of surfaceButtons(state)) {
    if (pointInRect(x, y, b.rect)) return b.id;
  }
  return null;
}
