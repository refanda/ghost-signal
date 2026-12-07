// The starmap: six painted planets on a star chart. From the current world
// you may jump to the next world (safe route at full FUEL, or a cheaper storm
// route that costs HULL on arrival) or fly back to any world already visited.
// Every jump feeds Capt. Vane's decode progress — the race is always visible.

import { WORLDS, FEATS } from './campaign.js';
import { sfx } from './audio.js';
import {
  addBanner, damageHull, decodePercent, earnFeat, hasRefit, spendFuel, vaneAdvances,
} from './state.js';
import { drawButton, drawPlanet, drawRaceBar, pointInRect } from './render.js';

export function stormRouteCost(world, state) {
  const base = Math.max(4, Math.round(world.jumpCost * 0.55));
  return hasRefit(state, 'ion-skids') ? Math.max(2, Math.round(base * 0.75)) : base;
}

export function safeRouteCost(world, state) {
  return hasRefit(state, 'ion-skids') ? Math.max(2, Math.round(world.jumpCost * 0.75)) : world.jumpCost;
}

export const STORM_ROUTE_HULL_TOLL = 12;

export function planetRadius(world) {
  return world.id === 'door' ? 86 : 74;
}

// Display positions on the chart. Ossuary Prime's campaign node sits low
// enough that its name and jump-cost line would fall inside the DECODE RACE
// panel (y 570–634), so it is drawn 95 px higher; Emberfall is raised 20 px
// so its DATA line clears the panel's top edge with room to spare. Click
// hit-testing uses these same positions, so drawing and input stay aligned.
export function planetPos(world) {
  if (world.id === 'ossuary') return { x: world.mapX, y: world.mapY - 95 };
  if (world.id === 'emberfall') return { x: world.mapX, y: world.mapY - 20 };
  return { x: world.mapX, y: world.mapY };
}

export function routeButtons(state, targetIndex) {
  if (targetIndex !== state.worldIndex + 1) return [];
  const world = WORLDS[targetIndex];
  return [
    { id: 'safe', rect: { x: 300, y: 660, w: 320, h: 62 }, label: `SAFE ROUTE — ${safeRouteCost(world, state)} FUEL` },
    { id: 'storm', rect: { x: 660, y: 660, w: 320, h: 62 }, label: `STORM ROUTE — ${stormRouteCost(world, state)} FUEL, −${STORM_ROUTE_HULL_TOLL} HULL` },
  ];
}

export function travelTo(state, targetIndex, route, now) {
  const target = WORLDS[targetIndex];
  const forward = targetIndex === state.worldIndex + 1;
  let cost = 0;
  if (forward) {
    cost = route === 'storm' ? stormRouteCost(target, state) : safeRouteCost(target, state);
  } else if (targetIndex > state.worldIndex + 1) {
    return false; // cannot skip ahead
  }
  if (state.fuel < cost) {
    sfx.denied();
    return false;
  }
  spendFuel(state, cost);
  if (forward && route === 'storm') damageHull(state, STORM_ROUTE_HULL_TOLL);
  state.worldIndex = targetIndex;
  state.jumpsMade += 1;
  if (forward) vaneAdvances(state, 6);
  state.worldHullStart = state.hull;
  state.worldStormDamage = false;
  sfx.jump();
  if (target.id === 'thale') earnFeat(state, FEATS.find((f) => f.id === 'far-reach'), now);
  if (target.id === 'emberfall') earnFeat(state, FEATS.find((f) => f.id === 'deep-reach'), now);
  if (target.id === 'door') earnFeat(state, FEATS.find((f) => f.id === 'door-knocker'), now);
  addBanner(state, `ARRIVED: ${target.name.toUpperCase()}`, target.blurb, now, 3);
  return true;
}

function dataPotential(world, state) {
  return world.sites
    .filter((s) => !state.scannedSiteIds.includes(s.id))
    .reduce((sum, s) => sum + s.data, 0);
}

export function drawStarmap(ctx, state, now, selectedIndex) {
  ctx.fillStyle = '#070818';
  ctx.fillRect(0, 0, 1280, 800);
  // starfield (fixed pseudo-random points, stable between frames)
  let s = 1234567;
  const rand = () => {
    s = (s * 1664525 + 1013904223) % 4294967296;
    return s / 4294967296;
  };
  ctx.fillStyle = 'rgba(255,255,255,0.75)';
  for (let i = 0; i < 170; i++) {
    const x = rand() * 1280;
    const y = rand() * 800;
    const r = rand() * 1.7 + 0.4;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.fillStyle = '#ffd9a0';
  ctx.font = 'bold 40px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('STAR MAP — THE PALE REACH', 640, 52);
  ctx.font = 'bold 23px Georgia, serif';
  ctx.fillStyle = '#f4ead8';
  ctx.fillText(
    `FUEL ${Math.floor(state.fuel)} · ORE ${Math.floor(state.ore)} · DATA ${Math.floor(state.data)}/120 · HULL ${Math.ceil(state.hull)}`,
    640, 92,
  );

  // route lines between consecutive worlds
  ctx.strokeStyle = 'rgba(255,190,110,0.4)';
  ctx.lineWidth = 3;
  ctx.setLineDash([10, 8]);
  ctx.beginPath();
  WORLDS.forEach((w, i) => {
    const p = planetPos(w);
    if (i === 0) ctx.moveTo(p.x, p.y);
    else ctx.lineTo(p.x, p.y);
  });
  ctx.stroke();
  ctx.setLineDash([]);

  WORLDS.forEach((world, i) => {
    const isCurrent = i === state.worldIndex;
    const isNext = i === state.worldIndex + 1;
    const visited = i < state.worldIndex;
    const bob = isCurrent ? Math.sin(now * 2) * 5 : 0;
    const pos = planetPos(world);
    drawPlanet(ctx, world.planet, pos.x, pos.y + bob, planetRadius(world));
    if (isCurrent) {
      ctx.strokeStyle = '#7fe8d8';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.arc(pos.x, pos.y + bob, planetRadius(world) + 10, 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.font = 'bold 25px Georgia, serif';
    ctx.fillStyle = isCurrent ? '#7fe8d8' : '#ffd9a0';
    ctx.fillText(world.name, pos.x, pos.y + planetRadius(world) + 28);
    ctx.font = 'bold 19px Georgia, serif';
    ctx.fillStyle = '#f4ead8';
    if (isCurrent) ctx.fillText('YOU ARE HERE', pos.x, pos.y + planetRadius(world) + 56);
    else if (isNext) ctx.fillText(`JUMP ${world.jumpCost} FUEL · +${dataPotential(world, state)} DATA`, pos.x, pos.y + planetRadius(world) + 56);
    else if (visited) ctx.fillText('CHARTED — free return', pos.x, pos.y + planetRadius(world) + 56);
    else ctx.fillText(`+${dataPotential(world, state)} DATA awaits`, pos.x, pos.y + planetRadius(world) + 56);
    if (selectedIndex === i && isNext) {
      ctx.strokeStyle = '#ff6a5e';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(pos.x, pos.y, planetRadius(world) + 18, 0, Math.PI * 2);
      ctx.stroke();
    }
  });

  drawRaceBar(ctx, state, decodePercent(state), 240, 570, 800);
  const buttons = routeButtons(state, selectedIndex);
  for (const b of buttons) {
    drawButton(ctx, b.rect, b.label, { size: 20, fill: b.id === 'storm' ? 'rgba(70,22,18,0.95)' : undefined });
  }
  drawButton(ctx, { x: 1030, y: 660, w: 220, h: 62 }, 'BACK (M)', { size: 21 });
  if (buttons.length === 0) {
    ctx.font = 'bold 21px Georgia, serif';
    ctx.fillStyle = '#ffd9a0';
    ctx.fillText('Click the next world to plot a jump — or a charted world to return free.', 500, 691);
  }
}

export function starmapClick(state, x, y, selectedIndex, now) {
  if (pointInRect(x, y, { x: 1030, y: 660, w: 220, h: 62 })) return { type: 'back' };
  for (const b of routeButtons(state, selectedIndex)) {
    if (pointInRect(x, y, b.rect)) {
      const ok = travelTo(state, selectedIndex, b.id, now);
      return { type: ok ? 'travelled' : 'denied', index: selectedIndex };
    }
  }
  for (let i = 0; i < WORLDS.length; i++) {
    const w = WORLDS[i];
    const p = planetPos(w);
    if (Math.hypot(x - p.x, y - p.y) <= planetRadius(w) + 14) {
      if (i === state.worldIndex) return { type: 'none' };
      if (i < state.worldIndex) {
        travelTo(state, i, 'safe', now);
        return { type: 'travelled', index: i };
      }
      if (i === state.worldIndex + 1) return { type: 'select', index: i };
      return { type: 'none' };
    }
  }
  return { type: 'none' };
}
