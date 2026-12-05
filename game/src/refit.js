// GHOST SIGNAL — the Refit Bay: nine refit cards in three lines of three
// tiers, with FITTED / BUY / LOCKED states, current rover stats, and the ORE
// balance. Buying one changes how the rover drives, scans, and weathers storms.

import { refitState, statsOf } from './state.js';
import { REFITS } from './campaign.js';
import {
  drawBanner, drawFooter, drawHud, drawObjective, drawRaceBars,
  panel, text,
} from './render.js';

const CARD_W = 300;
const CARD_H = 132;
const CARD_X = [40, 380, 720];
const CARD_Y = [150, 300, 450];

export function refitCardAt(x, y) {
  for (let i = 0; i < REFITS.length; i++) {
    const col = i % 3;
    const row = Math.floor(i / 3);
    const cx = CARD_X[col];
    const cy = CARD_Y[row];
    if (x >= cx && x <= cx + CARD_W && y >= cy && y <= cy + CARD_H) return REFITS[i].id;
  }
  return null;
}

export function drawRefit(ctx, state) {
  const g = ctx.createLinearGradient(0, 0, 0, 800);
  g.addColorStop(0, '#0a0a20');
  g.addColorStop(1, '#171733');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 1280, 800);
  text(ctx, 'REFIT BAY — DSV LANTERN', 40, 100, 26, '#ffcf3f');
  text(ctx, 'Spend ORE to rebuild the rover. Tier 2 needs tier 1 fitted; tier 3 needs tier 2.', 40, 126, 14, 'rgba(255,255,255,0.7)', 'left', 'normal');
  text(ctx, `ORE BALANCE: ${state.ore}`, 1060, 100, 18, '#ffb347', 'left', 'bold');

  const lines = ['DRIVE', 'SURVEY', 'SHIELD'];
  for (let row = 0; row < 3; row++) {
    text(ctx, `${lines[row]} LINE`, CARD_X[0], CARD_Y[row] - 12, 13, '#ffcf3f');
    for (let col = 0; col < 3; col++) {
      const refit = REFITS[row * 3 + col];
      const st = refitState(state, refit);
      const cx = CARD_X[col];
      const cy = CARD_Y[row];
      const fitted = st === 'FITTED';
      const locked = st === 'LOCKED';
      panel(ctx, cx, cy, CARD_W, CARD_H,
        fitted ? 'rgba(20,80,40,0.85)' : locked ? 'rgba(255,255,255,0.05)' : 'rgba(8,10,24,0.88)',
        fitted ? '#37d67a' : locked ? 'rgba(255,255,255,0.15)' : 'rgba(255,255,255,0.25)');
      text(ctx, `TIER ${refit.tier}`, cx + 16, cy + 26, 11, 'rgba(255,255,255,0.6)');
      text(ctx, refit.name, cx + 16, cy + 52, 19, fitted ? '#7dffa8' : locked ? 'rgba(255,255,255,0.45)' : '#ffffff');
      text(ctx, refit.effect, cx + 16, cy + 76, 12, locked ? 'rgba(255,255,255,0.4)' : '#cfd6ff', 'left', 'normal');
      const stateLabel = fitted ? '✓ FITTED' : locked ? 'LOCKED — FIT TIER ' + (refit.tier - 1) + ' FIRST' : st === 'BUY' ? `BUY — ${refit.cost} ORE` : `NEED ${refit.cost} ORE`;
      text(ctx, stateLabel, cx + 16, cy + 106, 14, fitted ? '#7dffa8' : locked ? '#ff7a6a' : st === 'BUY' ? '#ffcf3f' : 'rgba(255,255,255,0.55)');
    }
  }

  // current rover stats, so a purchase visibly changes something
  const s = statsOf(state);
  panel(ctx, 1060, 180, 200, 380, 'rgba(8,10,24,0.88)');
  text(ctx, 'ROVER STATS', 1076, 210, 14, '#ffcf3f');
  const rows = [
    ['Top speed', `${s.topSpeed} px/s`],
    ['Handling', `${s.handling}%`],
    ['Scan time', `${s.scanSeconds}s`],
    ['Scan ring', `${s.scanRing} px`],
    ['Storm hit', `−${s.stormDamage} hull`],
    ['Storm clock', `${s.stormClock}% rate`],
    ['Refits fitted', `${state.refits.size}/9`],
  ];
  let y = 240;
  for (const [label, value] of rows) {
    text(ctx, label, 1076, y, 12, 'rgba(255,255,255,0.65)', 'left', 'normal');
    text(ctx, value, 1244, y, 12, '#ffffff', 'right', 'bold');
    y += 28;
  }
  ctx.fillStyle = 'rgba(255,255,255,0.25)';
  ctx.fillRect(1076, y + 4, 168, 1);
  text(ctx, 'A fitted line changes', 1076, y + 30, 12, 'rgba(255,255,255,0.6)', 'left', 'normal');
  text(ctx, 'the next drive, the', 1076, y + 50, 12, 'rgba(255,255,255,0.6)', 'left', 'normal');
  text(ctx, 'next scan, the next', 1076, y + 70, 12, 'rgba(255,255,255,0.6)', 'left', 'normal');
  text(ctx, 'storm you survive.', 1076, y + 90, 12, 'rgba(255,255,255,0.6)', 'left', 'normal');

  drawHud(ctx, state);
  drawRaceBars(ctx, state, 16, 730, 560);
  drawObjective(ctx, state);
  drawFooter(ctx, state);
  drawBanner(ctx, state);
}
