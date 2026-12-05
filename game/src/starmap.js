// GHOST SIGNAL — the star chart: six worlds on dashed routes with FUEL costs,
// a selected-world panel with its sites and rewards, and the JUMP button.
// This is where a route becomes a decision.

import { sitesOfWorld, worldOf } from './state.js';
import { WORLDS, jumpCost, mulberry32 } from './campaign.js';
import {
  drawBanner, drawFooter, drawHud, drawLogPanel, drawObjective,
  drawPlanet, drawRaceBars, panel, text, wrapText,
} from './render.js';

const PLANET_POS = [
  { x: 140, y: 330 }, { x: 300, y: 210 }, { x: 470, y: 330 },
  { x: 640, y: 200 }, { x: 800, y: 320 }, { x: 900, y: 190 },
];

export function planetAt(x, y) {
  for (let i = 0; i < PLANET_POS.length; i++) {
    const p = PLANET_POS[i];
    if (Math.hypot(x - p.x, y - p.y) < 62) return i;
  }
  return -1;
}

export function jumpButtonRect() {
  return { x: 1000, y: 384, w: 264, h: 52 };
}

export function drawStarmap(ctx, state) {
  // deep-space backdrop
  const g = ctx.createLinearGradient(0, 0, 0, 800);
  g.addColorStop(0, '#04041a');
  g.addColorStop(1, '#0d0d33');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 1280, 800);
  const rng = mulberry32(7777);
  for (let i = 0; i < 180; i++) {
    const s = rng();
    ctx.fillStyle = `rgba(255,255,255,${0.25 + s * 0.65})`;
    ctx.fillRect(rng() * 1280, 60 + rng() * 560, s > 0.85 ? 3 : 2, s > 0.85 ? 3 : 2);
  }
  text(ctx, 'STAR CHART — THE PALE REACH', 40, 130, 26, '#ffcf3f');
  text(ctx, 'Pick a world. Every jump burns FUEL.', 40, 158, 14, 'rgba(255,255,255,0.7)', 'left', 'normal');

  // dashed routes with the leg cost on each
  ctx.strokeStyle = 'rgba(255,255,255,0.35)';
  ctx.lineWidth = 2;
  ctx.setLineDash([8, 8]);
  for (let i = 0; i < PLANET_POS.length - 1; i++) {
    const a = PLANET_POS[i];
    const b = PLANET_POS[i + 1];
    ctx.beginPath();
    ctx.moveTo(a.x, a.y);
    ctx.lineTo(b.x, b.y);
    ctx.stroke();
    const mx = (a.x + b.x) / 2;
    const my = (a.y + b.y) / 2;
    ctx.fillStyle = '#04041a';
    ctx.beginPath();
    ctx.arc(mx, my - 8, 22, 0, Math.PI * 2);
    ctx.fill();
    text(ctx, `${[14, 18, 16, 20, 25][i]} FUEL`, mx, my - 2, 13, '#7dd8ff', 'center');
  }
  ctx.setLineDash([]);

  // the six worlds as distinct coloured planets
  for (let i = 0; i < WORLDS.length; i++) {
    const p = PLANET_POS[i];
    const r = i === 5 ? 66 : 52;
    drawPlanet(ctx, p.x, p.y, r, WORLDS[i], state.selectedWorld === i);
    if (i === state.worldIndex) {
      text(ctx, '◉ YOU ARE HERE', p.x, p.y + r + 66, 12, '#7dffa8', 'center');
    }
  }

  // selected-world panel (right column, top): name, flavour, its sites +
  // rewards, jump cost. The log sits below it; the JUMP button between them.
  const sel = WORLDS[state.selectedWorld];
  panel(ctx, 1000, 64, 264, 310, 'rgba(8,10,24,0.88)');
  text(ctx, sel.name.toUpperCase(), 1016, 96, 20, '#ffcf3f');
  text(ctx, sel.kind, 1016, 118, 13, 'rgba(255,255,255,0.7)', 'left', 'normal');
  ctx.font = 'normal 12px monospace';
  const flavourLines = wrapText(ctx, sel.flavour, 232);
  let fy = 140;
  for (const line of flavourLines) {
    text(ctx, line, 1016, fy, 12, '#ffffff', 'left', 'normal');
    fy += 16;
  }
  ctx.fillStyle = 'rgba(255,255,255,0.25)';
  ctx.fillRect(1016, 172, 232, 1);
  text(ctx, 'SURVEY SITES', 1016, 196, 13, '#ffcf3f');
  let y = 220;
  for (const site of sitesOfWorld(state.selectedWorld)) {
    const done = state.scanned.has(site.id);
    text(ctx, `${done ? '✓' : '○'} ${site.name}`, 1016, y, 13, done ? '#7dffa8' : '#ffffff', 'left', 'bold');
    text(ctx, site.door ? "The Signal's Source — 120 DATA" : `${site.find} · +${site.data}/+${site.ore}`, 1016, y + 17, 11, 'rgba(255,255,255,0.65)', 'left', 'normal');
    y += 42;
  }
  const cost = jumpCost(state.worldIndex, state.selectedWorld);
  text(ctx, state.selectedWorld === state.worldIndex
    ? 'You are here — no jump needed.'
    : `JUMP COST: ${cost} FUEL · HOLD ${Math.floor(state.fuel)}`, 1016, 352, 13, '#7dd8ff', 'left', 'bold');

  // JUMP button
  const btn = jumpButtonRect();
  const canJump = state.selectedWorld !== state.worldIndex && state.fuel >= cost;
  panel(ctx, btn.x, btn.y, btn.w, btn.h, canJump ? '#1d5c2e' : 'rgba(255,255,255,0.10)', canJump ? '#37d67a' : 'rgba(255,255,255,0.25)');
  text(ctx, state.selectedWorld === state.worldIndex ? 'CURRENT WORLD' : `JUMP — ${cost} FUEL`, btn.x + btn.w / 2, btn.y + 33, 18, canJump ? '#ffffff' : 'rgba(255,255,255,0.5)', 'center');

  drawHud(ctx, state);
  drawLogPanel(ctx, state, 3, 1000, 448, 264, 192);
  drawRaceBars(ctx, state, 16, 730, 560);
  drawObjective(ctx, state);
  drawFooter(ctx, state);
  drawBanner(ctx, state);
  void worldOf;
}
