// GHOST SIGNAL — main loop and screen state machine. Owns the canvas, the
// clock, and the transitions: title -> chart -> surface -> refit -> ending.
// Screens are drawn by render.js; the loop only moves state, drives the
// rover, ticks the storm and the decode race, and hands clicks to the
// screen that is showing. Exposes window.__game for automated playtests.

import { DOOR_DATA_REQUIRED, WORLDS, worldById } from './campaign.js';
import {
  awardFeat,
  canJump,
  jumpTo,
  landOn,
  newExpedition,
  scanSite,
  takeStormHit,
  tickClocks,
} from './state.js';
import {
  buildField,
  collectCrystals,
  driveRover,
  newRover,
  roverSpeed,
  updateScan,
  updateStorms,
} from './surface.js';
import { chartPos, worldAtPoint } from './starmap.js';
import { refitAtPoint, tryBuyRefit } from './refit.js';
import { drawGame, pointInRect, VIEW_W, VIEW_H } from './render.js';
import { createInput } from './input.js';
import { ensureAudio, isMuted, sfx, toggleMute } from './audio.js';
import { isShotName, stageShot } from './shots.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
canvas.width = VIEW_W;
canvas.height = VIEW_H;

const params = new URLSearchParams(window.location.search);
const seed = Number(params.get('seed') || '7') || 7;
const shotName = params.get('shot') || '';

const input = createInput(canvas);

let exp;
let field = null;
let rover = null;
let paused = false;
let lastTick = performance.now();
let lastScanTick = 0;
let toast = '';

if (shotName && isShotName(shotName)) {
  // Staged screenshot scene: a mid-expedition ledger, rendered once.
  const staged = stageShot(shotName, seed);
  exp = staged.exp;
  field = staged.field;
  rover = staged.rover;
  drawGame(ctx, exp, field, rover);
} else {
  exp = newExpedition(seed);
  requestAnimationFrame(frame);
}

function showToast(message) {
  toast = message;
  setTimeout(() => { toast = ''; }, 2600);
}

function landWorld(worldId) {
  const world = worldById(worldId);
  field = buildField(worldId, exp.seed);
  rover = newRover();
  landOn(exp, worldId);
  sfx.land();
}

function frame(now) {
  const dt = Math.min(0.05, (now - lastTick) / 1000);
  lastTick = now;
  if (!paused) step(dt, now);
  drawGame(ctx, exp, field, rover);
  if (toast) {
    ctx.fillStyle = 'rgba(4,8,18,0.9)';
    ctx.fillRect(340, 700, 600, 44);
    ctx.fillStyle = '#ffd166';
    ctx.font = '700 18px "Segoe UI", system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(toast, 640, 729);
  }
  requestAnimationFrame(frame);
}

function step(dt, now) {
  // Global keys: M mutes, P pauses, Esc leaves the surface for the chart.
  if (input.takeKey('KeyM')) toggleMute();
  if (input.takeKey('KeyP')) paused = !paused;
  if (exp.screen === 'surface' && input.takeKey('Escape')) {
    exp.screen = 'chart';
    field = null;
    sfx.click();
    return;
  }

  if (exp.screen === 'title') {
    if (input.takeKey('Enter') || input.takeKey('Space') || input.takeClick()) {
      ensureAudio();
      exp.screen = 'chart';
      sfx.click();
    }
    return;
  }

  if (exp.screen === 'chart') {
    tickClocks(exp, dt, false);
    const click = input.takeClick();
    if (click) {
      const worldId = worldAtPoint(click.x, click.y);
      if (worldId) {
        exp.selectedWorldId = worldId;
        sfx.click();
      }
      // Jump button: bottom-right of the right panel.
      const jumpRect = { x: 950, y: 476, w: 312, h: 44 };
      if (pointInRect(click.x, click.y, jumpRect)) {
        if (jumpTo(exp, exp.selectedWorldId)) {
          landWorld(exp.selectedWorldId);
        } else {
          showToast('Cannot jump: check FUEL and the Door lock.');
        }
      }
    }
    // Number keys 1–6 select a world; Enter jumps.
    for (let i = 0; i < WORLDS.length; i++) {
      if (input.takeKey(`Digit${i + 1}`)) {
        exp.selectedWorldId = WORLDS[i].id;
        sfx.click();
      }
    }
    if (input.takeKey('Enter')) {
      if (jumpTo(exp, exp.selectedWorldId)) landWorld(exp.selectedWorldId);
    }
    if (input.takeKey('KeyR')) {
      exp.screen = 'refit';
      sfx.click();
    }
    return;
  }

  if (exp.screen === 'surface') {
    tickClocks(exp, dt, true);
    driveRover(rover, input.keys, exp, dt);
    const hit = updateStorms(field, rover, exp, dt);
    if (hit) {
      const dmg = takeStormHit(exp);
      sfx.hit();
      showToast(`STORM CELL HIT — HULL −${dmg}%`);
      if (exp.hull <= 0) {
        exp.screen = 'ending';
        exp.raceWon = false;
        exp.endedAt = Date.now();
        exp.endingLine = 'The Lantern broke apart in the storm. The signal keeps calling.';
      }
    }
    const gained = collectCrystals(field, rover, exp);
    if (gained > 0) sfx.crystal();
    const scanned = updateScan(rover, field, exp, dt);
    if (rover.scanning && now - lastScanTick > 350) {
      lastScanTick = now;
      sfx.scanTick();
    }
    if (scanned) {
      const entry = scanSite(exp, scanned.id);
      sfx.scanDone();
      if (entry && scanned.id !== 'door') {
        showToast(`FOUND: ${entry.find} — +${entry.data} DATA +${entry.ore} ORE`);
      }
      if (scanned.id === 'door') sfx.door();
      // Storm Rider: a survey finished with the storm past 80%.
      if (exp.storm >= 80) awardFeat(exp, 'storm-rider');
    }
    if (input.takeKey('KeyR')) {
      exp.screen = 'refit';
      sfx.click();
    }
    return;
  }

  if (exp.screen === 'refit') {
    const click = input.takeClick();
    if (click) {
      const refit = refitAtPoint(exp, click.x, click.y);
      if (refit) {
        if (tryBuyRefit(exp, refit.id)) {
          sfx.buy();
          showToast(`FITTED: ${refit.name.toUpperCase()}`);
        } else {
          showToast('Cannot fit that refit yet.');
        }
      }
    }
    if (input.takeKey('Escape') || input.takeKey('KeyR')) {
      exp.screen = 'chart';
      sfx.click();
    }
    return;
  }

  if (exp.screen === 'ending') {
    if (input.takeKey('Enter') || input.takeClick()) {
      exp = newExpedition(seed);
      field = null;
      rover = null;
      sfx.click();
    }
  }
}

// Playtest handle: live state for automated checks.
window.__game = {
  get exp() { return exp; },
  get field() { return field; },
  get rover() { return rover; },
  get screen() { return exp.screen; },
  landWorld,
  driveKeys: input.keys,
};
