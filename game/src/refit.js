// The refit overlay: nine upgrades in three tracks of three tiers, bought
// with ORE while the surface stays visible behind the panel. A tier can be
// bought only when the tier below it in the same track is already installed.

import { REFITS, REFIT_TRACKS } from './campaign.js';
import { sfx } from './audio.js';
import { drawButton, pointInRect } from './render.js';

export function refitTierOwned(state, track, tier) {
  return REFITS.some(
    (r) => r.track === track && r.tier === tier && state.ownedRefitIds.includes(r.id),
  );
}

export function refitStatus(state, refit) {
  if (state.ownedRefitIds.includes(refit.id)) return 'installed';
  if (refit.tier > 1 && !refitTierOwned(state, refit.track, refit.tier - 1)) return 'locked';
  if (state.ore < refit.cost) return 'poor';
  return 'buyable';
}

export function buyRefit(state, refit) {
  if (refitStatus(state, refit) !== 'buyable') {
    sfx.denied();
    return false;
  }
  state.ore -= refit.cost;
  state.ownedRefitIds.push(refit.id);
  if (refit.id === 'aegis-field') state.maxHull = 140;
  sfx.buy();
  return true;
}

export function refitCardRect(trackIndex, tierIndex) {
  return { x: 70 + trackIndex * 396, y: 196 + tierIndex * 148, w: 372, h: 132 };
}

export function refitCloseRect() {
  return { x: 490, y: 676, w: 300, h: 58 };
}

// Staged variant for the pressure screenshot: the world stays visible on the
// left while four large cards — the installed Ion Skids and the three
// unaffordable tier prizes — fill a panel on the right.
export function drawRefitSpotlight(ctx, state) {
  const panel = { x: 570, y: 130, w: 655, h: 660 };
  ctx.fillStyle = 'rgba(12,10,26,0.94)';
  ctx.beginPath();
  ctx.roundRect(panel.x, panel.y, panel.w, panel.h, 12);
  ctx.fill();
  ctx.strokeStyle = 'rgba(255,190,110,0.7)';
  ctx.lineWidth = 3;
  ctx.stroke();
  ctx.fillStyle = '#ffd9a0';
  ctx.font = 'bold 34px Georgia, serif';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText('ROVER REFITS', panel.x + 28, panel.y + 42);
  ctx.textAlign = 'right';
  ctx.fillStyle = '#ff6a5e';
  ctx.fillText(`ORE ${Math.floor(state.ore)}`, panel.x + panel.w - 28, panel.y + 42);
  ctx.textAlign = 'left';

  const featured = ['ion-skids', 'plasma-treads', 'relic-lens', 'aegis-field'];
  featured.forEach((id, i) => {
    const refit = REFITS.find((r) => r.id === id);
    const installed = state.ownedRefitIds.includes(id);
    const rect = { x: panel.x + 24, y: panel.y + 84 + i * 136, w: panel.w - 48, h: 124 };
    ctx.fillStyle = installed ? 'rgba(24,52,44,0.95)' : 'rgba(30,26,48,0.95)';
    ctx.beginPath();
    ctx.roundRect(rect.x, rect.y, rect.w, rect.h, 10);
    ctx.fill();
    ctx.strokeStyle = installed ? '#7fe8d8' : 'rgba(255,190,110,0.6)';
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.fillStyle = '#f4ead8';
    ctx.font = 'bold 30px Georgia, serif';
    ctx.fillText(refit.name, rect.x + 20, rect.y + 40);
    ctx.font = '21px Georgia, serif';
    ctx.fillStyle = '#cfc7b8';
    ctx.fillText(refit.effect, rect.x + 20, rect.y + 80);
    ctx.font = 'bold 31px Georgia, serif';
    ctx.textAlign = 'right';
    if (installed) {
      ctx.fillStyle = '#7fe8d8';
      ctx.fillText('INSTALLED', rect.x + rect.w - 20, rect.y + 62);
    } else {
      ctx.fillStyle = '#ff6a5e';
      ctx.fillText(`${refit.cost} ORE`, rect.x + rect.w - 20, rect.y + 62);
    }
    ctx.textAlign = 'left';
  });
  ctx.fillStyle = '#ffd9a0';
  ctx.font = 'bold 20px Georgia, serif';
  ctx.fillText('Every prize costs more ORE than you carry.', panel.x + 28, panel.y + panel.h - 24);
}

const TRACK_TITLES = { drive: 'DRIVE', survey: 'SURVEY', shield: 'SHIELD' };

export function drawRefitOverlay(ctx, state) {
  ctx.fillStyle = 'rgba(5,4,14,0.45)';
  ctx.fillRect(0, 0, 1280, 800);
  ctx.fillStyle = 'rgba(12,10,26,0.94)';
  ctx.beginPath();
  ctx.roundRect(40, 108, 1200, 640);
  ctx.fill();
  ctx.strokeStyle = 'rgba(255,190,110,0.7)';
  ctx.lineWidth = 3;
  ctx.stroke();

  ctx.fillStyle = '#ffd9a0';
  ctx.font = 'bold 36px Georgia, serif';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText('ROVER REFITS', 70, 152);
  ctx.textAlign = 'right';
  ctx.fillStyle = '#ffbe6e';
  ctx.fillText(`ORE ${Math.floor(state.ore)}`, 1210, 152);
  ctx.textAlign = 'left';

  REFIT_TRACKS.forEach((track, ti) => {
    ctx.fillStyle = '#7fe8d8';
    ctx.font = 'bold 22px Georgia, serif';
    ctx.fillText(TRACK_TITLES[track], 70 + ti * 396, 178 + 0, );
    const trackRefits = REFITS.filter((r) => r.track === track).sort((a, b) => a.tier - b.tier);
    trackRefits.forEach((refit, tierIdx) => {
      const rect = refitCardRect(ti, tierIdx);
      const status = refitStatus(state, refit);
      ctx.fillStyle = status === 'installed' ? 'rgba(24,52,44,0.95)' : 'rgba(30,26,48,0.95)';
      ctx.beginPath();
      ctx.roundRect(rect.x, rect.y, rect.w, rect.h, 10);
      ctx.fill();
      ctx.strokeStyle = status === 'buyable' ? '#ffbe6e' : 'rgba(160,155,180,0.45)';
      ctx.lineWidth = 2;
      ctx.stroke();
      ctx.fillStyle = '#f4ead8';
      ctx.font = 'bold 25px Georgia, serif';
      ctx.fillText(refit.name, rect.x + 18, rect.y + 34);
      ctx.font = '20px Georgia, serif';
      ctx.fillStyle = '#cfc7b8';
      ctx.fillText(refit.effect, rect.x + 18, rect.y + 66);
      ctx.font = 'bold 23px Georgia, serif';
      if (status === 'installed') {
        ctx.fillStyle = '#7fe8d8';
        ctx.fillText('INSTALLED', rect.x + 18, rect.y + 104);
      } else if (status === 'locked') {
        ctx.fillStyle = '#9a97a8';
        ctx.fillText(`LOCKED — needs tier ${refit.tier - 1}`, rect.x + 18, rect.y + 104);
      } else {
        ctx.fillStyle = status === 'buyable' ? '#ffbe6e' : '#ff6a5e';
        ctx.fillText(`${refit.cost} ORE — click to install`, rect.x + 18, rect.y + 104);
      }
    });
  });

  drawButton(ctx, refitCloseRect(), 'CLOSE (R)', { size: 23 });
}

export function refitOverlayClick(state, x, y) {
  if (pointInRect(x, y, refitCloseRect())) return 'close';
  for (let ti = 0; ti < REFIT_TRACKS.length; ti++) {
    for (let tier = 0; tier < 3; tier++) {
      const rect = refitCardRect(ti, tier);
      if (pointInRect(x, y, rect)) {
        const refit = REFITS.find((r) => r.track === REFIT_TRACKS[ti] && r.tier === tier + 1);
        return buyRefit(state, refit) ? `bought:${refit.id}` : `denied:${refit.id}`;
      }
    }
  }
  return null;
}
