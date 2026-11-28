// Midnight Coop — the game loop and the rules that hold it together.
// One job: own the game state, step it forward, and hand it to the renderer.
// The turkey sneaks across a dark farmyard, collects 3 golden corn, and
// escapes through the forest gate before the farmer catches it.

import {
  WORLD_W,
  WORLD_H,
  TURKEY_SPEED,
  TURKEY_RADIUS,
  FARMER_RADIUS,
  GOBBLE_COOLDOWN,
  OVEN_HEAT_RADIUS,
  KNIFE_HAZARD_RADIUS,
  HURT_INVULNERABLE_TIME,
  CORN_SCORE,
  ESCAPE_SCORE,
  STEALTH_BONUS,
  START_FEATHERS,
} from './config.js';
import { buildWorld, clampToBounds, pushCircleOutOfRect, distance } from './world.js';
import { createFarmer, updateFarmer, distractFarmer, farmerSeesTurkey } from './farmer.js';
import { createInput } from './input.js';
import { createSound } from './audio.js';
import { drawScene } from './render.js';
import { readShotParam, applyShot } from './shots.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');

// Fixed decoration, seeded once so the yard looks the same every run.
function scatter(seed, count, minX, maxX, minY, maxY) {
  const points = [];
  let s = seed;
  for (let i = 0; i < count; i++) {
    s = (s * 16807) % 2147483647;
    const x = minX + (s / 2147483647) * (maxX - minX);
    s = (s * 16807) % 2147483647;
    const y = minY + (s / 2147483647) * (maxY - minY);
    points.push({ x, y });
  }
  return points;
}

function freshState() {
  const world = buildWorld();
  return {
    world,
    phase: 'title', // title | playing | caughtFlash | escaped | over
    time: 0,
    elapsed: 0,
    score: 0,
    cornCollected: 0,
    corn: world.cornSpots.map((spot) => ({ x: spot.x, y: spot.y, taken: false })),
    gateOpen: false,
    alert: 0,
    feathers: START_FEATHERS,
    wasCaught: false,
    gobbleCooldown: 0,
    gobbleRings: [],
    caughtTimer: 0,
    stars: scatter(12345, 90, 0, WORLD_W, 0, 300).map((p) => ({ ...p, twinkle: 0.3 + Math.random() * 0.7 })),
    tufts: scatter(777, 70, 20, WORLD_W - 20, 90, WORLD_H - 20),
    pines: scatter(999, 9, 1150, 1270, 0, 40),
    turkey: { x: 120, y: 615, facing: 0, invulnerable: 0 },
    farmer: createFarmer(world.patrol),
  };
}

const state = freshState();
const input = createInput(canvas);
const sound = createSound();

function startGame() {
  const keepStars = state.stars;
  const keepTufts = state.tufts;
  const keepPines = state.pines;
  Object.assign(state, freshState());
  state.stars = keepStars;
  state.tufts = keepTufts;
  state.pines = keepPines;
  state.phase = 'playing';
  sound.unlock();
}

function currentScore() {
  let total = state.cornCollected * CORN_SCORE;
  if (state.phase === 'escaped') {
    total += ESCAPE_SCORE;
    total += Math.max(0, 900 - Math.floor(state.elapsed) * 5);
    if (!state.wasCaught) total += STEALTH_BONUS;
  }
  return total;
}

function loseFeather(reason) {
  if (state.turkey.invulnerable > 0) return;
  state.feathers -= 1;
  state.wasCaught = true;
  state.turkey.invulnerable = HURT_INVULNERABLE_TIME;
  sound.caught();
  if (state.feathers <= 0) {
    state.phase = 'over';
    state.score = currentScore();
    return;
  }
  if (reason === 'caught') {
    // The farmer drags the turkey back to the coop; the run continues.
    state.phase = 'caughtFlash';
    state.caughtTimer = 1.4;
    state.alert = 0;
    state.farmer.mode = 'patrol';
    state.farmer.investigateTarget = null;
  } else {
    // Oven or knife: a knockback away from the hazard, then keep sneaking.
    const hx = reason === 'oven' ? state.world.oven.x + 37 : state.world.choppingBlock.x + 36;
    const hy = reason === 'oven' ? state.world.oven.y + 31 : state.world.choppingBlock.y + 26;
    const dx = state.turkey.x - hx;
    const dy = state.turkey.y - hy;
    const dist = Math.hypot(dx, dy) || 1;
    state.turkey.x += (dx / dist) * 70;
    state.turkey.y += (dy / dist) * 70;
    clampToBounds(state.turkey, TURKEY_RADIUS, state.world.bounds);
  }
}

function tryGobble() {
  if (state.gobbleCooldown > 0) return;
  state.gobbleCooldown = GOBBLE_COOLDOWN;
  sound.gobble();
  const point = input.clickPoint || { x: state.turkey.x + 60, y: state.turkey.y };
  state.gobbleRings.push({ x: point.x, y: point.y, age: 0 });
  distractFarmer(state.farmer, point);
  input.clickPoint = null;
}

function updatePlaying(dt) {
  state.elapsed += dt;
  state.gobbleCooldown = Math.max(0, state.gobbleCooldown - dt);
  state.turkey.invulnerable = Math.max(0, state.turkey.invulnerable - dt);
  for (const ring of state.gobbleRings) ring.age += dt;
  state.gobbleRings = state.gobbleRings.filter((ring) => ring.age < 0.9);

  // Move the turkey, then push it out of anything solid.
  const move = input.moveVector();
  if (move.x !== 0 || move.y !== 0) {
    state.turkey.facing = Math.atan2(move.y, move.x);
    state.turkey.x += move.x * TURKEY_SPEED * dt;
    state.turkey.y += move.y * TURKEY_SPEED * dt;
  }
  clampToBounds(state.turkey, TURKEY_RADIUS, state.world.bounds);
  for (const baleRect of state.world.hayBales) {
    pushCircleOutOfRect(state.turkey, TURKEY_RADIUS, baleRect);
  }
  pushCircleOutOfRect(state.turkey, TURKEY_RADIUS, state.world.coop);
  pushCircleOutOfRect(state.turkey, TURKEY_RADIUS, state.world.farmhouse);
  pushCircleOutOfRect(state.turkey, TURKEY_RADIUS, state.world.oven);
  pushCircleOutOfRect(state.turkey, TURKEY_RADIUS, state.world.choppingBlock);

  // The farmer watches, patrols, chases, or investigates.
  const wasSeen = farmerSeesTurkey(state.farmer, state.turkey, state.world);
  const result = updateFarmer(state.farmer, dt, state.turkey, state.world, state.alert);
  state.alert = result.alert;
  if (result.seen && !wasSeen && state.alert < 60) sound.spotted();
  if (result.seen && state.alert >= 60 && state.farmer.mode === 'chase') {
    // The chase itself is the warning; no extra sound every frame.
  }

  // Caught in the open with a full alert meter.
  if (state.alert >= 100) {
    loseFeather('caught');
    return;
  }

  // The oven's heat and the carving knife are hazards, not walls.
  const ovenCx = state.world.oven.x + state.world.oven.w / 2;
  const ovenCy = state.world.oven.y + state.world.oven.h / 2;
  if (distance(state.turkey.x, state.turkey.y, ovenCx, ovenCy) < OVEN_HEAT_RADIUS - 12) {
    loseFeather('oven');
    if (state.phase !== 'playing') return;
  }
  const knifeCx = state.world.choppingBlock.x + state.world.choppingBlock.w / 2;
  const knifeCy = state.world.choppingBlock.y + state.world.choppingBlock.h / 2;
  if (distance(state.turkey.x, state.turkey.y, knifeCx, knifeCy) < KNIFE_HAZARD_RADIUS - 8) {
    loseFeather('knife');
    if (state.phase !== 'playing') return;
  }

  // Corn: collect all three and the forest gate swings open.
  for (const corn of state.corn) {
    if (!corn.taken && distance(state.turkey.x, state.turkey.y, corn.x, corn.y) < 30) {
      corn.taken = true;
      state.cornCollected += 1;
      state.farmer.heat = state.cornCollected;
      sound.pickup();
      if (state.cornCollected >= 3) {
        state.gateOpen = true;
        sound.gateOpen();
      }
    }
  }
  state.score = state.cornCollected * CORN_SCORE;

  // Escape: reach the open gate with all three corn.
  if (state.gateOpen) {
    const gate = state.world.gate;
    if (
      state.turkey.x > gate.x - 10 &&
      state.turkey.x < gate.x + gate.w + 10 &&
      state.turkey.y < gate.h + 20
    ) {
      state.phase = 'escaped';
      state.score = currentScore();
      sound.escape();
    }
  }

  // Gobble: a click anywhere, or Space, distracts the farmer.
  if (input.gobblePressed) tryGobble();
}

function update(dt) {
  state.time += dt;
  if (state.phase === 'title') {
    if (input.enterPressed || input.clickPoint) {
      input.clickPoint = null;
      startGame();
    }
  } else if (state.phase === 'playing') {
    updatePlaying(dt);
  } else if (state.phase === 'caughtFlash') {
    state.caughtTimer -= dt;
    if (state.caughtTimer <= 0) {
      state.turkey.x = 120;
      state.turkey.y = 615;
      state.turkey.invulnerable = HURT_INVULNERABLE_TIME;
      state.phase = 'playing';
    }
  } else if (state.phase === 'escaped' || state.phase === 'over') {
    if (input.restartPressed || input.clickPoint) {
      input.clickPoint = null;
      startGame();
    }
  }
  input.endFrame();
}

let last = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  update(dt);
  drawScene(ctx, state);
  requestAnimationFrame(frame);
}

// Debug handle for play-testing (read-only inspection of the live state).
window.__midnightCoop = { state, input };

const shot = readShotParam();
if (shot) {
  applyShot(state, shot);
  // A frozen scene: draw once, no loop, so the capture is deterministic.
  drawScene(ctx, state);
  document.title = `Midnight Coop — shot ${shot}`;
} else {
  requestAnimationFrame(frame);
}
