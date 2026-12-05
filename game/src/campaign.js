// GHOST SIGNAL — campaign data: the six worlds of the Pale Reach, their survey
// sites, the nine refits and the twelve feats. Every number here is the game's
// contract: the title, the dossier and the screenshots all count from this file.

export const DOOR_DATA_REQUIRED = 120;
export const START_FUEL = 120;
export const FUEL_PER_PX = 0.02;
export const BASE_SPEED = 150;
export const BASE_SCAN_SECONDS = 3;
export const BASE_SCAN_RING = 130;
export const VANE_RATE = 0.25; // percent per second
export const STORM_RATE = 0.5; // percent per second
export const STORM_HIT_DAMAGE = 8;

// Fuel cost of each leg of the chain (world i to world i+1). A longer jump pays
// the sum of the legs it crosses.
export const JUMP_LEGS = [14, 18, 16, 20, 25];

export function jumpCost(from, to) {
  if (from === to) return 0;
  const lo = Math.min(from, to);
  const hi = Math.max(from, to);
  let cost = 0;
  for (let i = lo; i < hi; i++) cost += JUMP_LEGS[i];
  return cost;
}

export const WORLDS = [
  {
    id: 'vesskar',
    name: 'Vesskar',
    kind: 'Rust Desert',
    flavour: 'Rust dunes that ring like bells when the wind turns.',
    skyTop: '#1c0d05', skyBottom: '#5a2c10',
    ground: '#b4551f', groundDark: '#7e3512', groundLight: '#d97b35',
    accent: '#ff8c42', planet: '#e07830', planetName: 'Vesskar',
  },
  {
    id: 'thale',
    name: 'Thale',
    kind: 'Drowned Ocean',
    flavour: 'A drowned ocean world; the choir sings under the tide.',
    skyTop: '#03181c', skyBottom: '#0a4a52',
    ground: '#0e5f66', groundDark: '#083f45', groundLight: '#1b8a94',
    accent: '#3fd9c8', planet: '#2fb3a6', planetName: 'Thale',
  },
  {
    id: 'ossuary',
    name: 'Ossuary Prime',
    kind: 'Bone Ruins',
    flavour: 'Bone-white ruins of something that once listened.',
    skyTop: '#14142a', skyBottom: '#3a3a5e',
    ground: '#e8ddc4', groundDark: '#b8ab8d', groundLight: '#f7f1de',
    accent: '#f5efe0', planet: '#e6dcc0', planetName: 'Ossuary Prime',
  },
  {
    id: 'kites-hollow',
    name: "Kite's Hollow",
    kind: 'Shattered Moon',
    flavour: 'A shattered moon held together by old gravity.',
    skyTop: '#120a26', skyBottom: '#3d2370',
    ground: '#6b4fa3', groundDark: '#472d78', groundLight: '#8d6cc4',
    accent: '#b78cff', planet: '#9a6ee0', planetName: "Kite's Hollow",
  },
  {
    id: 'emberfall',
    name: 'Emberfall',
    kind: 'Volcanic',
    flavour: 'Volcanic plains where the ground itself burns.',
    skyTop: '#200505', skyBottom: '#571208',
    ground: '#7a1f12', groundDark: '#4d130b', groundLight: '#a83a20',
    accent: '#ff5a2a', planet: '#e0401a', planetName: 'Emberfall',
  },
  {
    id: 'ninth-door',
    name: 'The Ninth Door',
    kind: 'Void Finale',
    flavour: "The Signal's source. The end of the Pale Reach.",
    skyTop: '#05051a', skyBottom: '#1c1c4e',
    ground: '#232350', groundDark: '#141432', groundLight: '#34346e',
    accent: '#8f8fff', planet: '#6f6fe8', planetName: 'The Ninth Door',
  },
];

// 14 survey sites. The Ninth Door itself is site 14 and ends the expedition.
// DATA budget across the 13 scannable sites: 188 (>= 120 needed for the Door).
// ORE budget: 192 (one full refit line costs 40 + 70 + 80 = 190).
export const SITES = [
  { id: 'dune-bells', world: 0, name: 'Dune of Bells', find: 'The Bell Choir', data: 12, ore: 14, x: 300, landmark: 'bell' },
  { id: 'glass-flats', world: 0, name: 'The Glass Flats', find: 'Vitrified Signal Glass', data: 13, ore: 12, x: 820, landmark: 'glass' },
  { id: 'sunken-choir', world: 1, name: 'Sunken Choir', find: 'The Drowned Hymn', data: 14, ore: 13, x: 260, landmark: 'choir' },
  { id: 'tide-vault', world: 1, name: 'Tide Vault', find: 'Tide-Locked Core', data: 15, ore: 15, x: 600, landmark: 'vault' },
  { id: 'kelp-cathedral', world: 1, name: 'Kelp Cathedral', find: 'Kelp-Lit Reliquary', data: 14, ore: 16, x: 900, landmark: 'spire' },
  { id: 'white-choir', world: 2, name: 'The White Choir', find: 'Choir of the Hollow', data: 15, ore: 13, x: 240, landmark: 'choir' },
  { id: 'marrow-spire', world: 2, name: 'Marrow Spire', find: 'Marrow Crystal', data: 14, ore: 17, x: 560, landmark: 'spire' },
  { id: 'vault-hours', world: 2, name: 'Vault of Hours', find: 'The Hourglass Engine', data: 15, ore: 14, x: 800, landmark: 'vault' },
  { id: 'fracture-garden', world: 3, name: 'Fracture Garden', find: 'Shardblossom', data: 14, ore: 15, x: 320, landmark: 'crystal' },
  { id: 'hanging-stone', world: 3, name: 'The Hanging Stone', find: 'The Levitation Key', data: 15, ore: 14, x: 820, landmark: 'stone' },
  { id: 'ash-choir', world: 4, name: 'Ash Choir', find: 'The Ash Canticle', data: 15, ore: 16, x: 280, landmark: 'choir' },
  { id: 'magma-throat', world: 4, name: 'Magma Throat', find: 'Throat of the World', data: 16, ore: 15, x: 600, landmark: 'throat' },
  { id: 'cinder-gate', world: 4, name: 'Cinder Gate', find: 'The Gate Keystone', data: 16, ore: 18, x: 900, landmark: 'gate' },
  { id: 'ninth-door', world: 5, name: 'The Ninth Door', find: "The Signal's Source", data: 0, ore: 0, x: 640, landmark: 'door', door: true },
];

export const SITE_DATA_BUDGET = SITES.reduce((s, site) => s + site.data, 0);
export const SITE_ORE_BUDGET = SITES.reduce((s, site) => s + site.ore, 0);

// 9 refits in three lines of three tiers. Tier n requires tier n-1 fitted.
export const REFITS = [
  { id: 'ion-skids', line: 'DRIVE', tier: 1, name: 'Ion Skids', cost: 40, effect: 'Rover top speed +25%' },
  { id: 'plasma-keel', line: 'DRIVE', tier: 2, name: 'Plasma Keel', cost: 70, effect: 'Speed +25%, handling +20%' },
  { id: 'starfall-drive', line: 'DRIVE', tier: 3, name: 'Starfall Drive', cost: 80, effect: 'Speed +35%, handling +20%' },
  { id: 'wideband-ear', line: 'SURVEY', tier: 1, name: 'Wideband Ear', cost: 40, effect: 'Scan speed +30%' },
  { id: 'deep-scan', line: 'SURVEY', tier: 2, name: 'Deep Scan Array', cost: 70, effect: 'Scan speed +30%, scan ring +25%' },
  { id: 'ghost-tuner', line: 'SURVEY', tier: 3, name: 'Ghost Tuner', cost: 80, effect: 'Scan speed +40%, scan ring +25%' },
  { id: 'ablative-veil', line: 'SHIELD', tier: 1, name: 'Ablative Veil', cost: 40, effect: 'Storm-cell hits −25% damage' },
  { id: 'storm-lattice', line: 'SHIELD', tier: 2, name: 'Storm Lattice', cost: 70, effect: 'Hits −25%, storm clock −20%' },
  { id: 'aegis-hull', line: 'SHIELD', tier: 3, name: 'Aegis Hull', cost: 80, effect: 'Hits −35%, storm clock −20%' },
];

// 12 feats, each triggerable in real play.
export const FEATS = [
  { id: 'first-light', name: 'First Light', hint: 'Scan your first site' },
  { id: 'first-refit', name: 'First Refit', hint: 'Fit your first refit' },
  { id: 'first-jump', name: 'First Jump', hint: 'Jump to another world' },
  { id: 'world-complete', name: 'World Complete', hint: 'Scan every site on one world' },
  { id: 'master-surveyor', name: 'Master Surveyor', hint: 'Scan all 13 survey sites' },
  { id: 'beat-vane-50', name: 'Halfway There', hint: 'Reach 50% decode before Vane' },
  { id: 'beat-vane-100', name: 'Beat Vane', hint: 'Reach 120 DATA before Vane hits 100%' },
  { id: 'storm-survivor', name: 'Storm Survivor', hint: 'Survive the storm clock at 80%' },
  { id: 'full-line', name: 'Full Refit Line', hint: 'Fit all 3 tiers of one line' },
  { id: 'scan-door', name: "Signal's Source", hint: 'Scan the Ninth Door' },
  { id: 'century', name: 'Century', hint: 'Reach 100 DATA' },
  { id: 'one-fifty', name: 'One-Fifty', hint: 'Reach 150 DATA' },
];

// Deterministic RNG so staged shots render the same frame every time.
export function mulberry32(seed) {
  let a = seed >>> 0;
  return function random() {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
