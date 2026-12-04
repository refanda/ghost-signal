// GHOST SIGNAL — campaign data. This file is FIRST in the source outline on
// purpose: the whole expedition is data before it is code. Six named worlds
// across the Pale Reach, fourteen survey sites (each with a named find and a
// flavor line), nine ship refits in three lines, twelve feats, and the
// Ninth Door's 120-DATA lock. Every count here is true to the game.

export const DOOR_DATA_REQUIRED = 120;
export const DOOR_SITE_ID = 'door';
export const START_FUEL = 100;
export const START_HULL = 100;
export const FUEL_PER_SITE = 6; // salvaged propellant banked on every scan

// The six worlds of the Pale Reach, in expedition order. `palette` drives the
// surface renderer; `stormRate` is how fast the world's storm clock climbs
// while the rover is down; `routeFuel` is the jump cost from the chart.
export const WORLDS = [
  {
    id: 'vesskar',
    name: 'Vesskar',
    kind: 'Rust Desert',
    tagline: 'A desert of iron dunes that sing when the wind crosses them.',
    palette: { sky: '#1c0f08', ground: '#7a3b1e', groundDark: '#4a2412', accent: '#e8a34c', haze: '#c96f2e' },
    stormRate: 0.55,
    routeFuel: 11,
    sites: [
      { id: 'dune-bells', name: 'Dune of Bells', find: 'The Bell Choir', flavor: 'Hollow dunes ring in chords when the rover passes.', data: 12, ore: 14 },
      { id: 'glass-flats', name: 'The Glass Flats', find: 'Vitrified Signal Glass', flavor: 'Sand fused to black glass by one old, hot flash.', data: 13, ore: 12 },
    ],
  },
  {
    id: 'thale',
    name: 'Thale',
    kind: 'Drowned Ocean',
    tagline: 'An ocean that drowned its own cities and kept their lights on.',
    palette: { sky: '#04141c', ground: '#0e4a52', groundDark: '#072e35', accent: '#4fd8c9', haze: '#1d7f86' },
    stormRate: 0.7,
    routeFuel: 14,
    sites: [
      { id: 'sunken-choir', name: 'Sunken Choir', find: 'The Drowned Hymnal', flavor: 'A flooded chapel still humming its last service.', data: 14, ore: 13 },
      { id: 'tide-vault', name: 'Tide Vault', find: 'Tide-Locked Core', flavor: 'A vault that opens only when the tide is out.', data: 15, ore: 15 },
      { id: 'kelp-cathedral', name: 'Kelp Cathedral', find: 'Kelp-Lit Reliquary', flavor: 'Bioluminescent kelp grown into a cathedral nave.', data: 14, ore: 16 },
    ],
  },
  {
    id: 'ossuary',
    name: 'Ossuary Prime',
    kind: 'Bone Ruins',
    tagline: 'A graveyard the size of a continent, built by something huge.',
    palette: { sky: '#14121a', ground: '#8f8878', groundDark: '#5c564a', accent: '#e8dcc0', haze: '#a89a7c' },
    stormRate: 0.85,
    routeFuel: 16,
    sites: [
      { id: 'vault-hours', name: 'Vault of Hours', find: 'The Hourglass Engine', flavor: 'A clock that counts down to a date no one wrote.', data: 15, ore: 14 },
      { id: 'marrow-spire', name: 'Marrow Spire', find: 'Marrow Crystal', flavor: 'A spire of bone veined with cold blue crystal.', data: 14, ore: 17 },
      { id: 'white-choir', name: 'The White Choir', find: 'Choir of the Hollow Dead', flavor: 'Skulls arranged in rows, all facing the same star.', data: 15, ore: 13 },
    ],
  },
  {
    id: 'kites-hollow',
    name: "Kite's Hollow",
    kind: 'Shattered Moon',
    tagline: 'A moon cracked open like an egg, its shards still drifting.',
    palette: { sky: '#0d0a1c', ground: '#5a5470', groundDark: '#37314a', accent: '#b9a7ff', haze: '#7c6bb0' },
    stormRate: 1.0,
    routeFuel: 18,
    sites: [
      { id: 'fracture-garden', name: 'Fracture Garden', find: 'Shardblossom', flavor: 'Crystals blooming from the cracks like slow flowers.', data: 14, ore: 15 },
      { id: 'hanging-stone', name: 'The Hanging Stone', find: 'The Levitation Anchor', flavor: 'A boulder that never fell, humming against gravity.', data: 15, ore: 14 },
    ],
  },
  {
    id: 'emberfall',
    name: 'Emberfall',
    kind: 'Volcanic',
    tagline: 'A world that burns at both ends and rains fire in between.',
    palette: { sky: '#180606', ground: '#5c1a10', groundDark: '#33100a', accent: '#ff7a3c', haze: '#d84a1e' },
    stormRate: 1.2,
    routeFuel: 21,
    sites: [
      { id: 'ash-choir', name: 'Ash Choir', find: 'The Ash Canticle', flavor: 'Ember motes drifting in a slow, burning harmony.', data: 15, ore: 16 },
      { id: 'magma-throat', name: 'Magma Throat', find: 'Throat of the World', flavor: 'A vent that breathes fire in a steady rhythm.', data: 16, ore: 15 },
      { id: 'cinder-gate', name: 'Cinder Gate', find: 'The Gate Keystone', flavor: 'A black arch, warm to the touch, older than the lava.', data: 16, ore: 18 },
    ],
  },
  {
    id: 'ninth-door',
    name: 'The Ninth Door',
    kind: 'Void Finale',
    tagline: 'The signal’s source. Beyond it, something answers back.',
    palette: { sky: '#020208', ground: '#1a1030', groundDark: '#0d0820', accent: '#7ef0ff', haze: '#4a2a8a' },
    stormRate: 1.5,
    routeFuel: 25,
    locked: true,
    sites: [
      { id: 'door', name: 'The Ninth Door', find: 'The Lantern Signal', flavor: 'The door opens. The signal was a greeting all along.', data: 0, ore: 0 },
    ],
  },
];

// Flat list of all fourteen sites, in expedition order.
export const SITES = WORLDS.flatMap((w) => w.sites.map((s) => ({ ...s, worldId: w.id, worldName: w.name })));

// DATA banked by every site except the Door itself: 188, comfortably past
// the Door's 120 lock, so the finale is earned, never gated by luck.
export const DATA_BUDGET_BEFORE_DOOR = SITES.filter((s) => s.id !== DOOR_SITE_ID)
  .reduce((sum, s) => sum + s.data, 0);

// The nine refits of the Refit Bay: three lines (Drive / Survey / Shield),
// three tiers each. Costs are ORE; effects are multipliers on the rover.
export const REFITS = [
  { id: 'ion-skids', line: 'Drive', tier: 1, name: 'Ion Skids', cost: 40, blurb: 'Rover top speed +25%.', effect: { speed: 1.25 } },
  { id: 'plasma-keel', line: 'Drive', tier: 2, name: 'Plasma Keel', cost: 80, blurb: 'Rover top speed +25%, handling +20%.', effect: { speed: 1.25, handling: 1.2 } },
  { id: 'starfall-drive', line: 'Drive', tier: 3, name: 'Starfall Drive', cost: 140, blurb: 'Rover top speed +35%, handling +20%.', effect: { speed: 1.35, handling: 1.2 } },
  { id: 'wideband-ear', line: 'Survey', tier: 1, name: 'Wideband Ear', cost: 45, blurb: 'Scan speed +30%.', effect: { scan: 1.3 } },
  { id: 'deep-scan-array', line: 'Survey', tier: 2, name: 'Deep Scan Array', cost: 90, blurb: 'Scan speed +30%, scan ring +25%.', effect: { scan: 1.3, ring: 1.25 } },
  { id: 'ghost-tuner', line: 'Survey', tier: 3, name: 'Ghost Tuner', cost: 150, blurb: 'Scan speed +40%, scan ring +25%.', effect: { scan: 1.4, ring: 1.25 } },
  { id: 'ablative-veil', line: 'Shield', tier: 1, name: 'Ablative Veil', cost: 35, blurb: 'Storm-cell hits −25% damage.', effect: { shield: 0.75 } },
  { id: 'storm-lattice', line: 'Shield', tier: 2, name: 'Storm Lattice', cost: 75, blurb: 'Storm-cell hits −25%, storm clock −20%.', effect: { shield: 0.75, storm: 0.8 } },
  { id: 'aegis-hull', line: 'Shield', tier: 3, name: 'Aegis Hull', cost: 130, blurb: 'Storm-cell hits −35%, storm clock −20%.', effect: { shield: 0.65, storm: 0.8 } },
];

// The twelve feats of the expedition, awarded live as they are earned.
export const FEATS = [
  { id: 'first-landing', name: 'First Landing', blurb: 'Touch down on your first world.' },
  { id: 'full-survey', name: 'Full Survey', blurb: 'Scan every site on a single world.' },
  { id: 'storm-rider', name: 'Storm Rider', blurb: 'Finish a survey with the storm past 80%.' },
  { id: 'ore-baron', name: 'Ore Baron', blurb: 'Hold 150 ORE at once.' },
  { id: 'ghost-listener', name: 'Ghost Listener', blurb: 'Bank 100 DATA from the signal.' },
  { id: 'doorward', name: 'Doorward', blurb: 'Reach 120 DATA and open the Ninth Door.' },
  { id: 'vane-beaten', name: 'Vane Beaten', blurb: 'Finish the expedition ahead of Capt. Vane.' },
  { id: 'untouched', name: 'Untouched', blurb: 'Survey a whole world without a single hull hit.' },
  { id: 'completionist', name: 'Completionist', blurb: 'Scan all 14 survey sites.' },
  { id: 'refit-rookie', name: 'Refit Rookie', blurb: 'Fit your first refit in the Refit Bay.' },
  { id: 'full-refit', name: 'Full Refit', blurb: 'Fit all nine refits.' },
  { id: 'home-again', name: 'Home Again', blurb: 'Scan the Ninth Door and end the expedition.' },
];

export function worldById(id) {
  return WORLDS.find((w) => w.id === id);
}

export function siteById(id) {
  return SITES.find((s) => s.id === id);
}

export function refitById(id) {
  return REFITS.find((r) => r.id === id);
}

// Route cost to jump to a world from the star chart.
export function routeFuelTo(worldId) {
  const w = worldById(worldId);
  return w ? w.routeFuel : 0;
}

// Is the Ninth Door open yet? It opens at 120 DATA.
export function doorOpen(data) {
  return data >= DOOR_DATA_REQUIRED;
}
