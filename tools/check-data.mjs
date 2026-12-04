// GHOST SIGNAL — data checks (Node, no browser). Verifies the counts the
// title claims, the Door budget, the finale trigger, deterministic fields
// and rover drive. Run: node tools/check-data.mjs
import {
  DATA_BUDGET_BEFORE_DOOR,
  DOOR_DATA_REQUIRED,
  FEATS,
  REFITS,
  SITES,
  WORLDS,
} from '../game/src/campaign.js';
import { newExpedition, scanSite } from '../game/src/state.js';
import { buildField, driveRover, newRover } from '../game/src/surface.js';

let pass = 0;
let fail = 0;
function check(name, ok, detail = '') {
  if (ok) { pass++; console.log(`PASS ${name}`); }
  else { fail++; console.log(`FAIL ${name} ${detail}`); }
}

check('6 worlds', WORLDS.length === 6, `got ${WORLDS.length}`);
check('14 sites', SITES.length === 14, `got ${SITES.length}`);
check('9 refits', REFITS.length === 9, `got ${REFITS.length}`);
check('12 feats', FEATS.length === 12, `got ${FEATS.length}`);

const ids = SITES.map((s) => s.id);
check('site ids unique', new Set(ids).size === ids.length);

const refitIds = REFITS.map((r) => r.id);
check('refit ids unique', new Set(refitIds).size === refitIds.length);

check(
  `DATA budget before Door ${DATA_BUDGET_BEFORE_DOOR} >= ${DOOR_DATA_REQUIRED}`,
  DATA_BUDGET_BEFORE_DOOR >= DOOR_DATA_REQUIRED,
);

// Every world reachable: route fuel total vs start fuel + per-site salvage.
const routeTotal = WORLDS.reduce((s, w) => s + w.routeFuel, 0);
const salvage = (SITES.length - 1) * 6;
check(
  `fuel budget: start 100 + salvage ${salvage} >= routes ${routeTotal}`,
  100 + salvage >= routeTotal,
  `100 + ${salvage} vs ${routeTotal}`,
);

// Scanning the Door ends the expedition.
const exp = newExpedition(7);
for (const s of SITES) {
  if (s.id === 'door') continue;
  scanSite(exp, s.id);
}
check('door opens at 120 DATA', exp.data >= DOOR_DATA_REQUIRED, `data ${exp.data}`);
const doorEntry = scanSite(exp, 'door');
check('scanning the Door ends the expedition', exp.screen === 'ending' && doorEntry !== null);
check('all 14 sites scanned at the end', Object.keys(exp.scanned).length === 14);
check('completionist feat earned', !!exp.feats['completionist']);
check('home-again feat earned', !!exp.feats['home-again']);

// Deterministic field generation.
const f1 = buildField('ossuary', 7);
const f2 = buildField('ossuary', 7);
check(
  'field generation deterministic',
  JSON.stringify(f1) === JSON.stringify(f2),
);
const f3 = buildField('ossuary', 8);
check('different seed, different field', JSON.stringify(f1) !== JSON.stringify(f3));

// Rover drives under power.
const rover = newRover();
const startX = rover.x;
const keys = new Set(['ArrowUp']);
const expDrive = newExpedition(7);
for (let i = 0; i < 60; i++) driveRover(rover, keys, expDrive, 1 / 60);
const moved = Math.hypot(rover.x - startX, rover.y - (560 - 70));
check('rover drives under power', moved > 50, `moved ${moved.toFixed(1)}px in 1s`);

// Refit economy: tier gating and exact debit.
const expBuy = newExpedition(7);
expBuy.ore = 200;
const { buyRefit } = await import('../game/src/state.js');
check('tier 2 locked before tier 1', buyRefit(expBuy, 'plasma-keel') === false);
check('tier 1 buys', buyRefit(expBuy, 'ion-skids') === true && expBuy.ore === 160);
check('tier 2 buys after tier 1', buyRefit(expBuy, 'plasma-keel') === true && expBuy.ore === 80);

console.log(`\n${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);
