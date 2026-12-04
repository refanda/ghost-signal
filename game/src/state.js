// GHOST SIGNAL — expedition state. One plain object holds the whole run:
// resources, surveyed sites, the discovery log, fitted refits, feats earned,
// the decode race against Capt. Sable Vane, and the per-world storm clocks.
// Pure functions below mutate it; render.js only ever reads it.

import {
  DOOR_DATA_REQUIRED,
  DOOR_SITE_ID,
  FUEL_PER_SITE,
  REFITS,
  SITES,
  START_FUEL,
  START_HULL,
  WORLDS,
  doorOpen,
  refitById,
  siteById,
  worldById,
} from './campaign.js';

// Vane's decode climbs while you work: faster on a surface, slower on the
// chart. At 100% she has the signal and the race is lost.
export const VANE_RATE_SURFACE = 0.11; // percent per second, rover down
export const VANE_RATE_CHART = 0.045; // percent per second, on the chart

export function newExpedition(seed) {
  return {
    seed,
    screen: 'title', // title | chart | surface | refit | ending
    worldId: null, // world the rover is currently on
    selectedWorldId: 'vesskar',
    fuel: START_FUEL,
    ore: 0,
    data: 0,
    hull: START_HULL,
    storm: 0, // 0–100 storm clock on the current world
    scanned: {}, // siteId -> true
    log: [], // discovery log entries, newest last
    refits: {}, // refitId -> true
    feats: {}, // featId -> true
    vane: 0, // Capt. Sable Vane's decode percent
    raceWon: null, // true once the Door is scanned ahead of Vane
    stormHits: 0,
    worldHits: 0, // hull hits taken on the current world
    startedAt: Date.now(),
    endedAt: null,
    endingLine: '',
  };
}

export function surveyedCount(exp) {
  return Object.keys(exp.scanned).length;
}

export function surveyedOnWorld(exp, worldId) {
  return worldById(worldId).sites.filter((s) => exp.scanned[s.id]).length;
}

export function worldComplete(exp, worldId) {
  const w = worldById(worldId);
  return w.sites.every((s) => exp.scanned[s.id]);
}

export function worldsSurveyed(exp) {
  return WORLDS.filter((w) => worldComplete(exp, w.id)).length;
}

// Live ship stats: refit multipliers folded into one object.
export function shipStats(exp) {
  const stats = { speed: 1, handling: 1, scan: 1, ring: 1, shield: 1, storm: 1 };
  for (const r of REFITS) {
    if (!exp.refits[r.id]) continue;
    for (const [k, v] of Object.entries(r.effect)) stats[k] *= v;
  }
  return stats;
}

export function refitOwned(exp, refitId) {
  return !!exp.refits[refitId];
}

// A refit can be bought when its lower tier in the same line is already
// fitted (tier 1 is always open) and the ORE is there.
export function refitAvailable(exp, refit) {
  if (exp.refits[refit.id]) return false;
  if (refit.tier > 1) {
    const prev = REFITS.find((r) => r.line === refit.line && r.tier === refit.tier - 1);
    if (prev && !exp.refits[prev.id]) return false;
  }
  return exp.ore >= refit.cost;
}

export function buyRefit(exp, refitId) {
  const refit = refitById(refitId);
  if (!refit || !refitAvailable(exp, refit)) return false;
  exp.ore -= refit.cost;
  exp.refits[refitId] = true;
  awardFeat(exp, 'refit-rookie');
  if (REFITS.every((r) => exp.refits[r.id])) awardFeat(exp, 'full-refit');
  return true;
}

export function awardFeat(exp, featId) {
  if (exp.feats[featId]) return false;
  exp.feats[featId] = true;
  return true;
}

export function featsEarned(exp) {
  return Object.keys(exp.feats).length;
}

// Bank a scanned site: DATA + ORE + salvaged FUEL, a named line in the
// discovery log, and the feats the find earns. Scanning the Door itself
// ends the expedition.
export function scanSite(exp, siteId) {
  const site = siteById(siteId);
  if (!site || exp.scanned[siteId]) return null;
  exp.scanned[siteId] = true;
  const entry = {
    siteId: site.id,
    siteName: site.name,
    worldName: site.worldName,
    find: site.find,
    flavor: site.flavor,
    data: site.data,
    ore: site.ore,
  };
  exp.log.push(entry);
  if (siteId === DOOR_SITE_ID) {
    exp.raceWon = exp.vane < 100;
    exp.endedAt = Date.now();
    exp.screen = 'ending';
    exp.endingLine = exp.raceWon
      ? 'The Door opens on your word, not hers. The Lantern Signal is yours.'
      : 'Vane decoded it first — but you were the one who walked through the Door.';
    awardFeat(exp, 'home-again');
    if (exp.raceWon) awardFeat(exp, 'vane-beaten');
    if (surveyedCount(exp) === SITES.length) awardFeat(exp, 'completionist');
    return entry;
  }
  exp.data += site.data;
  exp.ore += site.ore;
  exp.fuel += FUEL_PER_SITE;
  if (surveyedCount(exp) === 1) awardFeat(exp, 'first-landing');
  if (exp.data >= 100) awardFeat(exp, 'ghost-listener');
  if (exp.ore >= 150) awardFeat(exp, 'ore-baron');
  if (doorOpen(exp.data)) awardFeat(exp, 'doorward');
  if (surveyedCount(exp) === SITES.length - 1) awardFeat(exp, 'completionist');
  if (worldComplete(exp, site.worldId)) {
    awardFeat(exp, 'full-survey');
    if (exp.worldHits === 0) awardFeat(exp, 'untouched');
  }
  return entry;
}

// Storm-cell hit: HULL damage, reduced by Shield refits.
export function takeStormHit(exp) {
  const stats = shipStats(exp);
  const damage = Math.max(1, Math.round(8 * stats.shield));
  exp.hull = Math.max(0, exp.hull - damage);
  exp.stormHits += 1;
  exp.worldHits += 1;
  return damage;
}

// Advance the storm clock and Vane's decode by dt seconds.
export function tickClocks(exp, dt, onSurface) {
  const stats = shipStats(exp);
  const world = exp.worldId ? worldById(exp.worldId) : null;
  if (onSurface && world) {
    exp.storm = Math.min(100, exp.storm + world.stormRate * stats.storm * dt);
  }
  exp.vane = Math.min(100, exp.vane + (onSurface ? VANE_RATE_SURFACE : VANE_RATE_CHART) * dt);
}

// Landing on a world: reset its storm clock and hit counter.
export function landOn(exp, worldId) {
  exp.worldId = worldId;
  exp.screen = 'surface';
  exp.storm = 0;
  exp.worldHits = 0;
}

export function jumpCostTo(exp, worldId) {
  return worldById(worldId).routeFuel;
}

export function canJump(exp, worldId) {
  const w = worldById(worldId);
  if (!w) return false;
  if (w.locked && !doorOpen(exp.data)) return false;
  return exp.fuel >= w.routeFuel;
}

export function jumpTo(exp, worldId) {
  if (!canJump(exp, worldId)) return false;
  exp.fuel -= worldById(worldId).routeFuel;
  exp.selectedWorldId = worldId;
  landOn(exp, worldId);
  return true;
}

// Summary lines for the ending report.
export function endingReport(exp) {
  return {
    sites: `${surveyedCount(exp)} / ${SITES.length} sites surveyed`,
    worlds: `${worldsSurveyed(exp)} / ${WORLDS.length} worlds fully surveyed`,
    data: `${exp.data} DATA banked`,
    ore: `${exp.ore} ORE held`,
    hull: `${exp.hull}% HULL remaining`,
    feats: `${featsEarned(exp)} / 12 feats earned`,
    race: exp.raceWon === null
      ? 'Race undecided'
      : exp.raceWon
        ? `You beat Capt. Vane — ${exp.vane.toFixed(0)}% to your ${Math.min(100, (exp.data / DOOR_DATA_REQUIRED) * 100).toFixed(0)}%`
        : `Capt. Vane decoded it first at ${exp.vane.toFixed(0)}%`,
  };
}
