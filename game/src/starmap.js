// GHOST SIGNAL — the Pale Reach star chart. World positions on the chart,
// route lines between them, the decode-race bars (you vs Capt. Sable Vane),
// and chart input: pick a world, jump, land. The chart is the campaign's
// decision screen: every jump costs FUEL, every world a commitment.

import { WORLDS, doorOpen } from './campaign.js';
import { canJump, worldsSurveyed } from './state.js';

// Fixed chart positions (canvas 1280x800; chart panel on the left).
export const CHART_WORLDS = [
  { id: 'vesskar', x: 210, y: 300 },
  { id: 'thale', x: 330, y: 470 },
  { id: 'ossuary', x: 470, y: 250 },
  { id: 'kites-hollow', x: 600, y: 470 },
  { id: 'emberfall', x: 720, y: 280 },
  { id: 'ninth-door', x: 860, y: 390 },
];

// Routes in expedition order: each world connects to the next.
export const CHART_ROUTES = [
  ['vesskar', 'thale'],
  ['thale', 'ossuary'],
  ['ossuary', 'kites-hollow'],
  ['kites-hollow', 'emberfall'],
  ['emberfall', 'ninth-door'],
];

export function chartPos(worldId) {
  return CHART_WORLDS.find((w) => w.id === worldId);
}

// Your decode percent: DATA banked against the Door's 120 lock.
export function yourDecode(exp) {
  return Math.min(100, (exp.data / 120) * 100);
}

// The world under a mouse click on the chart, or null.
export function worldAtPoint(x, y) {
  for (const w of CHART_WORLDS) {
    if (Math.hypot(x - w.x, y - w.y) < 34) return w.id;
  }
  return null;
}

// One-line status for a world on the chart.
export function worldStatus(exp, worldId) {
  const world = WORLDS.find((w) => w.id === worldId);
  if (world.locked && !doorOpen(exp.data)) return 'LOCKED — needs 120 DATA';
  const done = world.sites.filter((s) => exp.scanned[s.id]).length;
  if (done === world.sites.length) return 'SURVEYED ✓';
  if (done > 0) return `${done}/${world.sites.length} sites surveyed`;
  return `${world.sites.length} sites · ${world.routeFuel} FUEL to jump`;
}

// Chart summary lines for the side panel.
export function chartSummary(exp) {
  return [
    `${worldsSurveyed(exp)} / ${WORLDS.length} worlds fully surveyed`,
    `${Object.keys(exp.scanned).length} / 14 sites scanned`,
    `${exp.data} DATA · ${exp.ore} ORE · ${exp.fuel} FUEL`,
    `Vane decodes at ${exp.vane.toFixed(0)}% — you at ${yourDecode(exp).toFixed(0)}%`,
  ];
}

export function jumpLabel(exp, worldId) {
  if (!canJump(exp, worldId)) {
    const world = WORLDS.find((w) => w.id === worldId);
    if (world.locked && !doorOpen(exp.data)) return 'THE DOOR IS SEALED — 120 DATA';
    return 'NOT ENOUGH FUEL';
  }
  return `JUMP — ${WORLDS.find((w) => w.id === worldId).routeFuel} FUEL`;
}
