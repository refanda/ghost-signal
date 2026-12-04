// GHOST SIGNAL — the Refit Bay. Nine refit cards in three lines (Drive /
// Survey / Shield, three tiers each), live ship stats, and the buy flow.
// Tier 2 opens only after tier 1 of its line is fitted; tier 3 after tier 2.

import { REFITS } from './campaign.js';
import { buyRefit, refitAvailable, refitOwned, shipStats } from './state.js';

export const REFIT_LINES = ['Drive', 'Survey', 'Shield'];

// Card layout: three rows (one per line), three cards a row.
export function refitCardRect(lineIndex, tierIndex) {
  return {
    x: 90 + tierIndex * 400,
    y: 250 + lineIndex * 130,
    w: 370,
    h: 112,
  };
}

export function refitAtPoint(exp, x, y) {
  for (let li = 0; li < REFIT_LINES.length; li++) {
    for (let ti = 0; ti < 3; ti++) {
      const r = refitCardRect(li, ti);
      if (x >= r.x && x <= r.x + r.w && y >= r.y && y <= r.y + r.h) {
        return REFITS.find((f) => f.line === REFIT_LINES[li] && f.tier === ti + 1);
      }
    }
  }
  return null;
}

// Card state for rendering and clicks.
export function refitCardState(exp, refit) {
  if (refitOwned(exp, refit.id)) return 'FITTED';
  const prev = REFITS.find((r) => r.line === refit.line && r.tier === refit.tier - 1);
  if (prev && !refitOwned(exp, prev.id)) return 'LOCKED';
  if (exp.ore < refit.cost) return 'NEED ORE';
  return 'BUY';
}

export function tryBuyRefit(exp, refitId) {
  return buyRefit(exp, refitId);
}

// Live ship stats as display lines for the bay's stats panel.
export function shipStatLines(exp) {
  const s = shipStats(exp);
  return [
    `ROVER SPEED  ×${s.speed.toFixed(2)}`,
    `HANDLING  ×${s.handling.toFixed(2)}`,
    `SCAN SPEED  ×${s.scan.toFixed(2)}`,
    `SCAN RING  ×${s.ring.toFixed(2)}`,
    `HULL SHIELD  ×${s.shield.toFixed(2)}`,
    `STORM CLOCK  ×${s.storm.toFixed(2)}`,
  ];
}

export function refitCounts(exp) {
  const fitted = REFITS.filter((r) => refitOwned(exp, r.id)).length;
  const buyable = REFITS.filter((r) => refitAvailable(exp, r)).length;
  const locked = REFITS.length - fitted - buyable;
  return { fitted, buyable, locked };
}
