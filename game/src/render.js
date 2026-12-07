// Canvas drawing: painted backdrops and sprites composited under chunky,
// readable UI. All text is drawn here at sizes that survive being shrunk
// to a thumbnail — nothing important is smaller than 20 px at 1280x800.

export const VIEW_W = 1280;
export const VIEW_H = 800;

const AMBER = '#ffbe6e';
const AMBER_BRIGHT = '#ffd9a0';
const INK = 'rgba(10,8,24,0.82)';
const INK_SOFT = 'rgba(10,8,24,0.62)';
const RED = '#ff6a5e';
const TEAL = '#7fe8d8';
const PAPER = '#f4ead8';

const imageCache = new Map();

export function loadImage(src) {
  if (!imageCache.has(src)) {
    const img = new Image();
    img.src = src;
    imageCache.set(src, img);
  }
  return imageCache.get(src);
}

export function imagesReady(srcs) {
  return srcs.every((src) => {
    const img = loadImage(src);
    return img.complete && img.naturalWidth > 0;
  });
}

function panel(ctx, x, y, w, h, fill = INK) {
  ctx.fillStyle = fill;
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, 12);
  ctx.fill();
  ctx.strokeStyle = 'rgba(255,190,110,0.55)';
  ctx.lineWidth = 2;
  ctx.stroke();
}

function text(ctx, str, x, y, size, color = PAPER, align = 'left', weight = 'bold') {
  ctx.fillStyle = color;
  ctx.font = `${weight} ${size}px Georgia, 'Times New Roman', serif`;
  ctx.textAlign = align;
  ctx.textBaseline = 'middle';
  ctx.fillText(str, x, y);
}

function textFit(ctx, str, x, y, size, maxWidth, color = PAPER, align = 'left') {
  let s = size;
  ctx.font = `bold ${s}px Georgia, serif`;
  while (s > 12 && ctx.measureText(str).width > maxWidth) {
    s -= 2;
    ctx.font = `bold ${s}px Georgia, serif`;
  }
  text(ctx, str, x, y, s, color, align);
  return s;
}

export function drawBackdrop(ctx, src) {
  const img = loadImage(src);
  if (img.complete && img.naturalWidth > 0) {
    ctx.drawImage(img, 0, 0, VIEW_W, VIEW_H);
  } else {
    ctx.fillStyle = '#171233';
    ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  }
}

export function drawSprite(ctx, src, cx, cy, height, rotation = 0) {
  const img = loadImage(src);
  if (!img.complete || img.naturalWidth === 0) return;
  const w = (img.naturalWidth / img.naturalHeight) * height;
  ctx.save();
  ctx.translate(cx, cy);
  if (rotation) ctx.rotate(rotation);
  ctx.drawImage(img, -w / 2, -height / 2, w, height);
  ctx.restore();
}

export function drawSpriteBottom(ctx, src, cx, bottomY, height) {
  const img = loadImage(src);
  if (!img.complete || img.naturalWidth === 0) return 0;
  const w = (img.naturalWidth / img.naturalHeight) * height;
  ctx.drawImage(img, cx - w / 2, bottomY - height, w, height);
  return w;
}

export function drawPlanet(ctx, src, cx, cy, radius) {
  const img = loadImage(src);
  ctx.save();
  ctx.beginPath();
  ctx.arc(cx, cy, radius, 0, Math.PI * 2);
  ctx.clip();
  if (img.complete && img.naturalWidth > 0) {
    ctx.drawImage(img, cx - radius, cy - radius, radius * 2, radius * 2);
  } else {
    ctx.fillStyle = '#2c2560';
    ctx.fillRect(cx - radius, cy - radius, radius * 2, radius * 2);
  }
  ctx.restore();
  ctx.beginPath();
  ctx.arc(cx, cy, radius, 0, Math.PI * 2);
  ctx.strokeStyle = 'rgba(255,217,160,0.65)';
  ctx.lineWidth = 3;
  ctx.stroke();
}

// A chunky drawn landmark marker standing on the surface at a site.
export function drawLandmark(ctx, site, scanned, pulse) {
  const { x, y, glyph } = site;
  ctx.save();
  ctx.translate(x, y);
  // ground shadow + glow ring
  ctx.fillStyle = 'rgba(0,0,0,0.35)';
  ctx.beginPath();
  ctx.ellipse(0, 26, 52, 14, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = scanned ? 'rgba(127,232,216,0.85)' : 'rgba(255,190,110,0.9)';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.ellipse(0, 26, 46 + pulse * 6, 13 + pulse * 2, 0, 0, Math.PI * 2);
  ctx.stroke();
  ctx.strokeStyle = scanned ? TEAL : AMBER;
  ctx.fillStyle = scanned ? 'rgba(127,232,216,0.25)' : 'rgba(255,190,110,0.28)';
  ctx.lineWidth = 5;
  ctx.lineJoin = 'round';
  const shape = new Path2D();
  if (glyph === 'ribs') {
    for (const off of [-26, 0, 26]) {
      shape.moveTo(off - 20, 24);
      shape.quadraticCurveTo(off, -52, off + 20, 24);
    }
  } else if (glyph === 'bell') {
    shape.moveTo(-24, 22);
    shape.quadraticCurveTo(-24, -18, 0, -26);
    shape.quadraticCurveTo(24, -18, 24, 22);
    shape.closePath();
  } else if (glyph === 'dish') {
    shape.moveTo(0, 24);
    shape.lineTo(0, -8);
    shape.moveTo(-30, -34);
    shape.quadraticCurveTo(0, -12, 30, -34);
    shape.quadraticCurveTo(0, -26, -30, -34);
  } else if (glyph === 'kite') {
    shape.moveTo(0, -44);
    shape.lineTo(26, -12);
    shape.lineTo(0, 20);
    shape.lineTo(-26, -12);
    shape.closePath();
    shape.moveTo(0, 20);
    shape.quadraticCurveTo(8, 30, 0, 38);
  } else if (glyph === 'lens') {
    shape.moveTo(0, -36);
    shape.quadraticCurveTo(34, 0, 0, 36);
    shape.quadraticCurveTo(-34, 0, 0, -36);
    shape.closePath();
  } else if (glyph === 'cairn') {
    shape.moveTo(-30, 24);
    shape.lineTo(-12, -6);
    shape.lineTo(0, -30);
    shape.lineTo(14, -4);
    shape.lineTo(30, 24);
    shape.closePath();
  } else {
    // 'mast' and 'vault' and fallback: a pylon / arch
    if (glyph === 'vault') {
      shape.moveTo(-30, 24);
      shape.lineTo(-30, -10);
      shape.quadraticCurveTo(0, -40, 30, -10);
      shape.lineTo(30, 24);
    } else {
      shape.moveTo(0, 24);
      shape.lineTo(0, -38);
      shape.moveTo(-16, -22);
      shape.lineTo(16, -22);
      shape.moveTo(-11, -34);
      shape.lineTo(11, -34);
    }
  }
  ctx.fill(shape);
  ctx.stroke(shape);
  ctx.restore();
  // name plate
  const label = scanned ? `${site.name} ✓` : site.name;
  ctx.font = 'bold 21px Georgia, serif';
  const w = ctx.measureText(label).width + 26;
  panel(ctx, x - w / 2, y - 108, w, 36, INK_SOFT);
  text(ctx, label, x, y - 89, 21, scanned ? TEAL : AMBER_BRIGHT, 'center');
  if (!scanned) {
    text(ctx, `+${site.data} DATA${site.ore ? ` · +${site.ore} ORE` : ''}`, x, y - 58, 17, PAPER, 'center');
  }
}

export function drawScanBeam(ctx, fromX, fromY, toX, toY, progress, now) {
  const sweep = Math.sin(now * 5.2) * 14;
  const midX = (fromX + toX) / 2;
  const midY = (fromY + toY) / 2 - 60 + sweep;
  ctx.save();
  ctx.strokeStyle = 'rgba(127,232,216,0.28)';
  ctx.lineWidth = 15;
  ctx.beginPath();
  ctx.moveTo(fromX, fromY);
  ctx.quadraticCurveTo(midX, midY, toX, toY);
  ctx.stroke();
  ctx.strokeStyle = 'rgba(190,255,244,0.95)';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(fromX, fromY);
  ctx.quadraticCurveTo(midX, midY, toX, toY);
  ctx.stroke();
  // expanding pulse rings at the target
  for (let i = 0; i < 2; i++) {
    const phase = (now * 0.9 + i * 0.5) % 1;
    ctx.strokeStyle = `rgba(127,232,216,${0.75 * (1 - phase)})`;
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.ellipse(toX, toY + 22, 24 + phase * 85, 8 + phase * 26, 0, 0, Math.PI * 2);
    ctx.stroke();
  }
  // progress ring around the target
  ctx.strokeStyle = 'rgba(0,0,0,0.5)';
  ctx.lineWidth = 9;
  ctx.beginPath();
  ctx.arc(toX, toY - 70, 26, 0, Math.PI * 2);
  ctx.stroke();
  ctx.strokeStyle = TEAL;
  ctx.beginPath();
  ctx.arc(toX, toY - 70, 26, -Math.PI / 2, -Math.PI / 2 + progress * Math.PI * 2);
  ctx.stroke();
  ctx.restore();
}

export function drawHeadlight(ctx, x, y, dirX) {
  const grad = ctx.createLinearGradient(x, y, x + dirX * 300, y + 36);
  grad.addColorStop(0, 'rgba(255,236,180,0.5)');
  grad.addColorStop(1, 'rgba(255,236,180,0)');
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.moveTo(x, y - 12);
  ctx.lineTo(x + dirX * 300, y - 26);
  ctx.lineTo(x + dirX * 300, y + 92);
  ctx.lineTo(x, y + 26);
  ctx.closePath();
  ctx.fill();
}

export function drawHud(ctx, state, world, stormLeft, stormTotal) {
  panel(ctx, 18, 16, 664, 58);
  const items = [
    ['FUEL', Math.floor(state.fuel), state.fuel < 20 ? RED : AMBER_BRIGHT],
    ['ORE', Math.floor(state.ore), AMBER_BRIGHT],
    ['DATA', `${Math.floor(state.data)}/120`, TEAL],
    ['HULL', Math.ceil(state.hull), state.hull <= 30 ? RED : AMBER_BRIGHT],
  ];
  items.forEach(([label, value, color], i) => {
    const x = 42 + i * 164;
    text(ctx, `${label} `, x, 45, 25, AMBER);
    const labelW = ctx.measureText(`${label} `).width;
    text(ctx, `${value}`, x + labelW + 4, 45, 25, color);
  });
  // world plate + storm clock
  panel(ctx, 872, 16, 390, 58);
  textFit(ctx, world.name.toUpperCase(), 892, 45, 25, 220, AMBER_BRIGHT);
  if (stormTotal > 0 && stormTotal < 900) {
    const frac = Math.max(0, stormLeft / stormTotal);
    ctx.fillStyle = 'rgba(255,255,255,0.16)';
    ctx.fillRect(1112, 36, 128, 18);
    ctx.fillStyle = frac < 0.25 ? RED : AMBER;
    ctx.fillRect(1112, 36, 128 * frac, 18);
    text(ctx, 'STORM', 1112, 24, 14, AMBER);
  }
}

export function drawRaceBar(ctx, state, decodePct, x, y, w) {
  panel(ctx, x, y, w, 64);
  text(ctx, `DECODE RACE — YOU ${decodePct}%`, x + 20, y + 20, 20, TEAL);
  text(ctx, `VANE ${Math.floor(state.vanePercent)}%`, x + w - 20, y + 20, 20, RED, 'right');
  ctx.fillStyle = 'rgba(255,255,255,0.15)';
  ctx.fillRect(x + 20, y + 40, w - 40, 13);
  ctx.fillStyle = TEAL;
  ctx.fillRect(x + 20, y + 40, ((w - 40) * decodePct) / 100, 13);
  ctx.fillStyle = RED;
  ctx.fillRect(x + 20, y + 40, ((w - 40) * Math.min(100, state.vanePercent)) / 100, 5);
}

export function drawBanner(ctx, banner) {
  if (!banner) return;
  const w = 860;
  panel(ctx, (VIEW_W - w) / 2, 96, w, 86, 'rgba(16,26,24,0.92)');
  textFit(ctx, banner.title, VIEW_W / 2, 128, 34, w - 60, TEAL, 'center');
  if (banner.sub) textFit(ctx, banner.sub, VIEW_W / 2, 162, 21, w - 60, PAPER, 'center');
}

export function drawToast(ctx, toast) {
  if (!toast) return;
  ctx.font = 'bold 22px Georgia, serif';
  const w = ctx.measureText(toast.text).width + 48;
  panel(ctx, (VIEW_W - w) / 2, 196, w, 46, 'rgba(40,28,8,0.92)');
  text(ctx, toast.text, VIEW_W / 2, 219, 22, AMBER_BRIGHT, 'center');
}

export function drawButton(ctx, rect, label, opts = {}) {
  const { fill = 'rgba(64,44,14,0.95)', color = AMBER_BRIGHT, size = 23, disabled = false } = opts;
  ctx.fillStyle = disabled ? 'rgba(40,38,50,0.9)' : fill;
  ctx.beginPath();
  ctx.roundRect(rect.x, rect.y, rect.w, rect.h, 10);
  ctx.fill();
  ctx.strokeStyle = disabled ? 'rgba(150,150,160,0.4)' : 'rgba(255,190,110,0.8)';
  ctx.lineWidth = 2;
  ctx.stroke();
  textFit(ctx, label, rect.x + rect.w / 2, rect.y + rect.h / 2, size, rect.w - 20, disabled ? '#9a97a8' : color, 'center');
}

export function drawLogPanel(ctx, state, x, y, w, title = 'DISCOVERY LOG') {
  const rows = state.log.slice(-9);
  const h = 64 + rows.length * 34 + (state.featsLog.length ? 30 : 0);
  panel(ctx, x, y, w, h);
  text(ctx, title, x + 22, y + 30, 23, AMBER);
  rows.forEach((entry, i) => {
    text(ctx, `${entry.find}`, x + 22, y + 68 + i * 34, 21, PAPER);
    text(ctx, `+${entry.data} DATA${entry.ore ? ` · +${entry.ore} ORE` : ''}`, x + w - 22, y + 68 + i * 34, 19, TEAL, 'right');
  });
  if (state.featsLog.length) {
    textFit(ctx, `FEATS: ${state.featsLog.join(' · ')}`, x + 22, y + h - 22, 17, w - 44, AMBER_BRIGHT);
  }
  return h;
}

export function drawEndScreen(ctx, state, title, titleColor, lines) {
  ctx.fillStyle = '#07060e';
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  textFit(ctx, title, VIEW_W / 2, 92, 52, 1150, titleColor, 'center');
  lines.forEach((line, i) => {
    textFit(ctx, line, VIEW_W / 2, 152 + i * 36, 24, 1100, PAPER, 'center');
  });
  const logY = 152 + lines.length * 36 + 22;
  if (state.log.length) {
    drawLogPanel(ctx, state, 290, logY, 700);
  } else {
    text(ctx, 'No discoveries logged.', VIEW_W / 2, logY + 30, 22, PAPER, 'center');
  }
  drawButton(ctx, { x: 490, y: 686, w: 300, h: 62 }, 'RESTART EXPEDITION', { size: 24 });
  return { x: 490, y: 686, w: 300, h: 62 };
}

export function pointInRect(x, y, rect) {
  return x >= rect.x && x <= rect.x + rect.w && y >= rect.y && y <= rect.y + rect.h;
}
