// GHOST SIGNAL — deterministic staged scenes for the four screenshots. A shot
// sets the exact state, freezes time, and renders one fixed frame, so the same
// ?shot= + seed renders the same image every time.

import { GROUND_Y, awardFeat, jumpTo } from './state.js';
import { SITES } from './campaign.js';

function setLog(state) {
  state.log = [
    { find: 'The Hourglass Engine', data: 15, ore: 14, world: 'Ossuary Prime' },
    { find: 'Marrow Crystal', data: 14, ore: 17, world: 'Ossuary Prime' },
    { find: 'Choir of the Hollow', data: 15, ore: 13, world: 'Ossuary Prime' },
    { find: 'The Drowned Hymn', data: 14, ore: 13, world: 'Thale' },
    { find: 'Vitrified Signal Glass', data: 13, ore: 12, world: 'Vesskar' },
  ];
}

function freeze(state) {
  state.frozen = true;
  state.shotTime = 1.6;
}

// 1-cover: Ossuary Prime, rover LARGE mid-scan at the Vault of Hours, 55%.
export function shotCover(state) {
  state.screen = 'surface';
  state.worldIndex = 2;
  state.rover.x = 690;
  state.rover.y = GROUND_Y;
  state.rover.facing = 1;
  state.fuel = 86;
  state.ore = 58;
  state.data = 71;
  state.hull = 82;
  state.storm = 34;
  state.vane = 52;
  state.scanned = new Set(['white-choir', 'marrow-spire']);
  state.scan = { siteId: 'vault-hours', progress: 0.55, locked: false };
  state.feats = new Set(['first-light', 'first-refit', 'first-jump', 'world-complete']);
  setLog(state);
  state.banner = {
    title: 'DISCOVERY — Choir of the Hollow',
    sub: '+15 DATA · +13 ORE — The White Choir',
    until: 9999,
  };
  state.stormCells = [
    { x: 150, y: 250, r: 74, angle: 0.6, drift: 8 },
    { x: 640, y: 240, r: 54, angle: 2.1, drift: 9 },
    { x: 900, y: 300, r: 58, angle: 4.0, drift: 7 },
  ];
  freeze(state);
}

// 2-starmap: the chart, all six worlds, Ossuary Prime selected.
export function shotStarmap(state) {
  state.screen = 'starmap';
  state.worldIndex = 1;
  state.selectedWorld = 2;
  state.fuel = 74;
  state.ore = 58;
  state.data = 71;
  state.hull = 82;
  state.storm = 34;
  state.vane = 52;
  state.scanned = new Set(['dune-bells', 'glass-flats', 'sunken-choir', 'tide-vault', 'kelp-cathedral']);
  state.feats = new Set(['first-light', 'first-refit', 'first-jump']);
  setLog(state);
  state.banner = null;
  freeze(state);
}

// 3-refit: the bay, one tier-1 refit fitted, a tier-2 affordable.
export function shotRefit(state) {
  state.screen = 'refit';
  state.fuel = 74;
  state.ore = 96;
  state.data = 71;
  state.hull = 82;
  state.storm = 34;
  state.vane = 52;
  state.refits = new Set(['ion-skids']);
  state.scanned = new Set(['dune-bells', 'glass-flats', 'sunken-choir']);
  state.feats = new Set(['first-light', 'first-refit']);
  state.log = [
    { find: 'The Drowned Hymn', data: 14, ore: 13, world: 'Thale' },
    { find: 'Vitrified Signal Glass', data: 13, ore: 12, world: 'Vesskar' },
    { find: 'The Bell Choir', data: 12, ore: 14, world: 'Vesskar' },
  ];
  state.banner = null;
  freeze(state);
}

// 4-finale: the Ninth Door, rover large beneath it mid-scan, decode complete.
export function shotFinale(state) {
  state.screen = 'surface';
  state.worldIndex = 5;
  state.rover.x = 540;
  state.rover.y = GROUND_Y;
  state.rover.facing = 1;
  state.fuel = 22;
  state.ore = 41;
  state.data = 120;
  state.hull = 64;
  state.storm = 83;
  state.vane = 88;
  const survey = SITES.filter((s) => !s.door).map((s) => s.id);
  state.scanned = new Set(survey);
  state.scan = { siteId: 'ninth-door', progress: 0.62, locked: false };
  state.feats = new Set([
    'first-light', 'first-refit', 'first-jump', 'world-complete', 'master-surveyor',
    'beat-vane-50', 'beat-vane-100', 'storm-survivor', 'century', 'one-fifty',
  ]);
  state.log = [
    { find: 'The Gate Keystone', data: 16, ore: 18, world: 'Emberfall' },
    { find: 'Throat of the World', data: 16, ore: 15, world: 'Emberfall' },
    { find: 'The Ash Canticle', data: 15, ore: 16, world: 'Emberfall' },
    { find: 'The Levitation Key', data: 15, ore: 14, world: "Kite's Hollow" },
    { find: 'Shardblossom', data: 14, ore: 15, world: "Kite's Hollow" },
  ];
  state.banner = {
    title: 'DECODE COMPLETE — THE DOOR IS OPEN',
    sub: 'YOU 100% · VANE 88% — the Lantern Signal answers',
    until: 9999,
  };
  state.stormCells = [
    { x: 140, y: 260, r: 78, angle: 0.6, drift: 8 },
    { x: 700, y: 240, r: 54, angle: 2.1, drift: 9 },
    { x: 920, y: 320, r: 58, angle: 4.0, drift: 7 },
  ];
  freeze(state);
}

export const SHOTS = {
  cover: shotCover,
  starmap: shotStarmap,
  refit: shotRefit,
  finale: shotFinale,
};

export function applyShot(state, name) {
  const fn = SHOTS[name];
  if (!fn) return false;
  fn(state);
  return true;
}

export { awardFeat, jumpTo };
