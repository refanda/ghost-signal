// GHOST SIGNAL campaign data: the six worlds of the Pale Reach, their survey
// sites, the nine rover refits and the twelve feats of the expedition.
// Pure data — no logic lives here.

export const GAME_TITLE =
  'GHOST SIGNAL: 6 worlds, 14 sites, 9 refits — outrace Capt. Vane to decode the Lantern Signal';

export const DOOR_DATA_REQUIRED = 120;

export const START_RESOURCES = { fuel: 100, ore: 0, data: 0, hull: 100 };

export const WORLDS = [
  {
    id: 'vesskar',
    name: 'Vesskar',
    blurb: 'Amber dust flats and bone ruins',
    backdrop: 'assets/backdrop-vesskar.jpg',
    planet: 'assets/planet-vesskar.jpg',
    jumpCost: 0,
    stormSeconds: 150,
    mapX: 150,
    mapY: 520,
    sites: [
      { id: 'bone-ruins', name: 'Bone Ruins', data: 14, ore: 20, find: 'Bone Relic', x: 830, y: 470, glyph: 'ribs' },
      { id: 'listening-post', name: 'Listening Post', data: 10, ore: 0, find: 'Signal Corpse', x: 1080, y: 300, glyph: 'dish' },
      { id: 'buried-antenna', name: 'Buried Antenna', data: 12, ore: 10, find: 'Antenna Heart', x: 620, y: 620, glyph: 'mast' },
    ],
  },
  {
    id: 'thale',
    name: 'Thale',
    blurb: 'Teal glass shallows, drowned bells',
    backdrop: 'assets/backdrop-thale.jpg',
    planet: 'assets/planet-thale.jpg',
    jumpCost: 14,
    stormSeconds: 140,
    mapX: 330,
    mapY: 330,
    sites: [
      { id: 'glass-reef', name: 'Glass Reef', data: 14, ore: 0, find: 'Glass Pearl', x: 760, y: 540, glyph: 'shard' },
      { id: 'sunken-choir-bell', name: 'Sunken Choir Bell', data: 16, ore: 15, find: 'Choir Bell', x: 980, y: 360, glyph: 'bell' },
      { id: 'frozen-relay', name: 'Frozen Relay', data: 10, ore: 0, find: 'Relay Ghost', x: 560, y: 300, glyph: 'mast' },
    ],
  },
  {
    id: 'ossuary',
    name: 'Ossuary Prime',
    blurb: 'Bone-white fields under red storm light',
    backdrop: 'assets/backdrop-ossuary.jpg',
    planet: 'assets/planet-ossuary.jpg',
    jumpCost: 16,
    stormSeconds: 130,
    mapX: 520,
    mapY: 470,
    sites: [
      { id: 'ribcage-cathedral', name: 'Ribcage Cathedral', data: 18, ore: 0, find: 'Marrow Star', x: 850, y: 430, glyph: 'ribs' },
      { id: 'marrow-vault', name: 'Marrow Vault', data: 12, ore: 25, find: 'Vault Psalm', x: 1090, y: 590, glyph: 'vault' },
      { id: 'pilgrims-cairn', name: "Pilgrim's Cairn", data: 10, ore: 0, find: 'Cairn Map', x: 600, y: 620, glyph: 'cairn' },
    ],
  },
  {
    id: 'kites',
    name: "Kite's Hollow",
    blurb: 'Violet canyons, drifting signal kites',
    backdrop: 'assets/backdrop-kites.jpg',
    planet: 'assets/planet-kites.jpg',
    jumpCost: 18,
    stormSeconds: 125,
    mapX: 700,
    mapY: 280,
    sites: [
      { id: 'kite-nest', name: 'Kite Nest', data: 14, ore: 0, find: 'Kite Feather', x: 780, y: 480, glyph: 'kite' },
      { id: 'echo-mine', name: 'Echo Mine', data: 8, ore: 30, find: 'Echo Seed', x: 1050, y: 610, glyph: 'vault' },
      { id: 'signal-kite', name: 'Signal Kite', data: 16, ore: 0, find: 'Kite Crown', x: 580, y: 350, glyph: 'kite' },
    ],
  },
  {
    id: 'emberfall',
    name: 'Emberfall',
    blurb: 'Volcanic ash falls over ember fields',
    backdrop: 'assets/backdrop-emberfall.jpg',
    planet: 'assets/planet-emberfall.jpg',
    jumpCost: 20,
    stormSeconds: 120,
    mapX: 890,
    mapY: 430,
    sites: [
      { id: 'cinder-archive', name: 'Cinder Archive', data: 20, ore: 0, find: 'Cinder Tome', x: 820, y: 460, glyph: 'vault' },
      { id: 'magma-lens', name: 'Magma Lens', data: 14, ore: 20, find: 'Lens of Embers', x: 1060, y: 330, glyph: 'lens' },
      { id: 'ashen-observatory', name: 'Ashen Observatory', data: 16, ore: 0, find: 'Ash Orrery', x: 590, y: 600, glyph: 'dish' },
    ],
  },
  {
    id: 'door',
    name: 'The Ninth Door',
    blurb: 'A monumental gate in the void — the Lantern Signal waits',
    backdrop: 'assets/backdrop-door.jpg',
    planet: 'assets/planet-door.jpg',
    jumpCost: 22,
    stormSeconds: 999,
    mapX: 1090,
    mapY: 240,
    sites: [],
  },
];

export const REFIT_TRACKS = ['drive', 'survey', 'shield'];

export const REFITS = [
  { id: 'ion-skids', name: 'Ion Skids', track: 'drive', tier: 1, cost: 30, effect: 'Travel FUEL −25%' },
  { id: 'plasma-treads', name: 'Plasma Treads', track: 'drive', tier: 2, cost: 50, effect: 'Rover speed +40%' },
  { id: 'solar-sails', name: 'Solar Sails', track: 'drive', tier: 3, cost: 70, effect: '+2 FUEL per completed scan' },
  { id: 'wide-scanner', name: 'Wide Scanner', track: 'survey', tier: 1, cost: 30, effect: 'Scan radius +50%' },
  { id: 'deep-pulse', name: 'Deep Pulse', track: 'survey', tier: 2, cost: 50, effect: 'Scans twice as fast' },
  { id: 'relic-lens', name: 'Relic Lens', track: 'survey', tier: 3, cost: 70, effect: '+25% DATA from sites' },
  { id: 'hull-plating', name: 'Hull Plating', track: 'shield', tier: 1, cost: 30, effect: 'Storm damage halved' },
  { id: 'storm-anchor', name: 'Storm Anchor', track: 'shield', tier: 2, cost: 50, effect: 'No HULL drain while scanning' },
  { id: 'aegis-field', name: 'Aegis Field', track: 'shield', tier: 3, cost: 70, effect: 'Max HULL 140, slow HULL regen' },
];

export const FEATS = [
  { id: 'first-light', name: 'First Light', hint: 'Complete your first scan' },
  { id: 'far-reach', name: 'Far Reach', hint: 'Reach Thale' },
  { id: 'deep-reach', name: 'Deep Reach', hint: 'Reach Emberfall' },
  { id: 'bone-reader', name: 'Bone Reader', hint: 'Scan all three Ossuary Prime sites' },
  { id: 'choir-heard', name: 'Choir Heard', hint: 'Scan the Sunken Choir Bell' },
  { id: 'kite-tamer', name: 'Kite Tamer', hint: 'Scan all three Kite\u2019s Hollow sites' },
  { id: 'ember-walker', name: 'Ember Walker', hint: 'Scan any Emberfall site' },
  { id: 'prospector', name: 'Prospector', hint: 'Earn 100 ORE in total' },
  { id: 'archivist', name: 'Archivist', hint: 'Hold 150 DATA in total' },
  { id: 'storm-rider', name: 'Storm Rider', hint: 'Take storm damage and survive the world' },
  { id: 'unscratched', name: 'Unscratched', hint: 'Finish a world with HULL untouched' },
  { id: 'door-knocker', name: 'Door Knocker', hint: 'Arrive at the Ninth Door' },
];

export function worldById(id) {
  return WORLDS.find((w) => w.id === id);
}

export function siteById(world, siteId) {
  return world.sites.find((s) => s.id === siteId);
}

export function refitById(id) {
  return REFITS.find((r) => r.id === id);
}

export function totalDataPlaced() {
  return WORLDS.reduce((sum, w) => sum + w.sites.reduce((s, site) => s + site.data, 0), 0);
}
