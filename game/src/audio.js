// Midnight Coop — tiny synthesised sound effects.
// One job: every sound the game makes, built with WebAudio oscillators only,
// so the game ships no audio files and makes no network request.

export function createSound() {
  let ctx = null;
  let muted = false;

  function audio() {
    if (!ctx) {
      try {
        ctx = new (window.AudioContext || window.webkitAudioContext)();
      } catch (err) {
        return null;
      }
    }
    if (ctx && ctx.state === 'suspended') ctx.resume();
    return ctx;
  }

  function tone(freq, dur, type, vol, when = 0, slideTo = null) {
    if (muted) return;
    const ac = audio();
    if (!ac) return;
    const t0 = ac.currentTime + when;
    const osc = ac.createOscillator();
    const gain = ac.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t0);
    if (slideTo !== null) osc.frequency.exponentialRampToValueAtTime(slideTo, t0 + dur);
    gain.gain.setValueAtTime(0.0001, t0);
    gain.gain.exponentialRampToValueAtTime(vol, t0 + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    osc.connect(gain).connect(ac.destination);
    osc.start(t0);
    osc.stop(t0 + dur + 0.05);
  }

  return {
    unlock() { audio(); },
    toggleMute() { muted = !muted; return muted; },

    // The turkey's gobble: two quick descending clucks.
    gobble() {
      tone(420, 0.09, 'square', 0.10, 0, 300);
      tone(380, 0.11, 'square', 0.10, 0.10, 240);
    },

    // Corn picked up: a bright two-note chime.
    pickup() {
      tone(660, 0.10, 'sine', 0.14, 0, 880);
      tone(990, 0.16, 'sine', 0.12, 0.09, 1320);
    },

    // Spotted: a short rising sting as the alert jumps.
    spotted() {
      tone(220, 0.22, 'sawtooth', 0.08, 0, 520);
    },

    // Caught or hurt: a low thud.
    caught() {
      tone(160, 0.28, 'triangle', 0.20, 0, 70);
      tone(90, 0.30, 'sine', 0.18, 0.05, 55);
    },

    // Escaped through the forest gate: a little dawn fanfare.
    escape() {
      tone(523, 0.14, 'sine', 0.14, 0);
      tone(659, 0.14, 'sine', 0.14, 0.13);
      tone(784, 0.20, 'sine', 0.14, 0.26);
      tone(1047, 0.34, 'sine', 0.14, 0.40);
    },

    // Gate creaks open once the third corn is collected.
    gateOpen() {
      tone(180, 0.35, 'sawtooth', 0.05, 0, 420);
      tone(880, 0.18, 'sine', 0.10, 0.30, 1100);
    },
  };
}
