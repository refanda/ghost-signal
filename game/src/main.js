// GHOST SIGNAL — boot, scene switching and the main loop.
// Scenes: title → surface ⇄ starmap / refit overlay → finale | game over.
// Also exposes a small window-level hook (window.GHOST) the headless
// playtest uses to place the rover and read exact resource numbers.

import { GAME_TITLE, WORLDS, FEATS, DOOR_DATA_REQUIRED, worldById } from './campaign.js';
import {
  createExpedition, currentWorld, decodePercent, earnFeat, vaneAdvances,
} from './state.js';
import { createInput } from './input.js';
import { createSurface, drawSurface, surfaceClick, updateSurface } from './surface.js';
import { drawStarmap, starmapClick } from './starmap.js';
import { drawRefitOverlay, drawRefitSpotlight, refitOverlayClick } from './refit.js';
import {
  drawBackdrop, drawBanner, drawButton, drawEndScreen, drawHeadlight, drawHud,
  drawLogPanel, drawRaceBar, drawScanBeam, drawSpriteBottom, imagesReady,
  loadImage, pointInRect,
} from './render.js';
import { stageShot, shotAssets } from './shots.js';
import { sfx } from './audio.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const input = createInput(canvas);

const params = new URLSearchParams(location.search);
const shotName = params.get('shot');

let state = createExpedition();
let surf = createSurface(WORLDS[0]);
let selectedPlanet = -1;
let endButton = null;
let frozenNow = 1.0; // staged frames lock the animation phase here

const ALL_ASSETS = [
  ...WORLDS.map((w) => w.backdrop),
  ...WORLDS.map((w) => w.planet),
  'assets/rover.png',
  'assets/vortex.png',
];
ALL_ASSETS.forEach((src) => loadImage(src));

function nowSeconds() {
  return shotName ? frozenNow : performance.now() / 1000;
}

function startExpedition() {
  state = createExpedition();
  state.scene = 'surface';
  surf = createSurface(WORLDS[0]);
  selectedPlanet = -1;
}

function openStarmap() {
  // leaving a world: settle the per-world feats first
  const now = nowSeconds();
  if (!state.worldStormDamage && state.hull >= state.worldHullStart && surf.world.sites.length) {
    earnFeat(state, FEATS.find((f) => f.id === 'unscratched'), now);
  }
  if (state.worldStormDamage) {
    earnFeat(state, FEATS.find((f) => f.id === 'storm-rider'), now);
  }
  state.scene = 'starmap';
  selectedPlanet = -1;
}

function arrive() {
  const world = currentWorld(state);
  surf = createSurface(world);
  if (world.id === 'door') {
    if (state.data >= DOOR_DATA_REQUIRED && decodePercent(state) >= state.vanePercent) {
      state.scene = 'finale';
      state.won = true;
    } else {
      state.scene = 'surface';
    }
  } else {
    state.scene = 'surface';
  }
}

function checkRaceLost() {
  if (state.vanePercent >= 100 && state.scene !== 'finale' && state.scene !== 'gameover') {
    state.endReason = 'Capt. Vane decoded the Lantern Signal first.';
    state.scene = 'gameover';
  }
}

function handleSurfaceEvents(events) {
  const now = nowSeconds();
  for (const ev of events) {
    if (ev === 'storm-wall') vaneAdvances(state, 5);
    if (ev === 'gameover') state.scene = 'gameover';
  }
  checkRaceLost();
  void now;
}

function update(dt) {
  if (shotName) return;
  const now = nowSeconds();
  if (state.scene === 'surface' && !state.refitOpen) {
    const events = updateSurface(state, surf, input, dt, now);
    handleSurfaceEvents(events);
    if (input.consumePressed('r')) state.refitOpen = true;
    if (input.consumePressed('m')) openStarmap();
  } else if (state.scene === 'surface' && state.refitOpen) {
    if (input.consumePressed('r') || input.consumePressed('escape')) state.refitOpen = false;
  }
  const click = input.takeClick();
  if (!click) return;
  if (state.scene === 'title') {
    if (pointInRect(click.x, click.y, { x: 440, y: 600, w: 400, h: 68 })) {
      sfx.tick();
      startExpedition();
    }
  } else if (state.scene === 'surface') {
    if (state.refitOpen) {
      const result = refitOverlayClick(state, click.x, click.y);
      if (result === 'close') state.refitOpen = false;
    } else {
      const action = surfaceClick(state, surf, click.x, click.y);
      if (action === 'refit') state.refitOpen = true;
      if (action === 'starmap') openStarmap();
    }
  } else if (state.scene === 'starmap') {
    const result = starmapClick(state, click.x, click.y, selectedPlanet, now);
    if (result.type === 'back') state.scene = 'surface';
    if (result.type === 'select') selectedPlanet = result.index;
    if (result.type === 'travelled') arrive();
  } else if ((state.scene === 'finale' || state.scene === 'gameover') && endButton) {
    if (pointInRect(click.x, click.y, endButton)) startExpedition();
  }
}

function drawTitle(now) {
  drawBackdrop(ctx, WORLDS[0].backdrop);
  ctx.fillStyle = 'rgba(7,6,16,0.45)';
  ctx.fillRect(0, 0, 1280, 800);
  drawSpriteBottom(ctx, 'assets/rover.png', 330, 700, 330);
  ctx.fillStyle = '#ffd9a0';
  ctx.font = 'bold 84px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('GHOST SIGNAL', 700, 170);
  ctx.font = 'bold 27px Georgia, serif';
  ctx.fillStyle = '#f4ead8';
  ctx.fillText('Chart six worlds. Recover the DATA. Decode the Lantern Signal', 700, 245);
  ctx.fillText('at the Ninth Door — before Capt. Vane does.', 700, 285);
  ctx.font = '22px Georgia, serif';
  ctx.fillText('Drive: WASD / arrows or hold the mouse · Scan: hold SPACE near a site', 700, 420);
  ctx.fillText('R: refits · M: star map · Storms drain HULL — watch the storm clock', 700, 455);
  drawRaceBar(ctx, { vanePercent: 4 }, 0, 700, 500, 620);
  drawButton(ctx, { x: 440, y: 600, w: 400, h: 68 }, 'BEGIN THE EXPEDITION', { size: 26 });
  void now;
}

function drawFinale(now) {
  const world = worldById('door');
  drawBackdrop(ctx, world.backdrop);
  drawHeadlight(ctx, 400, 600, 1);
  drawSpriteBottom(ctx, 'assets/rover.png', 400, 733, 300);
  // scan beam from the rover's mast toward the gate
  ctx.save();
  ctx.strokeStyle = 'rgba(127,232,216,0.3)';
  ctx.lineWidth = 14;
  ctx.beginPath();
  ctx.moveTo(400, 480);
  ctx.quadraticCurveTo(520, 330, 640, 260);
  ctx.stroke();
  ctx.strokeStyle = 'rgba(190,255,244,0.95)';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(400, 480);
  ctx.quadraticCurveTo(520, 330, 640, 260);
  ctx.stroke();
  ctx.restore();
  ctx.fillStyle = 'rgba(10,8,24,0.85)';
  ctx.beginPath();
  ctx.roundRect(140, 40, 1000, 118);
  ctx.fill();
  ctx.strokeStyle = 'rgba(127,232,216,0.8)';
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.fillStyle = '#7fe8d8';
  ctx.font = 'bold 40px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(`DECODE COMPLETE — YOU ${decodePercent(state)}% · VANE ${Math.floor(state.vanePercent)}%`, 640, 84);
  ctx.fillStyle = '#f4ead8';
  ctx.font = 'bold 24px Georgia, serif';
  ctx.fillText(`DATA ${Math.floor(state.data)}/120 · The Lantern Signal is yours.`, 640, 128);
  drawLogPanel(ctx, state, 700, 300, 540);
  endButton = drawEndScreenButtonOnly();
  void now;
}

function drawEndScreenButtonOnly() {
  drawButton(ctx, { x: 760, y: 700, w: 340, h: 60 }, 'RESTART EXPEDITION', { size: 23 });
  return { x: 760, y: 700, w: 340, h: 60 };
}

function draw(now) {
  if (state.scene === 'title') {
    drawTitle(now);
    endButton = null;
  } else if (state.scene === 'surface') {
    drawSurface(ctx, state, surf, now, { hideLog: Boolean(shotName) });
    if (state.refitOpen) {
      if (state.refitStaged) drawRefitSpotlight(ctx, state);
      else drawRefitOverlay(ctx, state);
    }
    endButton = null;
  } else if (state.scene === 'starmap') {
    drawStarmap(ctx, state, now, selectedPlanet);
    endButton = null;
  } else if (state.scene === 'finale') {
    if (state.finaleStaged) {
      const door = worldById('door');
      drawBackdrop(ctx, door.backdrop);
      drawHud(ctx, state, door, 0, 999);
      // warm ground glow so the hero rover reads against the dark glass floor
      const glow = ctx.createRadialGradient(surf.rover.x, surf.rover.y + 40, 30, surf.rover.x, surf.rover.y + 40, 330);
      glow.addColorStop(0, 'rgba(255,190,110,0.4)');
      glow.addColorStop(1, 'rgba(255,190,110,0)');
      ctx.fillStyle = glow;
      ctx.fillRect(surf.rover.x - 340, surf.rover.y - 290, 680, 380);
      drawSpriteBottom(ctx, 'assets/rover.png', surf.rover.x, surf.rover.y + 78, 190 * (surf.roverScale || 1));
      drawHeadlight(ctx, 520, 610, 1);
      drawScanBeam(ctx, surf.rover.x, surf.rover.y + 78 - 190 * (surf.roverScale || 1) * 0.94, 640, 300, 0.85, now);
      drawBanner(ctx, state.banner);
      drawLogPanel(ctx, state, 706, 210, 540);
      endButton = null;
    } else {
      drawFinale(now);
    }
  } else if (state.scene === 'gameover') {
    endButton = drawEndScreen(ctx, state, 'EXPEDITION LOST', '#ff6a5e', [
      state.endReason || 'The expedition is over.',
      `DATA decoded: ${Math.floor(state.data)}/120 · Vane at ${Math.floor(state.vanePercent)}%`,
      `Sites scanned: ${state.scannedSiteIds.length} of ${WORLDS.reduce((n, w) => n + w.sites.length, 0)} · Jumps made: ${state.jumpsMade}`,
    ]);
  }
}

let last = performance.now();
function frame(t) {
  const dt = Math.min(0.05, (t - last) / 1000);
  last = t;
  update(dt);
  draw(nowSeconds());
  requestAnimationFrame(frame);
}

// --- screenshot staging ------------------------------------------------------
if (shotName) {
  const staged = stageShot(shotName);
  state = staged.state;
  if (staged.surf) surf = staged.surf;
  selectedPlanet = staged.selected;
  state.refitOpen = Boolean(state.refitOpen);
  const needed = shotAssets(shotName);
  const drawWhenReady = () => {
    if (imagesReady(needed)) draw(frozenNow);
    else requestAnimationFrame(drawWhenReady);
  };
  drawWhenReady();
} else {
  requestAnimationFrame(frame);
}

// --- headless playtest hook ---------------------------------------------------
window.GHOST = {
  get state() {
    return state;
  },
  get surface() {
    return surf;
  },
  title: GAME_TITLE,
  placeRover(x, y) {
    surf.rover.x = x;
    surf.rover.y = y;
  },
  pressKey(key) {
    window.dispatchEvent(new KeyboardEvent('keydown', { key }));
  },
  releaseKey(key) {
    window.dispatchEvent(new KeyboardEvent('keyup', { key }));
  },
  clickAt(x, y) {
    const rect = canvas.getBoundingClientRect();
    const clientX = rect.left + (x / canvas.width) * rect.width;
    const clientY = rect.top + (y / canvas.height) * rect.height;
    canvas.dispatchEvent(new PointerEvent('pointerdown', { clientX, clientY, bubbles: true }));
    window.dispatchEvent(new PointerEvent('pointerup', { bubbles: true }));
  },
  start: startExpedition,
};
