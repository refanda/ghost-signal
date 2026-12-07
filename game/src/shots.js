// Deterministic screenshot staging: `index.html?shot=cover|starmap|pressure|finale`
// freezes a seeded, mid-expedition scene — fixed rover and storm positions,
// fixed resource numbers, animation phase locked — so the four screenshots
// can be regenerated identically after any visual change.

import { WORLDS, worldById } from './campaign.js';
import { createExpedition } from './state.js';
import { createSurface } from './surface.js';

export const SHOT_NAMES = ['cover', 'starmap', 'pressure', 'finale'];

const FINDS_SO_FAR = [
  { find: 'Bone Relic', site: 'Bone Ruins', world: 'Vesskar', data: 14, ore: 20 },
  { find: 'Signal Corpse', site: 'Listening Post', world: 'Vesskar', data: 10, ore: 0 },
  { find: 'Antenna Heart', site: 'Buried Antenna', world: 'Vesskar', data: 12, ore: 10 },
  { find: 'Glass Pearl', site: 'Glass Reef', world: 'Thale', data: 14, ore: 0 },
  { find: 'Choir Bell', site: 'Sunken Choir Bell', world: 'Thale', data: 16, ore: 15 },
  { find: 'Relay Ghost', site: 'Frozen Relay', world: 'Thale', data: 10, ore: 0 },
  { find: 'Marrow Star', site: 'Ribcage Cathedral', world: 'Ossuary Prime', data: 18, ore: 0 },
  { find: 'Vault Psalm', site: 'Marrow Vault', world: 'Ossuary Prime', data: 12, ore: 25 },
  { find: 'Cairn Map', site: "Pilgrim's Cairn", world: 'Ossuary Prime', data: 10, ore: 0 },
];

function baseShotState() {
  const state = createExpedition();
  state.log = FINDS_SO_FAR.slice(0, 5).map((f) => ({ ...f }));
  state.scannedSiteIds = ['listening-post', 'buried-antenna', 'glass-reef', 'sunken-choir-bell', 'frozen-relay'];
  state.earnedFeatIds = ['first-light', 'far-reach', 'choir-heard'];
  state.featsLog = ['First Light', 'Far Reach', 'Choir Heard'];
  return state;
}

export function stageShot(name) {
  const state = baseShotState();
  let surf = null;
  let selected = -1;

  if (name === 'cover') {
    state.scene = 'surface';
    state.worldIndex = 0;
    state.fuel = 46;
    state.ore = 35;
    state.data = 71;
    state.hull = 82;
    state.vanePercent = 47;
    state.scannedSiteIds = ['listening-post', 'buried-antenna'];
    state.log = FINDS_SO_FAR.slice(0, 4).map((f) => ({ ...f }));
    surf = createSurface(WORLDS[0], 11);
    surf.rover.x = 380;
    surf.rover.y = 660;
    surf.rover.dir = 1;
    surf.roverScale = 1.75;
    surf.cells = [
      { x: 105, y: 300, vx: 0, vy: 0, size: 300, spin: 0.6 },
      { x: 1195, y: 560, vx: 0, vy: 0, size: 330, spin: 2.1 },
    ];
    surf.stormLeft = 62;
    surf.scan = { site: WORLDS[0].sites[0], progress: 0.55 };
    state.banner = { title: 'FOUND: BONE RELIC +14 DATA', sub: 'Bone Ruins, Vesskar', until: 1e9 };
  } else if (name === 'starmap') {
    state.scene = 'starmap';
    state.worldIndex = 1; // Thale, choosing the jump to Ossuary Prime
    state.fuel = 52;
    state.ore = 35;
    state.data = 71;
    state.hull = 88;
    state.vanePercent = 47;
    selected = 2;
  } else if (name === 'pressure') {
    state.scene = 'surface';
    state.worldIndex = 2;
    state.fuel = 18;
    state.ore = 35;
    state.data = 96;
    state.hull = 23;
    state.vanePercent = 63;
    state.ownedRefitIds = ['ion-skids'];
    state.scannedSiteIds = ['bone-ruins', 'listening-post', 'buried-antenna', 'glass-reef', 'sunken-choir-bell', 'frozen-relay'];
    surf = createSurface(worldById('ossuary'), 23);
    surf.rover.x = 350;
    surf.rover.y = 600;
    surf.rover.dir = 1;
    surf.roverScale = 1.3;
    surf.cells = [{ x: 170, y: 430, vx: 0, vy: 0, size: 430, spin: 0.9 }];
    surf.stormLeft = 21;
    state.refitOpen = true;
    state.refitStaged = true;
  } else if (name === 'finale') {
    state.scene = 'finale';
    state.worldIndex = 5;
    state.fuel = 24;
    state.ore = 60;
    state.data = 120;
    state.hull = 76;
    state.vanePercent = 88;
    state.log = FINDS_SO_FAR.map((f) => ({ ...f }));
    state.scannedSiteIds = [
      'bone-ruins', 'listening-post', 'buried-antenna', 'glass-reef', 'sunken-choir-bell',
      'frozen-relay', 'ribcage-cathedral', 'marrow-vault', 'pilgrims-cairn',
    ];
    state.earnedFeatIds = ['first-light', 'far-reach', 'choir-heard', 'bone-reader', 'prospector', 'door-knocker'];
    state.featsLog = ['First Light', 'Far Reach', 'Choir Heard', 'Bone Reader', 'Prospector', 'Door Knocker'];
    surf = createSurface(WORLDS[5], 5);
    surf.rover.x = 400;
    surf.rover.y = 655;
    surf.rover.dir = 1;
    surf.roverScale = 1.6;
    surf.cells = [];
    state.banner = { title: 'DECODE COMPLETE — YOU 100% · VANE 88%', sub: 'The Lantern Signal opens the Ninth Door', until: 1e9 };
    state.finaleStaged = true;
  }
  return { state, surf, selected };
}

// Extra assets a staged frame needs before it can be drawn identically.
export function shotAssets(name) {
  const assets = ['assets/rover.png', 'assets/vortex.png'];
  if (name === 'starmap') return WORLDS.map((w) => w.planet);
  if (name === 'cover') assets.push(WORLDS[0].backdrop);
  if (name === 'pressure') assets.push(worldById('ossuary').backdrop);
  if (name === 'finale') assets.push(WORLDS[5].backdrop);
  return assets;
}
