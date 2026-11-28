// Midnight Coop — everything the player sees, drawn on one canvas.
// One job: turn the game state into the night farmyard, the HUD, and the
// title and end screens. No game logic lives here.

import { WORLD_W, WORLD_H, PALETTE, VISION_RANGE, VISION_HALF_ANGLE, OVEN_HEAT_RADIUS, KNIFE_HAZARD_RADIUS, CHASE_START, FARMER_RADIUS } from './config.js';

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function drawMoon(ctx) {
  ctx.save();
  const glow = ctx.createRadialGradient(170, 64, 8, 170, 64, 90);
  glow.addColorStop(0, 'rgba(245, 238, 218, 0.35)');
  glow.addColorStop(1, 'rgba(245, 238, 218, 0)');
  ctx.fillStyle = glow;
  ctx.fillRect(70, -26, 200, 180);
  ctx.fillStyle = PALETTE.moon;
  ctx.beginPath();
  ctx.arc(170, 64, 30, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = 'rgba(180, 170, 140, 0.5)';
  ctx.beginPath();
  ctx.arc(160, 56, 6, 0, Math.PI * 2);
  ctx.arc(182, 74, 4, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawStars(ctx, stars) {
  ctx.save();
  for (const star of stars) {
    ctx.globalAlpha = star.twinkle;
    ctx.fillStyle = '#e8ecff';
    ctx.fillRect(star.x, star.y, 2, 2);
  }
  ctx.restore();
}

function drawGround(ctx, state) {
  ctx.fillStyle = PALETTE.night;
  ctx.fillRect(0, 0, WORLD_W, WORLD_H);
  // Mown-grass bands across the yard.
  ctx.fillStyle = PALETTE.grass;
  for (let i = 0; i < 6; i += 2) {
    ctx.fillRect(0, i * 120, WORLD_W, 120);
  }
  // Dirt paths: coop to chopping block to farmhouse.
  ctx.strokeStyle = PALETTE.dirt;
  ctx.lineCap = 'round';
  ctx.lineWidth = 34;
  ctx.beginPath();
  ctx.moveTo(120, 615);
  ctx.lineTo(650, 380);
  ctx.lineTo(1040, 560);
  ctx.stroke();
  ctx.strokeStyle = PALETTE.dirtLight;
  ctx.lineWidth = 24;
  ctx.beginPath();
  ctx.moveTo(120, 615);
  ctx.lineTo(650, 380);
  ctx.lineTo(1040, 560);
  ctx.stroke();
  // Grass tufts.
  ctx.fillStyle = PALETTE.grassTuft;
  for (const tuft of state.tufts) {
    ctx.beginPath();
    ctx.moveTo(tuft.x - 5, tuft.y);
    ctx.lineTo(tuft.x, tuft.y - 9);
    ctx.lineTo(tuft.x + 5, tuft.y);
    ctx.fill();
  }
  // Fence along the top edge, with a gap at the forest gate.
  ctx.fillStyle = PALETTE.fenceDark;
  ctx.fillRect(0, 8, WORLD_W, 10);
  ctx.fillStyle = PALETTE.fence;
  for (let x = 14; x < WORLD_W; x += 46) {
    if (x > 1120 && x < 1280) continue; // the gate opening
    ctx.fillRect(x, 0, 8, 26);
  }
  // Forest beyond the gate: dark pines along the top-right corner.
  ctx.fillStyle = '#0e2418';
  for (const tree of state.pines) {
    ctx.beginPath();
    ctx.moveTo(tree.x, tree.y - 26);
    ctx.lineTo(tree.x - 16, tree.y + 8);
    ctx.lineTo(tree.x + 16, tree.y + 8);
    ctx.closePath();
    ctx.fill();
  }
}

function drawCoop(ctx, coop) {
  ctx.save();
  ctx.fillStyle = PALETTE.coop;
  ctx.fillRect(coop.x, coop.y, coop.w, coop.h);
  ctx.fillStyle = PALETTE.coopRoof;
  ctx.beginPath();
  ctx.moveTo(coop.x - 8, coop.y);
  ctx.lineTo(coop.x + coop.w / 2, coop.y - 34);
  ctx.lineTo(coop.x + coop.w + 8, coop.y);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#241608';
  roundRect(ctx, coop.x + 42, coop.y + 58, 36, 52, 4);
  ctx.fill();
  ctx.fillStyle = '#ffd76a';
  ctx.font = 'bold 13px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('COOP', coop.x + coop.w / 2, coop.y + 34);
  ctx.restore();
}

function drawFarmhouseAndOven(ctx, world, time) {
  const house = world.farmhouse;
  ctx.save();
  ctx.fillStyle = PALETTE.farmhouse;
  ctx.fillRect(house.x, house.y, house.w, house.h);
  ctx.fillStyle = PALETTE.farmhouseRoof;
  ctx.beginPath();
  ctx.moveTo(house.x - 10, house.y);
  ctx.lineTo(house.x + house.w / 2, house.y - 40);
  ctx.lineTo(house.x + house.w + 10, house.y);
  ctx.closePath();
  ctx.fill();
  // Warm windows.
  ctx.fillStyle = '#ffca6a';
  ctx.fillRect(house.x + 24, house.y + 44, 34, 30);
  ctx.fillRect(house.x + 130, house.y + 44, 34, 30);
  ctx.fillStyle = '#2c2118';
  ctx.fillRect(house.x + 39, house.y + 44, 4, 30);
  ctx.fillRect(house.x + 145, house.y + 44, 4, 30);

  // The oven beside the house: a glowing, dangerous mouth of fire.
  const oven = world.oven;
  const flicker = 0.75 + 0.25 * Math.sin(time * 9) * Math.sin(time * 5.3);
  const glow = ctx.createRadialGradient(
    oven.x + oven.w / 2, oven.y + oven.h / 2, 8,
    oven.x + oven.w / 2, oven.y + oven.h / 2, OVEN_HEAT_RADIUS,
  );
  glow.addColorStop(0, `rgba(255, 122, 26, ${0.55 * flicker})`);
  glow.addColorStop(1, 'rgba(255, 122, 26, 0)');
  ctx.fillStyle = glow;
  ctx.beginPath();
  ctx.arc(oven.x + oven.w / 2, oven.y + oven.h / 2, OVEN_HEAT_RADIUS, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#3a3a40';
  roundRect(ctx, oven.x, oven.y, oven.w, oven.h, 8);
  ctx.fill();
  ctx.fillStyle = PALETTE.ovenCore;
  roundRect(ctx, oven.x + 10, oven.y + 14, oven.w - 20, oven.h - 26, 6);
  ctx.fill();
  ctx.fillStyle = '#7a1e0e';
  ctx.beginPath();
  ctx.arc(oven.x + oven.w / 2, oven.y + oven.h - 8, 7, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#ffca6a';
  ctx.font = 'bold 11px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('OVEN — HOT!', oven.x + oven.w / 2, oven.y - 8);
  ctx.restore();
}

function drawChoppingBlock(ctx, world, time) {
  const block = world.choppingBlock;
  ctx.save();
  // The knife's glint pulses so the hazard reads at a glance.
  const glint = 0.35 + 0.3 * Math.abs(Math.sin(time * 3));
  ctx.strokeStyle = `rgba(255, 210, 62, ${glint})`;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(block.x + block.w / 2, block.y + block.h / 2, KNIFE_HAZARD_RADIUS, 0, Math.PI * 2);
  ctx.setLineDash([6, 8]);
  ctx.stroke();
  ctx.setLineDash([]);
  ctx.fillStyle = '#7a5a34';
  roundRect(ctx, block.x, block.y, block.w, block.h, 6);
  ctx.fill();
  ctx.fillStyle = '#9c7648';
  roundRect(ctx, block.x + 4, block.y + 4, block.w - 8, block.h - 8, 4);
  ctx.fill();
  // The carving knife, blade catching the moonlight.
  ctx.save();
  ctx.translate(block.x + block.w / 2, block.y + block.h / 2);
  ctx.rotate(-0.6);
  ctx.fillStyle = PALETTE.knifeSteel;
  ctx.beginPath();
  ctx.moveTo(-26, -5);
  ctx.lineTo(14, -5);
  ctx.lineTo(26, 0);
  ctx.lineTo(14, 5);
  ctx.lineTo(-26, 5);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#4a2c14';
  ctx.fillRect(-40, -5, 15, 10);
  ctx.restore();
  ctx.fillStyle = '#ffca6a';
  ctx.font = 'bold 11px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('CARVING KNIFE', block.x + block.w / 2, block.y - 8);
  ctx.restore();
}

function drawHayBale(ctx, baleRect) {
  ctx.save();
  ctx.fillStyle = PALETTE.hayDark;
  roundRect(ctx, baleRect.x, baleRect.y, baleRect.w, baleRect.h, 10);
  ctx.fill();
  ctx.fillStyle = PALETTE.hay;
  roundRect(ctx, baleRect.x + 4, baleRect.y + 4, baleRect.w - 8, baleRect.h - 8, 8);
  ctx.fill();
  ctx.strokeStyle = PALETTE.hayDark;
  ctx.lineWidth = 2;
  for (let i = 1; i < 4; i++) {
    const y = baleRect.y + (baleRect.h / 4) * i;
    ctx.beginPath();
    ctx.moveTo(baleRect.x + 6, y);
    ctx.lineTo(baleRect.x + baleRect.w - 6, y);
    ctx.stroke();
  }
  ctx.fillStyle = 'rgba(20, 27, 49, 0.55)';
  ctx.font = 'bold 10px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('HIDE', baleRect.x + baleRect.w / 2, baleRect.y + baleRect.h / 2 + 4);
  ctx.restore();
}

function drawCorn(ctx, corn, time) {
  if (corn.taken) return;
  const bob = Math.sin(time * 3 + corn.x) * 3;
  ctx.save();
  ctx.translate(corn.x, corn.y + bob);
  const glow = ctx.createRadialGradient(0, 0, 2, 0, 0, 34);
  glow.addColorStop(0, 'rgba(255, 210, 62, 0.5)');
  glow.addColorStop(1, 'rgba(255, 210, 62, 0)');
  ctx.fillStyle = glow;
  ctx.beginPath();
  ctx.arc(0, 0, 34, 0, Math.PI * 2);
  ctx.fill();
  ctx.rotate(-0.5);
  ctx.fillStyle = PALETTE.corn;
  ctx.beginPath();
  ctx.ellipse(0, 0, 9, 16, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#c9962e';
  ctx.lineWidth = 1.5;
  for (let i = -1; i <= 1; i++) {
    ctx.beginPath();
    ctx.moveTo(i * 4, -13);
    ctx.lineTo(i * 4, 13);
    ctx.stroke();
  }
  ctx.fillStyle = PALETTE.cornHusk;
  ctx.beginPath();
  ctx.moveTo(-8, 8);
  ctx.lineTo(0, 20);
  ctx.lineTo(8, 8);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

function drawGate(ctx, world, gateOpen, time) {
  const gate = world.gate;
  ctx.save();
  ctx.fillStyle = '#0e2418';
  ctx.fillRect(gate.x - 6, 0, gate.w + 12, gate.h + 14);
  if (gateOpen) {
    const pulse = 0.5 + 0.3 * Math.sin(time * 4);
    const glow = ctx.createRadialGradient(
      gate.x + gate.w / 2, gate.h / 2, 4,
      gate.x + gate.w / 2, gate.h / 2, 90,
    );
    glow.addColorStop(0, `rgba(159, 232, 112, ${pulse})`);
    glow.addColorStop(1, 'rgba(159, 232, 112, 0)');
    ctx.fillStyle = glow;
    ctx.fillRect(gate.x - 60, 0, gate.w + 120, 130);
    ctx.fillStyle = PALETTE.gateGlow;
    ctx.font = 'bold 15px system-ui, sans-serif';
    ctx.textAlign = 'right';
    ctx.fillText('FOREST GATE — OPEN!', WORLD_W - 10, gate.h + 34);
  } else {
    ctx.fillStyle = PALETTE.gateWood;
    for (let i = 0; i < 3; i++) {
      ctx.fillRect(gate.x + 4, 8 + i * 13, gate.w - 8, 8);
    }
    ctx.fillStyle = '#f5eeda';
    ctx.font = 'bold 12px system-ui, sans-serif';
    ctx.textAlign = 'right';
    ctx.fillText('LOCKED — NEED 3 CORN', WORLD_W - 10, gate.h + 34);
  }
  ctx.restore();
}

function drawLanternCone(ctx, farmer) {
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  const grad = ctx.createRadialGradient(
    farmer.x, farmer.y, 10,
    farmer.x, farmer.y, VISION_RANGE,
  );
  grad.addColorStop(0, 'rgba(255, 215, 106, 0.34)');
  grad.addColorStop(1, 'rgba(255, 215, 106, 0)');
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.moveTo(farmer.x, farmer.y);
  ctx.arc(farmer.x, farmer.y, VISION_RANGE, farmer.facing - VISION_HALF_ANGLE, farmer.facing + VISION_HALF_ANGLE);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

function drawFarmer(ctx, farmer, alert) {
  ctx.save();
  ctx.translate(farmer.x, farmer.y);
  // Body: overalls and shirt, seen from above.
  ctx.fillStyle = PALETTE.farmerShirt;
  ctx.beginPath();
  ctx.arc(0, 0, FARMER_RADIUS, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#2c4a7a';
  ctx.beginPath();
  ctx.arc(0, 0, 12, 0, Math.PI * 2);
  ctx.fill();
  // Straw hat brim and crown.
  ctx.rotate(farmer.facing);
  ctx.fillStyle = PALETTE.farmerHat;
  ctx.beginPath();
  ctx.ellipse(10, 0, 15, 11, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#b89a5e';
  ctx.beginPath();
  ctx.arc(10, 0, 8, 0, Math.PI * 2);
  ctx.fill();
  // The lantern swings ahead of him.
  ctx.fillStyle = PALETTE.lantern;
  ctx.beginPath();
  ctx.arc(24, 0, 6, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
  // Alert mark above his head while he is suspicious.
  if (alert >= 30) {
    ctx.save();
    ctx.font = 'bold 22px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillStyle = alert >= CHASE_START ? '#ff4d3d' : '#ffb347';
    ctx.fillText(alert >= CHASE_START ? '!' : '?', farmer.x, farmer.y - 32);
    ctx.restore();
  }
}

function drawTurkey(ctx, turkey, time, invulnerable) {
  ctx.save();
  if (invulnerable && Math.floor(time * 10) % 2 === 0) ctx.globalAlpha = 0.35;
  ctx.translate(turkey.x, turkey.y);
  ctx.rotate(turkey.facing);
  // Tail feathers fanned behind.
  ctx.fillStyle = PALETTE.turkeyDark;
  for (let i = -2; i <= 2; i++) {
    ctx.save();
    ctx.rotate(Math.PI + i * 0.28);
    ctx.beginPath();
    ctx.ellipse(-16, 0, 13, 5, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
  // Body.
  ctx.fillStyle = PALETTE.turkeyBody;
  ctx.beginPath();
  ctx.ellipse(0, 0, 18, 13, 0, 0, Math.PI * 2);
  ctx.fill();
  // Wing.
  ctx.fillStyle = PALETTE.turkeyDark;
  ctx.beginPath();
  ctx.ellipse(-2, 0, 9, 6, 0, 0, Math.PI * 2);
  ctx.fill();
  // Neck and head.
  ctx.fillStyle = PALETTE.turkeyHead;
  ctx.beginPath();
  ctx.arc(16, -2, 7, 0, Math.PI * 2);
  ctx.fill();
  // Beak and wattle.
  ctx.fillStyle = '#f5a623';
  ctx.beginPath();
  ctx.moveTo(22, -4);
  ctx.lineTo(29, -1);
  ctx.lineTo(22, 2);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = PALETTE.turkeyWattle;
  ctx.beginPath();
  ctx.arc(18, 5, 3, 0, Math.PI * 2);
  ctx.fill();
  // Eye.
  ctx.fillStyle = '#141b31';
  ctx.beginPath();
  ctx.arc(18, -4, 1.8, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawGobbleRings(ctx, rings) {
  ctx.save();
  for (const ring of rings) {
    ctx.strokeStyle = `rgba(255, 210, 62, ${Math.max(0, 1 - ring.age / 0.9)})`;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(ring.x, ring.y, 12 + ring.age * 160, 0, Math.PI * 2);
    ctx.stroke();
  }
  ctx.restore();
}

function drawHud(ctx, state) {
  const panel = { x: 10, y: 10, w: WORLD_W - 20, h: 52 };
  ctx.save();
  ctx.fillStyle = PALETTE.hudPanel;
  roundRect(ctx, panel.x, panel.y, panel.w, panel.h, 10);
  ctx.fill();
  ctx.fillStyle = PALETTE.hudText;
  ctx.textBaseline = 'middle';

  // Corn collected.
  ctx.font = 'bold 20px system-ui, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText('🌽 Corn', 26, 36);
  ctx.fillStyle = PALETTE.corn;
  for (let i = 0; i < 3; i++) {
    ctx.beginPath();
    ctx.ellipse(150 + i * 30, 36, 8, 12, -0.4, 0, Math.PI * 2);
    ctx.fillStyle = i < state.cornCollected ? PALETTE.corn : 'rgba(245, 238, 218, 0.18)';
    ctx.fill();
  }

  // Alert meter.
  ctx.fillStyle = PALETTE.hudText;
  ctx.font = 'bold 16px system-ui, sans-serif';
  ctx.fillText('ALERT', 268, 36);
  const meter = { x: 336, y: 24, w: 220, h: 24 };
  ctx.fillStyle = 'rgba(245, 238, 218, 0.18)';
  roundRect(ctx, meter.x, meter.y, meter.w, meter.h, 6);
  ctx.fill();
  const frac = Math.max(0, Math.min(1, state.alert / 100));
  ctx.fillStyle = state.alert < 40 ? PALETTE.alertGreen : state.alert < 70 ? PALETTE.alertAmber : PALETTE.alertRed;
  if (frac > 0) {
    roundRect(ctx, meter.x, meter.y, meter.w * frac, meter.h, 6);
    ctx.fill();
  }
  ctx.fillStyle = PALETTE.hudText;
  ctx.font = 'bold 14px system-ui, sans-serif';
  ctx.fillText(`${Math.round(state.alert)}%`, meter.x + meter.w + 10, 36);

  // Feathers (lives).
  ctx.fillStyle = PALETTE.hudText;
  ctx.font = 'bold 16px system-ui, sans-serif';
  ctx.fillText('FEATHERS', 640, 36);
  for (let i = 0; i < 3; i++) {
    ctx.fillStyle = i < state.feathers ? '#e8ecff' : 'rgba(245, 238, 218, 0.18)';
    ctx.beginPath();
    ctx.ellipse(748 + i * 26, 36, 6, 12, -0.5, 0, Math.PI * 2);
    ctx.fill();
  }

  // Timer and score.
  ctx.textAlign = 'right';
  ctx.fillStyle = PALETTE.hudText;
  ctx.font = 'bold 18px system-ui, sans-serif';
  ctx.fillText(`⏱ ${formatTime(state.elapsed)}`, 1000, 36);
  ctx.fillStyle = PALETTE.titleGold;
  ctx.fillText(`SCORE ${state.score}`, 1254, 36);
  ctx.restore();

  // Gobble cooldown hint along the bottom.
  ctx.save();
  ctx.fillStyle = 'rgba(245, 238, 218, 0.75)';
  ctx.font = '15px system-ui, sans-serif';
  ctx.textAlign = 'center';
  const gobbleText = state.gobbleCooldown > 0
    ? `Gobble recharging… ${state.gobbleCooldown.toFixed(1)}s`
    : 'Click or press SPACE to GOBBLE — distract the farmer!';
  ctx.fillText(gobbleText, WORLD_W / 2, WORLD_H - 16);
  ctx.restore();
}

function formatTime(seconds) {
  const m = Math.floor(seconds / 60);
  const s = Math.floor(seconds % 60);
  return `${m}:${String(s).padStart(2, '0')}`;
}

function drawTitle(ctx, state) {
  ctx.save();
  ctx.fillStyle = 'rgba(13, 18, 38, 0.72)';
  ctx.fillRect(0, 0, WORLD_W, WORLD_H);
  ctx.textAlign = 'center';
  ctx.fillStyle = PALETTE.titleGold;
  ctx.font = 'bold 84px Georgia, serif';
  ctx.fillText('MIDNIGHT COOP', WORLD_W / 2, 220);
  ctx.fillStyle = PALETTE.hudText;
  ctx.font = '28px Georgia, serif';
  ctx.fillText('A turkey stealth escape — Thanksgiving is coming. Run. Hide. Gobble.', WORLD_W / 2, 268);
  ctx.font = '20px system-ui, sans-serif';
  ctx.fillStyle = '#c9d4ef';
  ctx.fillText('Sneak past the farmer’s lantern. Dodge the oven and the carving knife.', WORLD_W / 2, 330);
  ctx.fillText('Collect 3 golden corn, then slip through the forest gate to freedom.', WORLD_W / 2, 360);
  ctx.fillStyle = PALETTE.titleGold;
  ctx.font = 'bold 24px system-ui, sans-serif';
  const blink = 0.6 + 0.4 * Math.sin(state.time * 4);
  ctx.globalAlpha = blink;
  ctx.fillText('▶  Click or press ENTER to play', WORLD_W / 2, 440);
  ctx.globalAlpha = 1;
  ctx.fillStyle = '#c9d4ef';
  ctx.font = '18px system-ui, sans-serif';
  ctx.fillText('Move: WASD / Arrow keys      Gobble (distract): Mouse click or SPACE', WORLD_W / 2, 500);
  ctx.fillText('Hay bales block the farmer’s sight. A full ALERT meter means caught!', WORLD_W / 2, 530);
  ctx.restore();
}

function drawCaughtFlash(ctx, state) {
  ctx.save();
  ctx.fillStyle = 'rgba(255, 40, 30, 0.28)';
  ctx.fillRect(0, 0, WORLD_W, WORLD_H);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#fff';
  ctx.font = 'bold 64px Georgia, serif';
  ctx.fillText('CAUGHT!', WORLD_W / 2, WORLD_H / 2 - 10);
  ctx.font = '26px system-ui, sans-serif';
  ctx.fillText(`A feather lost — ${state.feathers} left. Back to the coop!`, WORLD_W / 2, WORLD_H / 2 + 40);
  ctx.restore();
}

function drawEnd(ctx, state) {
  ctx.save();
  ctx.fillStyle = 'rgba(13, 18, 38, 0.82)';
  ctx.fillRect(0, 0, WORLD_W, WORLD_H);
  ctx.textAlign = 'center';
  if (state.phase === 'escaped') {
    ctx.fillStyle = PALETTE.gateGlow;
    ctx.font = 'bold 76px Georgia, serif';
    ctx.fillText('ESCAPED!', WORLD_W / 2, 210);
    ctx.fillStyle = PALETTE.hudText;
    ctx.font = '26px Georgia, serif';
    ctx.fillText('The turkey slipped through the forest gate — no Thanksgiving dinner tonight.', WORLD_W / 2, 262);
  } else {
    ctx.fillStyle = PALETTE.alertRed;
    ctx.font = 'bold 76px Georgia, serif';
    ctx.fillText('THANKSGIVING DINNER…', WORLD_W / 2, 210);
    ctx.fillStyle = PALETTE.hudText;
    ctx.font = '26px Georgia, serif';
    ctx.fillText('The farmer caught the turkey three times. The oven wins this year.', WORLD_W / 2, 262);
  }
  ctx.fillStyle = PALETTE.titleGold;
  ctx.font = 'bold 30px system-ui, sans-serif';
  ctx.fillText(`SCORE ${state.score}`, WORLD_W / 2, 340);
  ctx.fillStyle = PALETTE.hudText;
  ctx.font = '22px system-ui, sans-serif';
  ctx.fillText(`Corn ${state.cornCollected} / 3      Time ${formatTime(state.elapsed)}      Feathers left ${state.feathers}`, WORLD_W / 2, 386);
  if (state.phase === 'escaped' && !state.wasCaught) {
    ctx.fillStyle = PALETTE.gateGlow;
    ctx.font = 'bold 20px system-ui, sans-serif';
    ctx.fillText('Flawless escape — never caught! +300 stealth bonus', WORLD_W / 2, 424);
  }
  const blink = 0.6 + 0.4 * Math.sin(state.time * 4);
  ctx.globalAlpha = blink;
  ctx.fillStyle = PALETTE.titleGold;
  ctx.font = 'bold 24px system-ui, sans-serif';
  ctx.fillText('Press R or click to play again', WORLD_W / 2, 500);
  ctx.restore();
}

// The single entry point the game loop calls every frame.
export function drawScene(ctx, state) {
  drawGround(ctx, state);
  drawStars(ctx, state.stars);
  drawMoon(ctx);
  drawCoop(ctx, state.world.coop);
  drawFarmhouseAndOven(ctx, state.world, state.time);
  drawChoppingBlock(ctx, state.world, state.time);
  for (const baleRect of state.world.hayBales) drawHayBale(ctx, baleRect);
  for (const corn of state.corn) drawCorn(ctx, corn, state.time);
  drawGate(ctx, state.world, state.gateOpen, state.time);
  drawLanternCone(ctx, state.farmer);
  drawGobbleRings(ctx, state.gobbleRings);
  drawTurkey(ctx, state.turkey, state.time, state.turkey.invulnerable > 0);
  drawFarmer(ctx, state.farmer, state.alert);

  if (state.phase === 'playing' || state.phase === 'caughtFlash') drawHud(ctx, state);
  if (state.phase === 'title') drawTitle(ctx, state);
  if (state.phase === 'caughtFlash') drawCaughtFlash(ctx, state);
  if (state.phase === 'escaped' || state.phase === 'over') drawEnd(ctx, state);
}
