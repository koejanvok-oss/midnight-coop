// Midnight Coop — tuning constants and the night palette.
// One job: every number the rest of the game shares lives here.

export const WORLD_W = 1280;
export const WORLD_H = 720;

export const TURKEY_SPEED = 175;
export const TURKEY_RADIUS = 18;

export const FARMER_PATROL_SPEED = 96;
export const FARMER_CHASE_SPEED = 188;
export const FARMER_INVESTIGATE_SPEED = 130;
export const FARMER_RADIUS = 20;

export const VISION_RANGE = 285;
export const VISION_HALF_ANGLE = 0.56; // radians, about 32 degrees each side
export const ALERT_RISE_CLOSE = 62; // per second while seen up close
export const ALERT_RISE_FAR = 38; // per second while seen at range
export const ALERT_DECAY = 20; // per second while hidden
export const ALERT_DECAY_DISTRACTED = 34; // per second while the farmer investigates a gobble
export const CHASE_START = 60; // alert at which the farmer breaks into a chase
export const CHASE_END = 22; // alert below which the farmer gives up the chase

export const GOBBLE_COOLDOWN = 4.0;
export const GOBBLE_RADIUS = 240; // how far the farmer hears the gobble
export const INVESTIGATE_TIME = 3.6;

export const OVEN_HEAT_RADIUS = 96; // touching the glow costs a feather
export const KNIFE_HAZARD_RADIUS = 58; // the carving knife on the chopping block
export const HURT_INVULNERABLE_TIME = 1.6;

export const CORN_SCORE = 500;
export const ESCAPE_SCORE = 1000;
export const STEALTH_BONUS = 300;
export const START_FEATHERS = 3;

export const PALETTE = {
  night: '#141b31',
  nightDeep: '#0d1226',
  grass: '#1d2f45',
  grassTuft: '#2a4a3a',
  dirt: '#3a2f28',
  dirtLight: '#4a3b30',
  fence: '#6b4a2f',
  fenceDark: '#4a3220',
  hay: '#c9a227',
  hayDark: '#a8841c',
  coop: '#5a3a26',
  coopRoof: '#7a2e2e',
  farmhouse: '#2c2118',
  farmhouseRoof: '#4a2620',
  ovenGlow: '#ff7a1a',
  ovenCore: '#ffb347',
  knifeSteel: '#d7dee8',
  corn: '#ffd23e',
  cornHusk: '#7fae4c',
  gateWood: '#8a5a2b',
  gateGlow: '#9fe870',
  moon: '#f5eeda',
  turkeyBody: '#8a5a3b',
  turkeyDark: '#5e3a24',
  turkeyHead: '#c94f43',
  turkeyWattle: '#e33e2b',
  farmerShirt: '#3f6db3',
  farmerHat: '#d8c08a',
  farmerSkin: '#e8b98a',
  lantern: '#ffd76a',
  alertGreen: '#7ddb6a',
  alertAmber: '#ffb347',
  alertRed: '#ff4d3d',
  hudPanel: 'rgba(8, 12, 26, 0.78)',
  hudText: '#f5eeda',
  titleGold: '#ffd23e',
};
