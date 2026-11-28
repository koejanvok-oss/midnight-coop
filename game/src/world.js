// Midnight Coop — the farmyard at night: layout and geometry.
// One job: describe where everything sits, and answer "can the farmer see
// through here?" and "does this circle bump into that wall?"

import { WORLD_W, WORLD_H } from './config.js';

// A hay bale is a solid rectangle that also blocks the farmer's line of sight.
function bale(x, y, w, h) {
  return { x, y, w, h };
}

export function buildWorld() {
  return {
    // The turkey's coop, bottom-left: where every run starts.
    coop: { x: 60, y: 560, w: 120, h: 110 },
    // The farmhouse, bottom-right, with the oven glowing beside it.
    farmhouse: { x: 1010, y: 540, w: 210, h: 130 },
    oven: { x: 985, y: 470, w: 74, h: 62 },
    // The chopping block in the middle of the yard, carving knife on top.
    choppingBlock: { x: 614, y: 344, w: 72, h: 52 },
    // The forest gate, top-right corner: the way out.
    gate: { x: 1150, y: 18, w: 112, h: 44 },
    // Golden corn cobs to collect before the gate will open.
    cornSpots: [
      { x: 300, y: 118 },
      { x: 1000, y: 330 },
      { x: 520, y: 630 },
    ],
    hayBales: [
      bale(330, 210, 92, 58),
      bale(700, 500, 92, 58),
      bale(880, 170, 92, 58),
      bale(430, 420, 70, 46),
      bale(180, 330, 70, 46),
    ],
    // The farmer's patrol loop around the yard.
    patrol: [
      { x: 250, y: 170 },
      { x: 940, y: 160 },
      { x: 1040, y: 470 },
      { x: 520, y: 560 },
      { x: 250, y: 380 },
    ],
    bounds: { x: 0, y: 0, w: WORLD_W, h: WORLD_H },
  };
}

// --- geometry helpers -------------------------------------------------------

export function clampToBounds(pos, radius, bounds) {
  pos.x = Math.max(bounds.x + radius, Math.min(bounds.x + bounds.w - radius, pos.x));
  pos.y = Math.max(bounds.y + radius, Math.min(bounds.y + bounds.h - radius, pos.y));
}

// Push a circle out of a solid rectangle. Returns true when a push happened.
export function pushCircleOutOfRect(pos, radius, rect) {
  const nearestX = Math.max(rect.x, Math.min(pos.x, rect.x + rect.w));
  const nearestY = Math.max(rect.y, Math.min(pos.y, rect.y + rect.h));
  const dx = pos.x - nearestX;
  const dy = pos.y - nearestY;
  const distSq = dx * dx + dy * dy;
  if (distSq >= radius * radius) return false;
  if (distSq === 0) {
    // Centre inside the rectangle: push out along the smallest exit.
    const left = pos.x - rect.x;
    const right = rect.x + rect.w - pos.x;
    const top = pos.y - rect.y;
    const bottom = rect.y + rect.h - pos.y;
    const min = Math.min(left, right, top, bottom);
    if (min === left) pos.x = rect.x - radius;
    else if (min === right) pos.x = rect.x + rect.w + radius;
    else if (min === top) pos.y = rect.y - radius;
    else pos.y = rect.y + rect.h + radius;
    return true;
  }
  const dist = Math.sqrt(distSq);
  pos.x = nearestX + (dx / dist) * radius;
  pos.y = nearestY + (dy / dist) * radius;
  return true;
}

function segmentsCross(ax, ay, bx, by, cx, cy, dx, dy) {
  const d1 = (dx - cx) * (ay - cy) - (dy - cy) * (ax - cx);
  const d2 = (dx - cx) * (by - cy) - (dy - cy) * (bx - cx);
  const d3 = (bx - ax) * (cy - ay) - (by - ay) * (cx - ax);
  const d4 = (bx - ax) * (dy - ay) - (by - ay) * (dx - ax);
  return ((d1 > 0) !== (d2 > 0)) && ((d3 > 0) !== (d4 > 0));
}

function segmentHitsRect(x1, y1, x2, y2, rect) {
  if (x1 >= rect.x && x1 <= rect.x + rect.w && y1 >= rect.y && y1 <= rect.y + rect.h) return true;
  if (x2 >= rect.x && x2 <= rect.x + rect.w && y2 >= rect.y && y2 <= rect.y + rect.h) return true;
  const rx = rect.x;
  const ry = rect.y;
  const rw = rect.x + rect.w;
  const rh = rect.y + rect.h;
  return (
    segmentsCross(x1, y1, x2, y2, rx, ry, rw, ry) ||
    segmentsCross(x1, y1, x2, y2, rw, ry, rw, rh) ||
    segmentsCross(x1, y1, x2, y2, rw, rh, rx, rh) ||
    segmentsCross(x1, y1, x2, y2, rx, rh, rx, ry)
  );
}

// True when no hay bale stands between the two points.
export function hasLineOfSight(x1, y1, x2, y2, hayBales) {
  for (const baleRect of hayBales) {
    if (segmentHitsRect(x1, y1, x2, y2, baleRect)) return false;
  }
  return true;
}

export function distance(ax, ay, bx, by) {
  return Math.hypot(bx - ax, by - ay);
}

// Smallest absolute difference between two angles, in radians.
export function angleDifference(a, b) {
  let d = a - b;
  while (d > Math.PI) d -= Math.PI * 2;
  while (d < -Math.PI) d += Math.PI * 2;
  return Math.abs(d);
}
