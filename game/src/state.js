// Expedition state: one plain object, created fresh per run, plus the small
// resource moves every other module goes through so numbers stay honest.

import { DOOR_DATA_REQUIRED, START_RESOURCES, WORLDS } from './campaign.js';

export function createExpedition() {
  return {
    scene: 'title', // title | surface | starmap | finale | gameover
    worldIndex: 0,
    fuel: START_RESOURCES.fuel,
    ore: START_RESOURCES.ore,
    data: START_RESOURCES.data,
    hull: START_RESOURCES.hull,
    maxHull: 100,
    oreEarnedTotal: 0,
    scannedSiteIds: [],
    ownedRefitIds: [],
    earnedFeatIds: [],
    log: [], // discovery log entries: { find, site, world, data, ore }
    featsLog: [], // feat names in the order earned
    vanePercent: 4, // Capt. Vane's decode progress, 0..100
    jumpsMade: 0,
    stormExpiries: 0,
    worldHullStart: START_RESOURCES.hull,
    worldStormDamage: false,
    endReason: '',
    won: false,
    banner: null, // { title, sub, until } transient find/feat banner
    toast: null, // { text, until } transient feat toast
  };
}

export function currentWorld(state) {
  return WORLDS[state.worldIndex];
}

export function decodePercent(state) {
  return Math.min(100, Math.round((state.data / DOOR_DATA_REQUIRED) * 100));
}

export function hasRefit(state, id) {
  return state.ownedRefitIds.includes(id);
}

export function addBanner(state, title, sub, now, seconds = 4) {
  state.banner = { title, sub, until: now + seconds };
}

export function addToast(state, text, now) {
  state.toast = { text, until: now + 3.2 };
}

export function earnFeat(state, feat, now) {
  if (state.earnedFeatIds.includes(feat.id)) return false;
  state.earnedFeatIds.push(feat.id);
  state.featsLog.push(feat.name);
  addToast(state, `FEAT EARNED — ${feat.name}`, now);
  return true;
}

export function spendFuel(state, amount) {
  state.fuel = Math.max(0, state.fuel - amount);
}

export function gainScanRewards(state, site, dataGain) {
  state.data += dataGain;
  state.ore += site.ore;
  state.oreEarnedTotal += site.ore;
  if (!state.scannedSiteIds.includes(site.id)) state.scannedSiteIds.push(site.id);
}

export function damageHull(state, amount) {
  state.hull = Math.max(0, state.hull - amount);
  if (amount > 0) state.worldStormDamage = true;
}

export function vaneAdvances(state, points) {
  state.vanePercent = Math.min(100, state.vanePercent + points);
}
