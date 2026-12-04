// GHOST SIGNAL — staged screenshot scenes. `?shot=<name>&seed=7` builds a
// mid-expedition state from the game's own primitives (real worlds, real
// refits, real surfaces, real log entries) and hands the renderer a moment
// worth judging. Nothing here is composited or borrowed: every frame is the
// game itself, at a ledger set to that moment.

import { DOOR_DATA_REQUIRED, SITES, WORLDS } from './campaign.js';
import { newExpedition, scanSite } from './state.js';
import { buildField, newRover } from './surface.js';

// The four shots, in dossier order (first by name is the cover).
export const SHOTS = [
  { name: 'cover', worldId: 'ossuary', screen: 'surface' },
  { name: 'starmap', worldId: null, screen: 'chart' },
  { name: 'refit', worldId: null, screen: 'refit' },
  { name: 'finale', worldId: 'ninth-door', screen: 'surface' },
];

// Bank a site into the log without touching the rover.
function bankSite(exp, siteId) {
  const site = SITES.find((s) => s.id === siteId);
  if (!site || exp.scanned[siteId]) return;
  exp.scanned[siteId] = true;
  exp.log.push({
    siteId: site.id,
    siteName: site.name,
    worldName: site.worldName,
    find: site.find,
    flavor: site.flavor,
    data: site.data,
    ore: site.ore,
  });
  exp.data += site.data;
  exp.ore += site.ore;
}

// Cover: rover mid-scan in the Vault of Hours ring on Ossuary Prime, HUD
// figures up, storm bar climbing, objective banner, log with named finds.
function stageCover(exp) {
  exp.screen = 'surface';
  exp.worldId = 'ossuary';
  // Five finds banked: Vesskar (2) + Thale (3) = 68 DATA, 70 ORE. The Vault
  // of Hours is NOT banked: the rover is mid-scan inside its ring, which is
  // the cover's moment — so the objective reads "scan VAULT OF HOURS".
  bankSite(exp, 'dune-bells');
  bankSite(exp, 'glass-flats');
  bankSite(exp, 'sunken-choir');
  bankSite(exp, 'tide-vault');
  bankSite(exp, 'kelp-cathedral');
  exp.fuel = 62;
  exp.hull = 88;
  exp.storm = 46;
  exp.vane = 61;
  const field = buildField('ossuary', exp.seed);
  const rover = newRover();
  const vault = field.sites.find((s) => s.id === 'vault-hours');
  rover.x = vault.x + 18;
  rover.y = vault.y + 10;
  rover.angle = -0.6;
  rover.scanning = 'vault-hours';
  rover.scan = 0.55;
  return { field, rover };
}

// Star chart: 3 of 6 worlds surveyed, Kite's Hollow selected, race bars live.
function stageStarmap(exp) {
  exp.screen = 'chart';
  exp.selectedWorldId = 'kites-hollow';
  // Eight finds banked: Vesskar + Thale + Ossuary fully surveyed = 112 DATA, 114 ORE.
  for (const id of ['dune-bells', 'glass-flats', 'sunken-choir', 'tide-vault', 'kelp-cathedral', 'vault-hours', 'marrow-spire', 'white-choir']) {
    bankSite(exp, id);
  }
  exp.fuel = 74;
  exp.hull = 91;
  exp.vane = 71;
  return { field: null, rover: null };
}

// Refit Bay: 3 fitted, 3 ready to buy, 3 locked, ORE 114 in the HUD.
function stageRefit(exp) {
  exp.screen = 'refit';
  // Eight finds banked (same ledger as the chart shot): 112 DATA, 114 ORE —
  // enough for every tier-2 refit (80 / 90 / 75), not yet for tier 3.
  for (const id of ['dune-bells', 'glass-flats', 'sunken-choir', 'tide-vault', 'kelp-cathedral', 'vault-hours', 'marrow-spire', 'white-choir']) {
    bankSite(exp, id);
  }
  exp.refits = { 'ion-skids': true, 'wideband-ear': true, 'ablative-veil': true };
  exp.fuel = 58;
  exp.hull = 94;
  exp.vane = 52;
  return { field: null, rover: null };
}

// Finale: the Ninth Door at storm 83%, the Door open, log nearly complete.
function stageFinale(exp) {
  exp.screen = 'surface';
  exp.worldId = 'ninth-door';
  for (const site of SITES) {
    if (site.id !== 'door') bankSite(exp, site.id);
  }
  // Thirteen finds banked: 188 DATA (the Door's 120 lock, cleared) and 192 ORE.
  exp.fuel = 41;
  exp.hull = 76;
  exp.storm = 83;
  exp.vane = 88;
  exp.feats = {
    'first-landing': true, 'full-survey': true, 'storm-rider': true,
    'ore-baron': true, 'ghost-listener': true, 'doorward': true,
    'refit-rookie': true, 'untouched': true,
  };
  const field = buildField('ninth-door', exp.seed);
  const rover = newRover();
  const door = field.sites.find((s) => s.id === 'door');
  rover.x = door.x - 30;
  rover.y = door.y + 40;
  rover.angle = -1.1;
  rover.scanning = 'door';
  rover.scan = 0.8;
  return { field, rover };
}

const STAGERS = { cover: stageCover, starmap: stageStarmap, refit: stageRefit, finale: stageFinale };

// Build the staged state for a shot name. Returns { exp, field, rover }.
export function stageShot(name, seed) {
  const exp = newExpedition(seed);
  exp.screen = 'title';
  const stager = STAGERS[name];
  if (!stager) return { exp, field: null, rover: null };
  const { field, rover } = stager(exp);
  return { exp, field, rover };
}

// The query string of one shot, for shots.json.
export function shotQuery(name, seed) {
  return `?shot=${name}&seed=${seed}`;
}

export function isShotName(name) {
  return name in STAGERS;
}
