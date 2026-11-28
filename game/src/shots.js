// Midnight Coop — deterministic screenshot scenes.
// One job: when the page is opened with ?shot=start|play|alert|escape, put
// the game into exactly that moment so screenshots are real renders of the
// game's own code, taken the same way every time.

export function readShotParam() {
  const params = new URLSearchParams(window.location.search);
  return params.get('shot');
}

// The yard layout is fixed, so each scene is just a set of positions.
export function applyShot(state, shot) {
  if (shot === 'start') {
    state.phase = 'title';
    return true;
  }
  if (shot === 'play') {
    state.phase = 'playing';
    state.turkey.x = 560;
    state.turkey.y = 300;
    state.turkey.facing = 0.4;
    state.farmer.x = 760;
    state.farmer.y = 300;
    state.farmer.facing = Math.PI; // lantern cone sweeping left, onto the turkey
    state.farmer.mode = 'patrol';
    state.alert = 35;
    state.corn[0].taken = true;
    state.cornCollected = 1;
    state.elapsed = 42;
    state.score = 500;
    return true;
  }
  if (shot === 'alert') {
    state.phase = 'playing';
    state.turkey.x = 700;
    state.turkey.y = 330;
    state.turkey.facing = -0.9;
    state.farmer.x = 830;
    state.farmer.y = 300;
    state.farmer.facing = Math.PI * 0.92; // cone right on the turkey
    state.farmer.mode = 'chase';
    state.alert = 88;
    state.corn[0].taken = true;
    state.corn[1].taken = true;
    state.cornCollected = 2;
    state.feathers = 2;
    state.elapsed = 96;
    state.score = 1000;
    return true;
  }
  if (shot === 'escape') {
    state.phase = 'escaped';
    state.turkey.x = 1206;
    state.turkey.y = 40;
    state.turkey.facing = -Math.PI / 2;
    state.farmer.x = 980;
    state.farmer.y = 200;
    state.farmer.facing = Math.PI * 0.25;
    state.farmer.mode = 'patrol';
    for (const corn of state.corn) corn.taken = true;
    state.cornCollected = 3;
    state.gateOpen = true;
    state.alert = 12;
    state.elapsed = 118;
    state.score = 1000 + 1500 + 310 + 300; // corn + escape + time bonus + stealth
    return true;
  }
  return false;
}
