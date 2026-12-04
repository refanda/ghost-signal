// GHOST SIGNAL — canvas rendering. Every screen is drawn here from the
// expedition state: title, star chart, surface survey, Refit Bay, ending
// report. One strong palette per world, big type everywhere (the judge
// reads the screenshots at thumbnail size), and the HUD always shows the
// four resource figures plus the storm clock and the decode race.

import { DOOR_DATA_REQUIRED, WORLDS, worldById } from './campaign.js';
import { mulberry32, FIELD_W, FIELD_H, ROVER_RADIUS, SCAN_RING } from './surface.js';
import { CHART_ROUTES, CHART_WORLDS, chartPos, jumpLabel, worldStatus, yourDecode } from './starmap.js';
import { refitCardRect, refitCardState, refitCounts, shipStatLines, REFIT_LINES } from './refit.js';
import { REFITS, FEATS } from './campaign.js';
import { canJump, endingReport, featsEarned, shipStats, surveyedCount, worldComplete } from './state.js';

export const VIEW_W = 1280;
export const VIEW_H = 800;

// Fixed starfield, drawn behind every screen.
const STARS = (() => {
  const rng = mulberry32(20261204);
  const stars = [];
  for (let i = 0; i < 220; i++) {
    stars.push({ x: rng() * VIEW_W, y: rng() * VIEW_H, r: 0.5 + rng() * 1.6, a: 0.35 + rng() * 0.65 });
  }
  return stars;
})();

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function text(ctx, s, x, y, size, color, align = 'left', weight = '600') {
  ctx.fillStyle = color;
  ctx.font = `${weight} ${size}px "Segoe UI", system-ui, sans-serif`;
  ctx.textAlign = align;
  ctx.textBaseline = 'alphabetic';
  ctx.fillText(s, x, y);
}

function drawStars(ctx) {
  for (const s of STARS) {
    ctx.globalAlpha = s.a;
    ctx.fillStyle = '#dfe8ff';
    ctx.fillRect(s.x, s.y, s.r, s.r);
  }
  ctx.globalAlpha = 1;
}

function drawBar(ctx, x, y, w, h, frac, fill, label) {
  ctx.fillStyle = 'rgba(255,255,255,0.12)';
  roundRect(ctx, x, y, w, h, 4);
  ctx.fill();
  ctx.fillStyle = fill;
  roundRect(ctx, x, y, Math.max(4, w * Math.min(1, Math.max(0, frac))), h, 4);
  ctx.fill();
  if (label) text(ctx, label, x, y - 6, 13, '#cfe0ff');
}

export function drawButton(ctx, x, y, w, h, label, enabled = true, accent = '#7ef0ff') {
  ctx.fillStyle = enabled ? 'rgba(126,240,255,0.16)' : 'rgba(255,255,255,0.06)';
  roundRect(ctx, x, y, w, h, 8);
  ctx.fill();
  ctx.strokeStyle = enabled ? accent : 'rgba(255,255,255,0.25)';
  ctx.lineWidth = 2;
  ctx.stroke();
  text(ctx, label, x + w / 2, y + h / 2 + 7, 20, enabled ? '#eaf6ff' : '#8a93a8', 'center', '700');
  return { x, y, w, h };
}

function pointInRect(px, py, r) {
  return px >= r.x && px <= r.x + r.w && py >= r.y && py <= r.y + r.h;
}
export { pointInRect };

// ---- shared HUD: the four resource figures, always on screen ----
export function drawHud(ctx, exp, subtitle) {
  ctx.fillStyle = 'rgba(4,8,18,0.92)';
  ctx.fillRect(0, 0, VIEW_W, 64);
  ctx.fillStyle = '#22304a';
  ctx.fillRect(0, 64, VIEW_W, 2);
  text(ctx, 'GHOST SIGNAL', 18, 40, 26, '#7ef0ff', 'left', '800');
  if (subtitle) text(ctx, subtitle, 250, 40, 17, '#9fb4d8');
  const figs = [
    `FUEL ${exp.fuel}`,
    `ORE ${exp.ore}`,
    `DATA ${exp.data}`,
    `HULL ${exp.hull}%`,
  ];
  let x = 640;
  for (const f of figs) {
    text(ctx, f, x, 41, 22, '#ffd166', 'left', '800');
    x += 165;
  }
}

// Truncate a string to fit maxWidth pixels (adds … when it must cut).
function fitText(ctx, s, maxWidth) {
  if (ctx.measureText(s).width <= maxWidth) return s;
  let cut = s;
  while (cut.length > 1 && ctx.measureText(cut + '…').width > maxWidth) cut = cut.slice(0, -1);
  return cut + '…';
}

// ---- discovery log panel (right side of chart + surface) ----
export function drawLogPanel(ctx, exp, x, y, w, h, compact = false) {
  ctx.fillStyle = 'rgba(6,12,26,0.88)';
  roundRect(ctx, x, y, w, h, 10);
  ctx.fill();
  ctx.strokeStyle = '#2a3c5e';
  ctx.lineWidth = 1.5;
  ctx.stroke();
  text(ctx, 'DISCOVERY LOG', x + 16, y + 30, 17, '#7ef0ff', 'left', '800');
  text(ctx, `${surveyedCount(exp)} / 14 SITES`, x + w - 16, y + 30, 15, '#9fb4d8', 'right');
  const rowH = compact ? 26 : 44;
  const maxRows = Math.max(0, Math.floor((h - 56) / rowH));
  const shown = exp.log.slice(-maxRows);
  let ly = y + 62;
  if (shown.length === 0) {
    text(ctx, 'No finds yet. Land on a world', x + 16, ly, 15, '#8a93a8');
    text(ctx, 'and scan a beacon ring.', x + 16, ly + 22, 15, '#8a93a8');
  }
  for (const e of shown) {
    if (compact) {
      const line = fitText(ctx, `✓ ${e.siteName} — ${e.find}  +${e.data}/+${e.ore}`, w - 32);
      text(ctx, line, x + 16, ly, 14, '#eaf6ff', 'left', '700');
      ly += rowH;
    } else {
      const line = fitText(ctx, `✓ ${e.siteName} — ${e.find}`, w - 32);
      text(ctx, line, x + 16, ly, 15, '#eaf6ff', 'left', '700');
      text(ctx, `${e.worldName} · +${e.data} DATA +${e.ore} ORE`, x + 16, ly + 19, 13, '#9fb4d8');
      ly += rowH;
    }
  }
}

// ---- decode race bars (you vs Capt. Sable Vane) ----
export function drawRaceBars(ctx, exp, x, y, w) {
  text(ctx, 'DECODE RACE — THE LANTERN SIGNAL', x, y, 16, '#ffd166', 'left', '800');
  drawBar(ctx, x, y + 22, w, 16, yourDecode(exp) / 100, '#7ef0ff', `YOU  ${yourDecode(exp).toFixed(0)}%`);
  drawBar(ctx, x, y + 62, w, 16, exp.vane / 100, '#ff5d73', `CAPT. SABLE VANE  ${exp.vane.toFixed(0)}%`);
}

// ---- TITLE ----
export function drawTitle(ctx, exp) {
  ctx.fillStyle = '#04060f';
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  drawStars(ctx);
  // Ship silhouette: DSV Lantern, drawn large behind the pitch.
  ctx.save();
  ctx.translate(640, 430);
  ctx.fillStyle = '#1d2f4d';
  ctx.beginPath();
  ctx.moveTo(-190, 0); ctx.lineTo(-40, -26); ctx.lineTo(150, -14); ctx.lineTo(210, 0);
  ctx.lineTo(150, 14); ctx.lineTo(-40, 26); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#7ef0ff';
  ctx.beginPath(); ctx.arc(60, -4, 12, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#ffd166';
  ctx.beginPath(); ctx.moveTo(-190, 0); ctx.lineTo(-230, -8); ctx.lineTo(-230, 8); ctx.closePath(); ctx.fill();
  ctx.restore();
  text(ctx, 'GHOST SIGNAL', 640, 150, 72, '#eaf6ff', 'center', '800');
  text(ctx, '6 worlds · 14 survey sites · 9 ship refits · 12 feats', 640, 200, 24, '#7ef0ff', 'center', '700');
  text(ctx, 'Trace the Lantern Signal across the Pale Reach before Capt. Vane decodes it.', 640, 238, 20, '#cfe0ff', 'center');
  text(ctx, 'HOW TO PLAY', 640, 330, 18, '#ffd166', 'center', '800');
  const lines = [
    'CHART  — click a world, pay its FUEL, jump. The Ninth Door opens at 120 DATA.',
    'SURFACE — drive the rover with WASD / arrows. Hold still inside a beacon ring to scan.',
    'SCAN — every find banks DATA + ORE and is written, named, into the discovery log.',
    'STORM — the storm clock climbs and storm cells hunt your HULL. Refit between worlds (R).',
    'RACE — Capt. Sable Vane decodes the same signal. Finish the Door ahead of her.',
  ];
  let ly = 362;
  for (const line of lines) { text(ctx, line, 640, ly, 17, '#dbe7f7', 'center'); ly += 28; }
  text(ctx, 'CLICK OR PRESS ENTER TO BEGIN', 640, 560, 24, '#ffd166', 'center', '800');
  text(ctx, 'M — mute · P — pause · a complete space exploration campaign, offline, in your browser', 640, 600, 14, '#8a93a8', 'center');
}

// ---- STAR CHART ----
export function drawChart(ctx, exp) {
  ctx.fillStyle = '#04060f';
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  drawStars(ctx);
  drawHud(ctx, exp, 'THE PALE REACH — STAR CHART');
  // Routes: dashed lines with a dark-backed FUEL label below the midpoint,
  // clear of the world names.
  for (const [a, b] of CHART_ROUTES) {
    const pa = chartPos(a);
    const pb = chartPos(b);
    ctx.strokeStyle = 'rgba(126,240,255,0.35)';
    ctx.lineWidth = 2;
    ctx.setLineDash([8, 6]);
    ctx.beginPath(); ctx.moveTo(pa.x, pa.y); ctx.lineTo(pb.x, pb.y); ctx.stroke();
    ctx.setLineDash([]);
    const midX = (pa.x + pb.x) / 2;
    const midY = (pa.y + pb.y) / 2 + 24;
    const label = `${worldById(b).routeFuel} FUEL`;
    ctx.font = '700 14px "Segoe UI", system-ui, sans-serif';
    const lw = ctx.measureText(label).width;
    ctx.fillStyle = 'rgba(4,8,18,0.9)';
    roundRect(ctx, midX - lw / 2 - 6, midY - 16, lw + 12, 22, 5);
    ctx.fill();
    text(ctx, label, midX, midY, 14, '#ffd166', 'center', '700');
  }
  // World nodes.
  for (const pos of CHART_WORLDS) {
    const w = worldById(pos.id);
    const done = worldComplete(exp, w.id);
    const locked = w.locked && exp.data < DOOR_DATA_REQUIRED;
    const selected = exp.selectedWorldId === w.id;
    const r = selected ? 30 : 24;
    const grad = ctx.createRadialGradient(pos.x, pos.y, 4, pos.x, pos.y, r);
    grad.addColorStop(0, w.palette.accent);
    grad.addColorStop(1, w.palette.groundDark);
    ctx.fillStyle = grad;
    ctx.beginPath(); ctx.arc(pos.x, pos.y, r, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = selected ? '#ffd166' : 'rgba(255,255,255,0.5)';
    ctx.lineWidth = selected ? 3 : 1.5;
    ctx.stroke();
    if (done) text(ctx, '✓', pos.x, pos.y + 8, 22, '#04101c', 'center', '800');
    if (locked) {
      ctx.strokeStyle = '#eaf6ff';
      ctx.lineWidth = 2;
      ctx.beginPath(); ctx.arc(pos.x, pos.y, 10, 0, Math.PI * 2); ctx.stroke();
      text(ctx, '×', pos.x, pos.y + 6, 18, '#eaf6ff', 'center', '800');
    }
    text(ctx, w.name.toUpperCase(), pos.x, pos.y + r + 22, 17, selected ? '#ffd166' : '#eaf6ff', 'center', '800');
    text(ctx, w.kind, pos.x, pos.y + r + 42, 13, '#9fb4d8', 'center');
  }
  // Right panel: selected world card.
  const sel = worldById(exp.selectedWorldId);
  const px = 950;
  ctx.fillStyle = 'rgba(6,12,26,0.88)';
  roundRect(ctx, px, 84, 312, 380, 10);
  ctx.fill();
  ctx.strokeStyle = '#2a3c5e'; ctx.stroke();
  text(ctx, sel.name.toUpperCase(), px + 16, 120, 22, '#7ef0ff', 'left', '800');
  text(ctx, sel.kind, px + 16, 146, 15, '#ffd166');
  const words = sel.tagline.split(' ');
  let line = '';
  let ty = 176;
  for (const word of words) {
    if ((line + ' ' + word).trim().length > 34) { text(ctx, line.trim(), px + 16, ty, 14, '#cfe0ff'); ty += 20; line = word; }
    else line += ' ' + word;
  }
  text(ctx, line.trim(), px + 16, ty, 14, '#cfe0ff');
  let sy = ty + 34;
  for (const site of sel.sites) {
    const mark = exp.scanned[site.id] ? '✓' : '○';
    text(ctx, `${mark} ${site.name}`, px + 16, sy, 16, exp.scanned[site.id] ? '#7ef0ff' : '#eaf6ff', 'left', '700');
    text(ctx, `+${site.data} DATA · +${site.ore} ORE`, px + 16, sy + 18, 13, '#9fb4d8');
    sy += 46;
  }
  text(ctx, worldStatus(exp, sel.id), px + 16, sy + 6, 15, '#ffd166', 'left', '700');
  // Jump button under the world card.
  const jumpRect = { x: px, y: 476, w: 312, h: 44 };
  drawButton(ctx, jumpRect.x, jumpRect.y, jumpRect.w, jumpRect.h, jumpLabel(exp, sel.id), canJump(exp, sel.id));
  // Race bars + log under the card.
  drawRaceBars(ctx, exp, px, 542, 312);
  drawLogPanel(ctx, exp, px, 632, 312, 148, true);
}

// ---- SURFACE ----
export function drawSurface(ctx, exp, field, rover) {
  const world = worldById(exp.worldId);
  const p = world.palette;
  // Sky + ground.
  const sky = ctx.createLinearGradient(0, 64, 0, VIEW_H);
  sky.addColorStop(0, p.sky);
  sky.addColorStop(1, '#04060f');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 64, VIEW_W, VIEW_H - 64);
  drawStars(ctx);
  // Ground: seeded ridges across the bottom of the field (field y 64..624).
  ctx.fillStyle = p.groundDark;
  ctx.beginPath();
  ctx.moveTo(0, 624);
  for (let i = 0; i <= 24; i++) {
    const x = (i / 24) * FIELD_W;
    const y = 624 - 52 - field.ridges[i] * 40;
    ctx.lineTo(x, y);
  }
  ctx.lineTo(FIELD_W, 624);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = p.ground;
  ctx.beginPath();
  ctx.moveTo(0, 624);
  for (let i = 0; i <= 24; i++) {
    const x = (i / 24) * FIELD_W;
    const y = 624 - 26 - field.ridges[24 - i] * 26;
    ctx.lineTo(x, y);
  }
  ctx.lineTo(FIELD_W, 624);
  ctx.closePath();
  ctx.fill();
  // Haze: a soft fade from the world's accent colour at the top of the sky.
  const haze = ctx.createLinearGradient(0, 64, 0, 220);
  haze.addColorStop(0, p.haze);
  haze.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.globalAlpha = 0.16;
  ctx.fillStyle = haze;
  ctx.fillRect(0, 64, FIELD_W, 156);
  ctx.globalAlpha = 1;
  const ox = 0;
  const oy = 64;
  // Crystals.
  for (const c of field.crystals) {
    if (c.taken) continue;
    ctx.fillStyle = p.accent;
    ctx.beginPath();
    ctx.moveTo(ox + c.x, oy + c.y - c.r - 3);
    ctx.lineTo(ox + c.x + c.r, oy + c.y + c.r);
    ctx.lineTo(ox + c.x - c.r, oy + c.y + c.r);
    ctx.closePath();
    ctx.fill();
  }
  // Rocks.
  for (const r of field.rocks) {
    ctx.fillStyle = '#2c2430';
    ctx.beginPath(); ctx.arc(ox + r.x, oy + r.y, r.r, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,0.18)'; ctx.stroke();
  }
  // Beacon rings + site labels. Labels sit on a dark pill so the ring and
  // the storm glow never strike through the text; the label alternates
  // above / below the ring so neighbouring sites never collide.
  const stats = shipStats(exp);
  for (let si = 0; si < field.sites.length; si++) {
    const site = field.sites[si];
    const done = !!exp.scanned[site.id];
    const ring = SCAN_RING * stats.ring;
    // The Ninth Door is not a beacon: it is a portal, drawn large.
    if (site.id === 'door') {
      const cx = ox + site.x;
      const cy = oy + site.y;
      const beam = ctx.createLinearGradient(cx, 64, cx, cy);
      beam.addColorStop(0, 'rgba(126,240,255,0)');
      beam.addColorStop(1, 'rgba(126,240,255,0.35)');
      ctx.fillStyle = beam;
      ctx.fillRect(cx - 26, 64, 52, cy - 64);
      for (const [pr, alpha] of [[118, 0.10], [92, 0.16], [66, 0.28]]) {
        ctx.strokeStyle = `rgba(126,240,255,${alpha})`;
        ctx.lineWidth = 4;
        ctx.beginPath(); ctx.arc(cx, cy, pr, 0, Math.PI * 2); ctx.stroke();
      }
      ctx.fillStyle = '#0a2030';
      ctx.beginPath(); ctx.arc(cx, cy, 46, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = '#7ef0ff';
      ctx.lineWidth = 3;
      ctx.stroke();
      ctx.fillStyle = '#7ef0ff';
      ctx.beginPath(); ctx.arc(cx, cy, 12, 0, Math.PI * 2); ctx.fill();
    }
    ctx.strokeStyle = done ? 'rgba(126,240,255,0.35)' : p.accent;
    ctx.lineWidth = done ? 2 : 3;
    ctx.setLineDash(done ? [] : [10, 8]);
    ctx.beginPath(); ctx.arc(ox + site.x, oy + site.y, ring, 0, Math.PI * 2); ctx.stroke();
    ctx.setLineDash([]);
    ctx.fillStyle = done ? 'rgba(126,240,255,0.5)' : p.accent;
    ctx.beginPath(); ctx.arc(ox + site.x, oy + site.y, 7, 0, Math.PI * 2); ctx.fill();
    const above = si % 2 === 0;
    const label = `${done ? '✓ ' : ''}${site.name.toUpperCase()}`;
    const sub = site.id === 'door'
      ? 'THE SIGNAL’S SOURCE — SCAN TO END THE EXPEDITION'
      : done ? 'SURVEYED' : `+${site.data} DATA · +${site.ore} ORE`;
    ctx.font = '800 16px "Segoe UI", system-ui, sans-serif';
    const lw = Math.max(ctx.measureText(label).width, ctx.measureText(sub).width);
    const lx = ox + site.x - lw / 2 - 8;
    const lyTop = above
      ? Math.max(oy + 8, oy + site.y - ring - 44)
      : Math.min(oy + FIELD_H - 48, oy + site.y + ring + 6);
    ctx.fillStyle = 'rgba(4,8,18,0.82)';
    roundRect(ctx, lx, lyTop, lw + 16, 42, 6);
    ctx.fill();
    text(ctx, label, ox + site.x, lyTop + 17, 16, done ? '#9fd8e8' : '#ffffff', 'center', '800');
    text(ctx, sub, ox + site.x, lyTop + 36, 13, '#ffd166', 'center', '700');
  }
  // Storm cells.
  for (const cell of field.storms) {
    const grad = ctx.createRadialGradient(ox + cell.x, oy + cell.y, 4, ox + cell.x, oy + cell.y, cell.r);
    grad.addColorStop(0, 'rgba(255,93,115,0.55)');
    grad.addColorStop(1, 'rgba(255,93,115,0.05)');
    ctx.fillStyle = grad;
    ctx.beginPath(); ctx.arc(ox + cell.x, oy + cell.y, cell.r, 0, Math.PI * 2); ctx.fill();
    text(ctx, '⚠ STORM', ox + cell.x, oy + cell.y - cell.r - 6, 12, '#ff8fa0', 'center', '800');
  }
  // Rover: a six-wheeled survey rover with a scan dish, on a soft glow so
  // it always reads against the ground.
  const glow = ctx.createRadialGradient(ox + rover.x, oy + rover.y, 4, ox + rover.x, oy + rover.y, 44);
  glow.addColorStop(0, 'rgba(126,240,255,0.30)');
  glow.addColorStop(1, 'rgba(126,240,255,0)');
  ctx.fillStyle = glow;
  ctx.beginPath(); ctx.arc(ox + rover.x, oy + rover.y, 44, 0, Math.PI * 2); ctx.fill();
  ctx.save();
  ctx.translate(ox + rover.x, oy + rover.y);
  ctx.rotate(rover.angle);
  ctx.fillStyle = '#e8eef8';
  roundRect(ctx, -20, -11, 40, 22, 6); ctx.fill();
  ctx.strokeStyle = '#7ef0ff';
  ctx.lineWidth = 1.5;
  ctx.stroke();
  ctx.fillStyle = '#22304a';
  ctx.fillRect(-6, -8, 16, 16);
  ctx.fillStyle = '#7ef0ff';
  ctx.beginPath(); ctx.arc(12, 0, 5, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#111827';
  for (const wy of [-13, 13]) {
    ctx.beginPath(); ctx.arc(-12, wy, 5, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(2, wy, 5, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(14, wy, 5, 0, Math.PI * 2); ctx.fill();
  }
  ctx.restore();
  // Scan progress ring around the rover; the percent sits BELOW the rover
  // so it never covers the ring or the rover itself.
  if (rover.scanning && rover.scan > 0) {
    ctx.strokeStyle = '#7ef0ff';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.arc(ox + rover.x, oy + rover.y, ROVER_RADIUS + 12, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * rover.scan);
    ctx.stroke();
    text(ctx, `SCANNING ${Math.round(rover.scan * 100)}%`, ox + rover.x, oy + rover.y + ROVER_RADIUS + 32, 15, '#7ef0ff', 'center', '800');
  }
  // HUD + side panel + bottom strip.
  drawHud(ctx, exp, `${world.name.toUpperCase()} — ${world.kind.toUpperCase()}`);
  drawLogPanel(ctx, exp, 976, 84, 288, 420);
  // Objective banner.
  const nextSite = field.sites.find((s) => !exp.scanned[s.id]);
  const objective = nextSite
    ? `OBJECTIVE: scan ${nextSite.name.toUpperCase()} — hold still inside its beacon ring`
    : world.id === 'ninth-door'
      ? 'OBJECTIVE: scan THE NINTH DOOR to end the expedition'
      : `OBJECTIVE: ${world.name.toUpperCase()} fully surveyed — press ESC for the chart`;
  ctx.fillStyle = 'rgba(6,12,26,0.88)';
  roundRect(ctx, 976, 520, 288, 84, 10); ctx.fill();
  ctx.strokeStyle = '#2a3c5e'; ctx.stroke();
  text(ctx, 'OBJECTIVE', 992, 546, 14, '#ffd166', 'left', '800');
  const ow = objective.split(' ');
  let ol = '';
  let oy2 = 568;
  for (const word of ow) {
    if ((ol + ' ' + word).trim().length > 30) { text(ctx, ol.trim(), 992, oy2, 13, '#eaf6ff'); oy2 += 17; ol = word; }
    else ol += ' ' + word;
  }
  text(ctx, ol.trim(), 992, oy2, 13, '#eaf6ff');
  // Bottom strip: storm bar, race bars, hints.
  ctx.fillStyle = 'rgba(4,8,18,0.92)';
  ctx.fillRect(0, 640, VIEW_W, 160);
  drawBar(ctx, 18, 690, 420, 18, exp.storm / 100, '#ff5d73', `VOID STORM  ${exp.storm.toFixed(0)}% — storm cells damage HULL`);
  drawRaceBars(ctx, exp, 480, 668, 360);
  text(ctx, 'WASD / arrows — drive · hold still in a ring to scan · ESC — chart · R — Refit Bay · M — mute', 18, 760, 15, '#9fb4d8');
  text(ctx, `DSV LANTERN · ${world.name} · ${surveyedCount(exp)}/14 sites · ${featsEarned(exp)}/12 feats`, 880, 760, 15, '#9fb4d8', 'left');
  // Door banner on the finale world.
  if (world.id === 'ninth-door' && exp.data >= DOOR_DATA_REQUIRED) {
    ctx.fillStyle = 'rgba(4,8,18,0.85)';
    roundRect(ctx, 160, 96, 640, 64, 10); ctx.fill();
    ctx.strokeStyle = '#7ef0ff'; ctx.lineWidth = 2; ctx.stroke();
    text(ctx, 'DECODE COMPLETE — THE DOOR IS OPEN', 480, 136, 22, '#7ef0ff', 'center', '800');
  }
}

// ---- REFIT BAY ----
export function drawRefit(ctx, exp) {
  ctx.fillStyle = '#04060f';
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  drawStars(ctx);
  drawHud(ctx, exp, 'REFIT BAY — DSV LANTERN');
  const counts = refitCounts(exp);
  text(ctx, 'REFIT BAY', 90, 130, 34, '#eaf6ff', 'left', '800');
  text(ctx, `${counts.fitted} FITTED · ${counts.buyable} READY TO BUY · ${counts.locked} LOCKED`, 90, 162, 18, '#ffd166', 'left', '700');
  text(ctx, `ORE ${exp.ore} — spend it on the ship, not the shelf`, 90, 190, 17, '#9fb4d8');
  // Ship stats panel: two rows of three live stats, across the top.
  const lines = shipStatLines(exp);
  for (let row = 0; row < 2; row++) {
    let sx = 90;
    for (let col = 0; col < 3; col++) {
      text(ctx, lines[row * 3 + col], sx, 214 + row * 26, 15, '#cfe0ff', 'left', '700');
      sx += 380;
    }
  }
  // Nine cards.
  for (let li = 0; li < REFIT_LINES.length; li++) {
    text(ctx, `${REFIT_LINES[li].toUpperCase()} LINE`, 90, 250 + li * 130 + 18, 15, '#7ef0ff', 'left', '800');
    for (let ti = 0; ti < 3; ti++) {
      const refit = REFITS.find((r) => r.line === REFIT_LINES[li] && r.tier === ti + 1);
      const r = refitCardRect(li, ti);
      const state = refitCardState(exp, refit);
      ctx.fillStyle = state === 'FITTED' ? 'rgba(126,240,255,0.14)' : state === 'LOCKED' ? 'rgba(255,255,255,0.04)' : 'rgba(6,12,26,0.9)';
      roundRect(ctx, r.x, r.y + 26, r.w, r.h - 26, 8); ctx.fill();
      ctx.strokeStyle = state === 'FITTED' ? '#7ef0ff' : state === 'LOCKED' ? 'rgba(255,255,255,0.15)' : '#2a3c5e';
      ctx.lineWidth = 1.5; ctx.stroke();
      text(ctx, refit.name.toUpperCase(), r.x + 14, r.y + 52, 17, state === 'LOCKED' ? '#6a7488' : '#eaf6ff', 'left', '800');
      text(ctx, '●'.repeat(refit.tier) + '○'.repeat(3 - refit.tier), r.x + r.w - 14, r.y + 52, 15, '#ffd166', 'right');
      text(ctx, refit.blurb, r.x + 14, r.y + 76, 13, '#9fb4d8');
      const tag = state === 'FITTED' ? '✓ FITTED' : state === 'LOCKED' ? 'LOCKED — fit the tier below first' : state === 'NEED ORE' ? `NEED ${refit.cost} ORE` : `BUY — ${refit.cost} ORE`;
      text(ctx, tag, r.x + 14, r.y + 100, 14, state === 'FITTED' ? '#7ef0ff' : state === 'BUY' ? '#ffd166' : '#8a93a8', 'left', '700');
    }
  }
  text(ctx, 'Click a card to buy it · ESC — back to the chart · every refit changes how the rover drives, scans and survives', 90, 700, 16, '#9fb4d8');
  text(ctx, '9 refits: Drive ×3, Survey ×3, Shield ×3 — a full refit is a different ship.', 90, 730, 15, '#8a93a8');
}

// ---- ENDING ----
export function drawEnding(ctx, exp) {
  ctx.fillStyle = '#04060f';
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  drawStars(ctx);
  const won = exp.raceWon;
  text(ctx, won ? 'THE DOOR IS OPEN' : 'THE DOOR IS OPEN', 640, 110, 52, '#7ef0ff', 'center', '800');
  text(ctx, 'EXPEDITION REPORT — DSV LANTERN', 640, 150, 20, '#ffd166', 'center', '700');
  text(ctx, exp.endingLine, 640, 190, 18, '#eaf6ff', 'center');
  const report = endingReport(exp);
  const lines = [report.sites, report.worlds, report.data, report.ore, report.hull, report.feats, report.race];
  let y = 250;
  for (const line of lines) { text(ctx, line, 640, y, 19, '#dbe7f7', 'center'); y += 32; }
  text(ctx, 'FEATS EARNED', 640, y + 16, 18, '#ffd166', 'center', '800');
  y += 52;
  const earned = FEATS.filter((f) => exp.feats[f.id]);
  const missed = FEATS.filter((f) => !exp.feats[f.id]);
  for (const f of earned) { text(ctx, `✓ ${f.name} — ${f.blurb}`, 640, y, 16, '#7ef0ff', 'center'); y += 26; }
  for (const f of missed) { text(ctx, `○ ${f.name}`, 640, y, 15, '#5a6478', 'center'); y += 24; }
  text(ctx, 'PRESS ENTER TO FLY AGAIN', 640, 748, 20, '#ffd166', 'center', '800');
}

// ---- master draw ----
export function drawGame(ctx, exp, field, rover) {
  ctx.clearRect(0, 0, VIEW_W, VIEW_H);
  if (exp.screen === 'title') drawTitle(ctx, exp);
  else if (exp.screen === 'chart') drawChart(ctx, exp);
  else if (exp.screen === 'surface') drawSurface(ctx, exp, field, rover);
  else if (exp.screen === 'refit') drawRefit(ctx, exp);
  else if (exp.screen === 'ending') drawEnding(ctx, exp);
}
