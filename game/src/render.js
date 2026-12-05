// GHOST SIGNAL — canvas drawing: the sky, the terrain that reads as a place,
// the big detailed rover, site landmarks, storm cells, planets, and every HUD
// panel. All art is code-drawn; the game ships no image files.

import { BEACON_R, BEACON_Y, GROUND_Y } from './state.js';
import { WORLDS, mulberry32 } from './campaign.js';

export const W = 1280;
export const H = 800;

// --- small helpers ------------------------------------------------------------

export function rr(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

export function text(ctx, str, x, y, size, color, align = 'left', weight = 'bold', font = 'monospace') {
  ctx.fillStyle = color;
  ctx.font = `${weight} ${size}px ${font}, monospace`;
  ctx.textAlign = align;
  ctx.textBaseline = 'alphabetic';
  ctx.fillText(str, x, y);
}

export function panel(ctx, x, y, w, h, fill = 'rgba(8,10,24,0.82)', stroke = 'rgba(255,255,255,0.18)') {
  rr(ctx, x, y, w, h, 10);
  ctx.fillStyle = fill;
  ctx.fill();
  ctx.strokeStyle = stroke;
  ctx.lineWidth = 1.5;
  ctx.stroke();
}

// --- sky -----------------------------------------------------------------------

export function drawSky(ctx, world, t) {
  const g = ctx.createLinearGradient(0, 0, 0, 520);
  g.addColorStop(0, world.skyTop);
  g.addColorStop(1, world.skyBottom);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, W, 520);
  // stars, fixed by a seeded RNG so shots are deterministic
  const rng = mulberry32(4242);
  for (let i = 0; i < 130; i++) {
    const x = rng() * W;
    const y = rng() * 330;
    const s = rng();
    ctx.fillStyle = `rgba(255,255,255,${0.25 + s * 0.65})`;
    ctx.fillRect(x, y, s > 0.85 ? 3 : 2, s > 0.85 ? 3 : 2);
  }
  // one large pale planet / moon so the sky reads as space, not a void.
  // It sits clear of the banner (x 200..800) and the log panel (x 980..).
  const px = 890;
  const py = 150;
  const pr = 80;
  const pg = ctx.createRadialGradient(px - 30, py - 30, 10, px, py, pr);
  pg.addColorStop(0, '#fdfbf2');
  pg.addColorStop(0.7, '#d9cfb2');
  pg.addColorStop(1, '#8a7f63');
  ctx.fillStyle = pg;
  ctx.beginPath();
  ctx.arc(px, py, pr, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = 'rgba(120,105,70,0.5)';
  for (const [cx, cy, cr] of [[-30, 10, 18], [25, -25, 12], [10, 35, 9], [-45, -35, 8]]) {
    ctx.beginPath();
    ctx.arc(px + cx, py + cy, cr, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.strokeStyle = 'rgba(255,255,255,0.25)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(px, py, pr, 0, Math.PI * 2);
  ctx.stroke();
  void t;
}

// --- terrain -------------------------------------------------------------------

export function drawTerrain(ctx, world) {
  // layered dunes: the ground is a place, never a flat void
  ctx.fillStyle = world.groundDark;
  ctx.fillRect(0, 470, W, 170);
  const rng = mulberry32(99 + world.name.length * 7);
  for (let layer = 0; layer < 3; layer++) {
    ctx.fillStyle = layer === 0 ? world.groundDark : layer === 1 ? world.ground : world.groundLight;
    ctx.beginPath();
    ctx.moveTo(0, 640);
    let y = 500 - layer * 22;
    ctx.lineTo(0, y);
    for (let x = 0; x <= W; x += 80) {
      const h = 14 + rng() * 26;
      ctx.quadraticCurveTo(x + 40, y - h, x + 80, y + (rng() - 0.5) * 10);
    }
    ctx.lineTo(W, 640);
    ctx.closePath();
    ctx.fill();
  }
  // scattered ground detail: pebbles and crystals in the world accent
  for (let i = 0; i < 46; i++) {
    const x = rng() * W;
    const y = 500 + rng() * 130;
    const s = 2 + rng() * 5;
    if (rng() > 0.72) {
      ctx.fillStyle = world.accent;
      ctx.globalAlpha = 0.9;
      ctx.beginPath();
      ctx.moveTo(x, y - s * 2);
      ctx.lineTo(x + s, y);
      ctx.lineTo(x, y + s);
      ctx.lineTo(x - s, y);
      ctx.closePath();
      ctx.fill();
      ctx.globalAlpha = 1;
    } else {
      ctx.fillStyle = world.groundDark;
      ctx.beginPath();
      ctx.arc(x, y, s, 0, Math.PI * 2);
      ctx.fill();
    }
  }
}

// Ossuary Prime's signature: rib-cage ruin arches rising from the dunes.
export function drawRibArches(ctx, world) {
  if (world.id !== 'ossuary') return;
  ctx.strokeStyle = '#f7f1de';
  ctx.lineWidth = 10;
  ctx.lineCap = 'round';
  for (const [cx, base, r, tilt] of [[120, 560, 120, -0.12], [1080, 570, 140, 0.1], [420, 600, 90, 0.16]]) {
    ctx.beginPath();
    ctx.arc(cx, base, r, Math.PI + tilt, -tilt);
    ctx.stroke();
    ctx.strokeStyle = '#cfc3a2';
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.arc(cx + 26, base + 6, r - 22, Math.PI + tilt, -tilt);
    ctx.stroke();
    ctx.strokeStyle = '#f7f1de';
    ctx.lineWidth = 10;
  }
}

// --- site landmarks: distinct shapes, never small triangles -------------------

export function drawLandmark(ctx, site, world, t) {
  const x = site.x;
  const base = GROUND_Y + 18;
  ctx.save();
  ctx.translate(x, base);
  switch (site.landmark) {
    case 'bell': {
      // a dune that rings: layered bell mound with a glowing mouth
      ctx.fillStyle = world.groundLight;
      ctx.beginPath();
      ctx.moveTo(-70, 0);
      ctx.quadraticCurveTo(-40, -90, 0, -100);
      ctx.quadraticCurveTo(40, -90, 70, 0);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = world.accent;
      ctx.beginPath();
      ctx.arc(0, -58, 16, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = 'rgba(255,255,255,0.85)';
      ctx.beginPath();
      ctx.arc(0, -58, 7, 0, Math.PI * 2);
      ctx.fill();
      break;
    }
    case 'glass': {
      // vitrified signal glass: flat mirror slabs catching the sky
      ctx.fillStyle = '#cfe8ef';
      ctx.beginPath();
      ctx.moveTo(-80, 0);
      ctx.lineTo(-60, -46);
      ctx.lineTo(20, -58);
      ctx.lineTo(80, 0);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = 'rgba(255,255,255,0.75)';
      ctx.beginPath();
      ctx.moveTo(-40, -30);
      ctx.lineTo(-10, -44);
      ctx.lineTo(30, -34);
      ctx.lineTo(0, -18);
      ctx.closePath();
      ctx.fill();
      break;
    }
    case 'choir': {
      // standing stones in a ring, humming
      ctx.fillStyle = world.groundLight;
      for (let i = -2; i <= 2; i++) {
        const h = 70 - Math.abs(i) * 14;
        ctx.fillRect(i * 26 - 9, -h, 18, h);
        ctx.fillStyle = world.accent;
        ctx.fillRect(i * 26 - 9, -h, 18, 5);
        ctx.fillStyle = world.groundLight;
      }
      break;
    }
    case 'vault': {
      // a vault arch with a glowing keystone hourglass
      ctx.strokeStyle = world.groundLight;
      ctx.lineWidth = 16;
      ctx.beginPath();
      ctx.arc(0, -10, 62, Math.PI, 0);
      ctx.stroke();
      ctx.fillStyle = world.accent;
      ctx.beginPath();
      ctx.moveTo(-12, -78);
      ctx.lineTo(12, -78);
      ctx.lineTo(0, -52);
      ctx.closePath();
      ctx.fill();
      ctx.beginPath();
      ctx.moveTo(-12, -30);
      ctx.lineTo(12, -30);
      ctx.lineTo(0, -52);
      ctx.closePath();
      ctx.fill();
      break;
    }
    case 'spire': {
      // a marrow spire: tall crystal column
      ctx.fillStyle = world.accent;
      ctx.beginPath();
      ctx.moveTo(-22, 0);
      ctx.lineTo(-10, -120);
      ctx.lineTo(0, -142);
      ctx.lineTo(10, -120);
      ctx.lineTo(22, 0);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = 'rgba(255,255,255,0.6)';
      ctx.beginPath();
      ctx.moveTo(-6, -20);
      ctx.lineTo(0, -130);
      ctx.lineTo(6, -20);
      ctx.closePath();
      ctx.fill();
      break;
    }
    case 'crystal': {
      // fracture garden: a cluster of shard crystals
      for (const [dx, h, w] of [[-40, 70, 16], [-12, 110, 20], [18, 85, 15], [44, 55, 12]]) {
        ctx.fillStyle = world.accent;
        ctx.beginPath();
        ctx.moveTo(dx - w, 0);
        ctx.lineTo(dx, -h);
        ctx.lineTo(dx + w, 0);
        ctx.closePath();
        ctx.fill();
        ctx.fillStyle = 'rgba(255,255,255,0.55)';
        ctx.beginPath();
        ctx.moveTo(dx - w * 0.4, -6);
        ctx.lineTo(dx, -h * 0.92);
        ctx.lineTo(dx + w * 0.3, -6);
        ctx.closePath();
        ctx.fill();
      }
      break;
    }
    case 'stone': {
      // the hanging stone: a levitating slab with a glow beneath
      ctx.fillStyle = world.groundLight;
      rr(ctx, -46, -128, 92, 46, 8);
      ctx.fill();
      ctx.fillStyle = world.accent;
      ctx.beginPath();
      ctx.ellipse(0, -58, 34, 8, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = 'rgba(255,255,255,0.4)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(-30, -82);
      ctx.lineTo(-30, -66);
      ctx.moveTo(30, -82);
      ctx.lineTo(30, -66);
      ctx.stroke();
      break;
    }
    case 'throat': {
      // magma throat: a vent with a lava glow
      ctx.fillStyle = world.groundDark;
      ctx.beginPath();
      ctx.moveTo(-70, 0);
      ctx.lineTo(-34, -84);
      ctx.lineTo(34, -84);
      ctx.lineTo(70, 0);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#ffb347';
      ctx.beginPath();
      ctx.ellipse(0, -78, 30, 10, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#ff5a2a';
      ctx.beginPath();
      ctx.ellipse(0, -78, 18, 6, 0, 0, Math.PI * 2);
      ctx.fill();
      break;
    }
    case 'gate': {
      // cinder gate: two pillars and a lintel, ember-lit
      ctx.fillStyle = world.groundLight;
      ctx.fillRect(-64, -110, 22, 110);
      ctx.fillRect(42, -110, 22, 110);
      ctx.fillRect(-70, -122, 140, 18);
      ctx.fillStyle = world.accent;
      ctx.fillRect(-64, -110, 22, 8);
      ctx.fillRect(42, -110, 22, 8);
      break;
    }
    case 'door': {
      // THE NINTH DOOR: a towering ring gate, the finale's subject
      ctx.strokeStyle = '#8f8fff';
      ctx.lineWidth = 22;
      ctx.beginPath();
      ctx.arc(0, -130, 130, 0, Math.PI * 2);
      ctx.stroke();
      ctx.strokeStyle = '#c9c9ff';
      ctx.lineWidth = 6;
      ctx.beginPath();
      ctx.arc(0, -130, 108, 0, Math.PI * 2);
      ctx.stroke();
      const dg = ctx.createRadialGradient(0, -130, 10, 0, -130, 108);
      dg.addColorStop(0, 'rgba(190,190,255,0.95)');
      dg.addColorStop(0.6, 'rgba(120,120,255,0.55)');
      dg.addColorStop(1, 'rgba(40,40,120,0.15)');
      ctx.fillStyle = dg;
      ctx.beginPath();
      ctx.arc(0, -130, 106, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(0, -130, 16, 0, Math.PI * 2);
      ctx.fill();
      break;
    }
    default:
      break;
  }
  ctx.restore();
  void t;
}

// --- the rover: LARGE, detailed, unmistakable at thumbnail size ---------------
// ~1.6x the old sprite: 198 px wide chassis, 44 px wheels, mast + dish on the
// rear so the tall parts stay clear of the SCANNING pill (which sits above the
// cab) and the site-label band. Cab top is capped at -124 so it clears the
// pill's bottom edge in both staged scenes (cover rover at x 690, finale at
// x 540). Topmost point is the dish at -173; wheel line is the origin.

export function drawRover(ctx, x, y, facing, t, scale = 1) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(facing * scale, scale);
  // headlight beam ahead of the rover
  const beam = ctx.createLinearGradient(80, -50, 300, -50);
  beam.addColorStop(0, 'rgba(255,240,180,0.55)');
  beam.addColorStop(1, 'rgba(255,240,180,0)');
  ctx.fillStyle = beam;
  ctx.beginPath();
  ctx.moveTo(80, -66);
  ctx.lineTo(300, -100);
  ctx.lineTo(300, -10);
  ctx.lineTo(80, -30);
  ctx.closePath();
  ctx.fill();
  // six wheels with hubs — 44 px diameter
  for (const wx of [-78, -26, 26]) {
    ctx.fillStyle = '#14141c';
    ctx.beginPath();
    ctx.arc(wx, 0, 22, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#3c3c50';
    ctx.beginPath();
    ctx.arc(wx, 0, 11, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#c8c8d8';
    ctx.beginPath();
    ctx.arc(wx, 0, 4.5, 0, Math.PI * 2);
    ctx.fill();
  }
  // suspension arms
  ctx.strokeStyle = '#6a6a80';
  ctx.lineWidth = 6;
  for (const wx of [-78, -26, 26]) {
    ctx.beginPath();
    ctx.moveTo(wx, -6);
    ctx.lineTo(wx + 8, -36);
    ctx.stroke();
  }
  // chassis: armoured body with a glowing stripe
  ctx.fillStyle = '#e8e4d8';
  rr(ctx, -98, -82, 198, 52, 12);
  ctx.fill();
  ctx.fillStyle = '#2c4a6b';
  rr(ctx, -98, -82, 198, 16, 12);
  ctx.fill();
  ctx.fillStyle = '#ffcf3f';
  ctx.fillRect(-98, -46, 198, 6);
  // cab + window (top at -124: clear of the SCANNING pill above it)
  ctx.fillStyle = '#c9c4b2';
  rr(ctx, 20, -124, 62, 44, 9);
  ctx.fill();
  ctx.fillStyle = '#1d2f45';
  rr(ctx, 30, -117, 34, 26, 6);
  ctx.fill();
  // sensor mast on the rear + beacon light
  ctx.strokeStyle = '#8a8578';
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.moveTo(-58, -82);
  ctx.lineTo(-68, -140);
  ctx.stroke();
  ctx.fillStyle = '#ffcf3f';
  ctx.beginPath();
  ctx.arc(-68, -144, 9, 0, Math.PI * 2);
  ctx.fill();
  // dish on the mast
  ctx.strokeStyle = '#d8d2c0';
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.moveTo(-68, -140);
  ctx.lineTo(-92, -158);
  ctx.stroke();
  ctx.fillStyle = '#e8e4d8';
  ctx.beginPath();
  ctx.arc(-94, -160, 13, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#ff5a2a';
  ctx.beginPath();
  ctx.arc(-94, -160, 5, 0, Math.PI * 2);
  ctx.fill();
  // scan antenna pulse
  const pulse = 0.5 + 0.5 * Math.sin(t * 3);
  ctx.strokeStyle = `rgba(255,207,63,${0.35 + pulse * 0.4})`;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(-68, -144, 17 + pulse * 9, 0, Math.PI * 2);
  ctx.stroke();
  ctx.restore();
}

// --- storm cells: LARGE red vortices, visibly closing in ------------------------

export function drawStormCell(ctx, cell, t) {
  ctx.save();
  ctx.translate(cell.x, cell.y);
  const g = ctx.createRadialGradient(0, 0, 6, 0, 0, cell.r);
  g.addColorStop(0, 'rgba(255,60,40,0.9)');
  g.addColorStop(0.55, 'rgba(200,30,30,0.55)');
  g.addColorStop(1, 'rgba(160,10,10,0)');
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(0, 0, cell.r, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = 'rgba(255,120,100,0.9)';
  ctx.lineWidth = 4;
  for (let arm = 0; arm < 3; arm++) {
    ctx.beginPath();
    for (let a = 0; a <= Math.PI * 1.4; a += 0.25) {
      const r = 8 + (a / (Math.PI * 1.4)) * (cell.r - 10);
      const ang = cell.angle + arm * ((Math.PI * 2) / 3) + a;
      const px = Math.cos(ang) * r;
      const py = Math.sin(ang) * r;
      if (a === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.stroke();
  }
  ctx.fillStyle = '#ff2a1a';
  ctx.font = 'bold 15px monospace';
  ctx.textAlign = 'center';
  ctx.fillText('STORM', 0, -cell.r - 10);
  ctx.restore();
  void t;
}

// --- beacon ring + scan beam + progress ----------------------------------------

export function drawBeacon(ctx, site, scanned, scanProgress, locked, t) {
  const x = site.x;
  const y = BEACON_Y;
  const ring = BEACON_R;
  ctx.save();
  ctx.translate(x, y);
  if (scanned) {
    ctx.strokeStyle = 'rgba(120,255,170,0.85)';
    ctx.lineWidth = 3;
    ctx.setLineDash([8, 8]);
    ctx.beginPath();
    ctx.arc(0, 0, ring, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.font = 'bold 16px monospace';
    ctx.textAlign = 'center';
    const statusText = '✓ SCANNED';
    const sw = ctx.measureText(statusText).width + 18;
    ctx.fillStyle = 'rgba(8,10,24,0.8)';
    rr(ctx, -sw / 2, 92 - 19, sw, 26, 8);
    ctx.fill();
    ctx.fillStyle = '#7dffa8';
    ctx.fillText(statusText, 0, 92);
  } else {
    const pulse = 0.6 + 0.4 * Math.sin(t * 4);
    ctx.strokeStyle = locked ? 'rgba(255,90,90,0.9)' : `rgba(255,207,63,${pulse})`;
    ctx.lineWidth = 4;
    ctx.setLineDash([14, 10]);
    ctx.beginPath();
    ctx.arc(0, 0, ring, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);
    // progress arc
    if (scanProgress > 0) {
      ctx.strokeStyle = '#ffcf3f';
      ctx.lineWidth = 9;
      ctx.beginPath();
      ctx.arc(0, 0, ring - 8, -Math.PI / 2, -Math.PI / 2 + scanProgress * Math.PI * 2);
      ctx.stroke();
    }
    ctx.font = 'bold 16px monospace';
    ctx.textAlign = 'center';
    const statusText = locked ? 'LOCKED — 120 DATA' : 'SCAN SITE';
    const sw = ctx.measureText(statusText).width + 18;
    ctx.fillStyle = 'rgba(8,10,24,0.8)';
    rr(ctx, -sw / 2, 92 - 19, sw, 26, 8);
    ctx.fill();
    ctx.fillStyle = locked ? '#ff7a6a' : '#ffcf3f';
    ctx.fillText(statusText, 0, 92);
  }
  ctx.restore();
}

export function drawScanBeam(ctx, fromX, fromY, toX, toY, progress) {
  const g = ctx.createLinearGradient(fromX, fromY, toX, toY);
  g.addColorStop(0, 'rgba(255,207,63,0.7)');
  g.addColorStop(1, 'rgba(255,207,63,0.08)');
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.moveTo(fromX, fromY - 8);
  ctx.lineTo(toX, toY - 26);
  ctx.lineTo(toX, toY + 26);
  ctx.lineTo(fromX, fromY + 8);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = 'rgba(255,240,180,0.9)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(fromX, fromY);
  ctx.lineTo(toX, toY);
  ctx.stroke();
  if (progress != null) {
    // the label rides above the rover's dish, clear of the mast and the cab
    const label = `SCANNING ${Math.round(progress * 100)}%`;
    const lx = fromX + 60;
    const ly = fromY - 80;
    ctx.font = 'bold 20px monospace';
    const lw = ctx.measureText(label).width + 20;
    ctx.fillStyle = 'rgba(8,10,24,0.8)';
    rr(ctx, lx - lw / 2, ly - 22, lw, 30, 8);
    ctx.fill();
    text(ctx, label, lx, ly, 20, '#ffcf3f', 'center');
  }
}

// --- planets (starmap) -----------------------------------------------------------

export function drawPlanet(ctx, x, y, r, world, selected) {
  const g = ctx.createRadialGradient(x - r * 0.35, y - r * 0.35, r * 0.1, x, y, r);
  g.addColorStop(0, world.groundLight);
  g.addColorStop(0.55, world.planet);
  g.addColorStop(1, world.groundDark);
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fill();
  // surface bands
  ctx.save();
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.clip();
  ctx.fillStyle = 'rgba(255,255,255,0.16)';
  ctx.fillRect(x - r, y - r * 0.4, r * 2, r * 0.25);
  ctx.fillStyle = 'rgba(0,0,0,0.18)';
  ctx.fillRect(x - r, y + r * 0.3, r * 2, r * 0.3);
  ctx.restore();
  if (selected) {
    ctx.strokeStyle = '#ffcf3f';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(x, y, r + 9, 0, Math.PI * 2);
    ctx.stroke();
  } else {
    ctx.strokeStyle = 'rgba(255,255,255,0.25)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.stroke();
  }
  text(ctx, world.name, x, y + r + 26, 17, '#ffffff', 'center');
  text(ctx, world.kind, x, y + r + 46, 12, 'rgba(255,255,255,0.65)', 'center');
}

// --- HUD, log, race bars, objective, banner --------------------------------------

export function drawHud(ctx, state) {
  panel(ctx, 0, 0, W, 56, 'rgba(6,8,20,0.92)', 'rgba(255,255,255,0.12)');
  const world = WORLDS[state.worldIndex];
  text(ctx, 'GHOST SIGNAL', 18, 36, 22, '#ffcf3f');
  text(ctx, `DSV LANTERN · ${world.name.toUpperCase()} — ${world.kind.toUpperCase()}`, 220, 36, 14, '#cfd6ff');
  const items = [
    ['FUEL', `${Math.floor(state.fuel)}`, '#7dd8ff'],
    ['ORE', `${state.ore}`, '#ffb347'],
    ['DATA', `${state.data} / ${120}`, '#7dffa8'],
    ['HULL', `${Math.round(state.hull)}%`, state.hull < 30 ? '#ff6a5a' : '#ff8a7a'],
    ['STORM', `${Math.round(state.storm)}%`, '#ff5a4a'],
  ];
  let x = 700;
  for (const [label, value, color] of items) {
    text(ctx, label, x, 24, 11, 'rgba(255,255,255,0.6)');
    text(ctx, value, x, 46, 19, color);
    x += label === 'FUEL' ? 96 : label === 'DATA' ? 118 : 92;
  }
}

export function wrapText(ctx, str, maxWidth) {
  const words = str.split(' ');
  const lines = [];
  let line = '';
  for (const word of words) {
    const test = line ? `${line} ${word}` : word;
    if (ctx.measureText(test).width > maxWidth && line) {
      lines.push(line);
      line = word;
    } else {
      line = test;
    }
  }
  if (line) lines.push(line);
  return lines;
}

export function drawLogPanel(ctx, state, maxEntries = 6, px = 980, py = 64, pw = 284, ph = 300) {
  panel(ctx, px, py, pw, ph, 'rgba(8,10,24,0.85)');
  text(ctx, 'DISCOVERY LOG', px + 16, py + 28, 15, '#ffcf3f');
  ctx.fillStyle = 'rgba(255,255,255,0.25)';
  ctx.fillRect(px + 16, py + 36, pw - 32, 1);
  if (state.log.length === 0) {
    text(ctx, 'No finds yet.', px + 16, py + 64, 13, 'rgba(255,255,255,0.6)', 'left', 'normal');
    text(ctx, 'Drive into a beacon', px + 16, py + 86, 13, 'rgba(255,255,255,0.6)', 'left', 'normal');
    text(ctx, 'ring and hold still', px + 16, py + 108, 13, 'rgba(255,255,255,0.6)', 'left', 'normal');
    text(ctx, 'to scan a site.', px + 16, py + 130, 13, 'rgba(255,255,255,0.6)', 'left', 'normal');
  } else {
    let y = py + 64;
    for (const entry of state.log.slice(0, maxEntries)) {
      text(ctx, `✓ ${entry.find}`, px + 16, y, 13, '#ffffff', 'left', 'bold');
      text(ctx, `+${entry.data} DATA · +${entry.ore} ORE · ${entry.world}`, px + 16, y + 18, 12, '#7dffa8', 'left', 'normal');
      y += 44;
    }
  }
}

export function drawRaceBars(ctx, state, x, y, w) {
  const you = Math.min(100, (state.data / 120) * 100);
  const vane = state.vane;
  text(ctx, 'DECODE RACE — THE LANTERN SIGNAL', x, y - 8, 13, '#ffcf3f');
  // you
  text(ctx, 'YOU', x, y + 18, 12, '#7dffa8');
  ctx.fillStyle = 'rgba(255,255,255,0.14)';
  rr(ctx, x + 44, y + 4, w - 110, 16, 8);
  ctx.fill();
  ctx.fillStyle = '#37d67a';
  rr(ctx, x + 44, y + 4, Math.max(8, (w - 110) * (you / 100)), 16, 8);
  ctx.fill();
  text(ctx, `${Math.round(you)}%`, x + w - 56, y + 18, 13, '#7dffa8');
  // vane
  text(ctx, 'VANE', x, y + 42, 12, '#ff7a6a');
  ctx.fillStyle = 'rgba(255,255,255,0.14)';
  rr(ctx, x + 44, y + 28, w - 110, 16, 8);
  ctx.fill();
  ctx.fillStyle = '#e0402e';
  rr(ctx, x + 44, y + 28, Math.max(8, (w - 110) * (vane / 100)), 16, 8);
  ctx.fill();
  text(ctx, `${Math.round(vane)}%`, x + w - 56, y + 42, 13, '#ff7a6a');
}

export function drawObjective(ctx, state) {
  const scanned = state.scanned.size;
  const target = state.won
    ? 'EXPEDITION COMPLETE'
    : state.lost
      ? 'EXPEDITION FAILED'
      : state.data >= 120
        ? (state.worldIndex === 5 ? 'GOAL: Scan the Ninth Door — the Signal awaits' : 'GOAL: Jump to the Ninth Door and scan it')
        : `GOAL: Gather 120 DATA to open the Ninth Door (${state.data}/120)`;
  panel(ctx, 16, 648, 560, 62, 'rgba(8,10,24,0.85)');
  text(ctx, 'OBJECTIVE', 32, 672, 12, '#ffcf3f');
  text(ctx, target, 32, 696, 15, '#ffffff');
  text(ctx, `Sites scanned ${scanned}/14 · Feats ${state.feats.size}/12`, 596, 698, 13, 'rgba(255,255,255,0.7)', 'left', 'normal');
}

export function drawFooter(ctx, state) {
  text(ctx, 'WASD / arrows drive · hold still in a beacon ring to scan · ESC star chart · R refit bay · M mute', 16, 786, 13, 'rgba(255,255,255,0.65)', 'left', 'normal');
  text(ctx, `FEATS ${state.feats.size}/12`, 1150, 786, 13, '#ffcf3f', 'left', 'bold');
}

export function drawBanner(ctx, state) {
  if (!state.banner) return;
  if (state.time > state.banner.until && !state.frozen) return;
  panel(ctx, 200, 76, 600, 74, 'rgba(8,10,24,0.9)', '#ffcf3f');
  text(ctx, state.banner.title, 500, 108, 22, '#ffcf3f', 'center');
  text(ctx, state.banner.sub, 500, 136, 14, '#ffffff', 'center', 'normal');
}

export function drawEndOverlay(ctx, state) {
  ctx.fillStyle = 'rgba(4,6,16,0.72)';
  ctx.fillRect(0, 0, W, H);
  panel(ctx, 340, 280, 600, 220, 'rgba(8,10,24,0.95)', state.won ? '#37d67a' : '#ff5a4a');
  text(ctx, state.won ? 'EXPEDITION COMPLETE' : 'EXPEDITION FAILED', 640, 340, 30, state.won ? '#37d67a' : '#ff5a4a', 'center');
  text(ctx, state.endReason, 640, 384, 16, '#ffffff', 'center', 'normal');
  text(ctx, `DATA ${state.data} · ORE ${state.ore} · Sites ${state.scanned.size}/14 · Feats ${state.feats.size}/12`, 640, 420, 15, '#cfd6ff', 'center', 'normal');
  text(ctx, 'Press Enter to survey again', 640, 462, 14, 'rgba(255,255,255,0.65)', 'center', 'normal');
}
