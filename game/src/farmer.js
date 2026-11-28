// Midnight Coop — the farmer: patrol, chase, and the lantern cone.
// One job: decide what the farmer does and whether he can see the turkey.

import {
  FARMER_PATROL_SPEED,
  FARMER_CHASE_SPEED,
  FARMER_INVESTIGATE_SPEED,
  VISION_RANGE,
  VISION_HALF_ANGLE,
  ALERT_RISE_CLOSE,
  ALERT_RISE_FAR,
  ALERT_DECAY,
  ALERT_DECAY_DISTRACTED,
  CHASE_START,
  CHASE_END,
  INVESTIGATE_TIME,
  GOBBLE_RADIUS,
} from './config.js';
import { distance, angleDifference, hasLineOfSight } from './world.js';

export function createFarmer(patrol) {
  return {
    x: patrol[0].x,
    y: patrol[0].y,
    facing: 0,
    mode: 'patrol', // patrol | chase | investigate
    waypointIndex: 1,
    investigateTarget: null,
    investigateTimer: 0,
    lookTimer: 0,
    // Difficulty grows as corn is collected: 0, 1, 2, 3.
    heat: 0,
  };
}

function patrolSpeed(farmer) {
  return FARMER_PATROL_SPEED * (1 + 0.12 * farmer.heat);
}

function chaseSpeed(farmer) {
  return FARMER_CHASE_SPEED * (1 + 0.06 * farmer.heat);
}

function moveToward(farmer, tx, ty, speed, dt) {
  const dx = tx - farmer.x;
  const dy = ty - farmer.y;
  const dist = Math.hypot(dx, dy);
  if (dist < 1) return true;
  const step = Math.min(dist, speed * dt);
  farmer.x += (dx / dist) * step;
  farmer.y += (dy / dist) * step;
  farmer.facing = Math.atan2(dy, dx);
  return step >= dist;
}

// Can the farmer see the turkey right now? Inside the lantern cone, in
// range, and with no hay bale between them.
export function farmerSeesTurkey(farmer, turkey, world) {
  const dist = distance(farmer.x, farmer.y, turkey.x, turkey.y);
  if (dist > VISION_RANGE) return false;
  const angleToTurkey = Math.atan2(turkey.y - farmer.y, turkey.x - farmer.x);
  if (angleDifference(angleToTurkey, farmer.facing) > VISION_HALF_ANGLE) return false;
  return hasLineOfSight(farmer.x, farmer.y, turkey.x, turkey.y, world.hayBales);
}

// The farmer hears a gobble and walks over to check it out.
export function distractFarmer(farmer, point) {
  if (distance(farmer.x, farmer.y, point.x, point.y) > GOBBLE_RADIUS) return false;
  if (farmer.mode === 'chase') return false;
  farmer.mode = 'investigate';
  farmer.investigateTarget = { x: point.x, y: point.y };
  farmer.investigateTimer = INVESTIGATE_TIME;
  farmer.lookTimer = 0;
  return true;
}

export function updateFarmer(farmer, dt, turkey, world, alert) {
  const seen = farmerSeesTurkey(farmer, turkey, world);
  let newAlert = alert;

  if (farmer.mode === 'investigate') {
    newAlert = Math.max(0, alert - ALERT_DECAY_DISTRACTED * dt);
    if (farmer.investigateTarget) {
      const arrived = moveToward(
        farmer,
        farmer.investigateTarget.x,
        farmer.investigateTarget.y,
        FARMER_INVESTIGATE_SPEED,
        dt,
      );
      if (arrived) {
        farmer.investigateTarget = null;
        farmer.lookTimer = 1.1;
      }
    } else {
      farmer.lookTimer -= dt;
      farmer.facing += dt * 1.6; // scans the dark, looking around
      if (farmer.lookTimer <= 0) farmer.mode = 'patrol';
    }
    farmer.investigateTimer -= dt;
    if (farmer.investigateTimer <= 0 && farmer.mode === 'investigate') {
      farmer.mode = 'patrol';
      farmer.investigateTarget = null;
    }
    if (seen) {
      // Spotted mid-investigation: the chase is on.
      farmer.mode = 'chase';
    }
    return { alert: newAlert, seen };
  }

  if (seen) {
    const dist = distance(farmer.x, farmer.y, turkey.x, turkey.y);
    const rate = dist < VISION_RANGE * 0.55 ? ALERT_RISE_CLOSE : ALERT_RISE_FAR;
    newAlert = Math.min(100, alert + rate * (1 + 0.15 * farmer.heat) * dt);
    if (newAlert >= CHASE_START && farmer.mode !== 'chase') farmer.mode = 'chase';
  } else {
    newAlert = Math.max(0, alert - ALERT_DECAY * dt);
    if (farmer.mode === 'chase' && newAlert < CHASE_END) farmer.mode = 'patrol';
  }

  if (farmer.mode === 'chase') {
    moveToward(farmer, turkey.x, turkey.y, chaseSpeed(farmer), dt);
  } else {
    const target = world.patrol[farmer.waypointIndex];
    const arrived = moveToward(farmer, target.x, target.y, patrolSpeed(farmer), dt);
    if (arrived) farmer.waypointIndex = (farmer.waypointIndex + 1) % world.patrol.length;
  }

  return { alert: newAlert, seen };
}
