// GHOST SIGNAL — the surface screen: drive the rover, scan beacon sites,
// dodge storm cells. The screen the cover screenshot is taken from.

import { GROUND_Y, scanTarget, sitesOfWorld, worldOf } from './state.js';
import { SITES, WORLDS } from './campaign.js';
import {
  drawBanner, drawBeacon, drawEndOverlay, drawFooter, drawHud,
  drawLandmark, drawLogPanel, drawObjective, drawRaceBars, drawRibArches,
  drawRover, drawScanBeam, drawSky, drawStormCell, drawTerrain, rr, text,
} from './render.js';

export function drawSurface(ctx, state) {
  const world = WORLDS[state.worldIndex];
  const t = state.frozen ? state.shotTime : state.time;
  drawSky(ctx, world, t);
  drawTerrain(ctx, world);
  drawRibArches(ctx, world);

  // storm cells drift behind the rover and the sites
  for (const cell of state.stormCells) drawStormCell(ctx, cell, t);

  // site landmarks + beacon rings, with their name and reward on the label.
  // Labels stagger in height so neighbours never collide.
  const worldSites = sitesOfWorld(state.worldIndex);
  for (let i = 0; i < worldSites.length; i++) {
    const site = worldSites[i];
    const scanned = state.scanned.has(site.id);
    const isTarget = state.scan && state.scan.siteId === site.id;
    const locked = site.door && state.data < 120;
    drawLandmark(ctx, site, world, t);
    drawBeacon(ctx, site, scanned, isTarget ? state.scan.progress : 0, locked, t);
    const label = site.door
      ? (state.data >= 120 ? `${site.name} — SCAN IT` : `${site.name} — needs 120 DATA`)
      : `${site.name} · +${site.data}/+${site.ore}`;
    const labelY = site.door ? 316 : 396 - (i % 2) * 56;
    ctx.font = 'bold 15px monospace';
    const labelW = ctx.measureText(label).width + 20;
    ctx.fillStyle = 'rgba(8,10,24,0.78)';
    rr(ctx, site.x - labelW / 2, labelY - 18, labelW, 26, 8);
    ctx.fill();
    text(ctx, label, site.x, labelY, 15, scanned ? '#7dffa8' : '#ffffff', 'center');
  }

  // the rover, large, with a scan beam to its target while it scans
  const rover = state.rover;
  const target = state.scan ? SITES.find((s) => s.id === state.scan.siteId) : scanTarget(state);
  if (target && state.scan && !state.scan.locked) {
    drawScanBeam(ctx, rover.x + 40 * rover.facing, rover.y - 60, target.x, GROUND_Y - 60, state.scan.progress);
  }
  drawRover(ctx, rover.x, rover.y, rover.facing, t, 1);

  // interface: HUD, log, race, objective, footer, banner
  drawHud(ctx, state);
  drawLogPanel(ctx, state);
  drawRaceBars(ctx, state, 16, 730, 560);
  drawObjective(ctx, state);
  drawFooter(ctx, state);
  drawBanner(ctx, state);

  if (state.won || state.lost) drawEndOverlay(ctx, state);
  void worldOf;
}
