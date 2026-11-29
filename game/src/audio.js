// Lullock's sound: nothing recorded, everything synthesized in the browser
// with WebAudio — a low two-tone hum that slowly quiets, and a soft bell
// when a piece settles. No audio file, no network, and nothing plays until
// the player first presses a key or clicks, as browsers require.

import { clamp } from './random.js';

const PAD_BASE_GAIN = 0.05;
const CHIME_GAIN = 0.16;

/** A gentle bell: a sine with a quiet fifth above it, fading slowly. */
function bell(context, destination, frequency, when, gain) {
  const osc = context.createOscillator();
  const overtone = context.createOscillator();
  const env = context.createGain();
  osc.type = 'sine';
  overtone.type = 'sine';
  osc.frequency.value = frequency;
  overtone.frequency.value = frequency * 1.5;
  env.gain.setValueAtTime(0, when);
  env.gain.linearRampToValueAtTime(gain, when + 0.03);
  env.gain.exponentialRampToValueAtTime(0.0001, when + 2.8);
  const overGain = context.createGain();
  overGain.gain.value = 0.25;
  osc.connect(env);
  overtone.connect(overGain);
  overGain.connect(env);
  env.connect(destination);
  osc.start(when);
  overtone.start(when);
  osc.stop(when + 3);
  overtone.stop(when + 3);
}

export function createAudio() {
  let context = null;
  let master = null;
  let padGain = null;
  let started = false;
  let quiet = 1;

  /** Start the hum on the player's first gesture; safe to call repeatedly. */
  function ensure() {
    if (started) return;
    try {
      const AudioContext = window.AudioContext || window.webkitAudioContext;
      if (!AudioContext) return;
      context = new AudioContext();
      master = context.createGain();
      master.gain.value = 0;
      master.connect(context.destination);
      padGain = context.createGain();
      padGain.gain.value = PAD_BASE_GAIN;
      const filter = context.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.value = 620;
      padGain.connect(filter);
      filter.connect(master);
      // Two detuned sines a fifth apart, beating almost imperceptibly.
      for (const [frequency, gain] of [[110, 0.6], [164.81, 0.35], [220, 0.18]]) {
        const osc = context.createOscillator();
        osc.type = 'sine';
        osc.frequency.value = frequency;
        const g = context.createGain();
        g.gain.value = gain;
        osc.connect(g);
        g.connect(padGain);
        osc.start();
      }
      // A slow swell, so the hum fades in instead of switching on.
      master.gain.linearRampToValueAtTime(1, context.currentTime + 4);
      started = true;
    } catch {
      // No audio on this machine: the game stays silent and still plays.
      context = null;
    }
  }

  /** The scene's quiet level, 1 at the start down to the floor: the hum follows. */
  function setQuiet(level) {
    quiet = clamp(level, 0, 1);
    if (context && master) {
      master.gain.setTargetAtTime(0.25 + 0.75 * quiet, context.currentTime, 1.5);
    }
  }

  /** One soft chime when a piece settles; higher, a little brighter, each time. */
  function chime(step) {
    if (!context || !master) return;
    const scale = [523.25, 587.33, 659.25, 698.46, 783.99];
    const now = context.currentTime;
    bell(context, master, scale[clamp(step, 0, scale.length - 1)], now, CHIME_GAIN * (0.5 + 0.5 * quiet));
    bell(context, master, scale[clamp(step, 0, scale.length - 1)] / 2, now + 0.12, CHIME_GAIN * 0.4);
  }

  /** A low breath tone that swells with the inhale and falls with the exhale. */
  function breathTone(phase) {
    if (!context || !master || !padGain) return;
    padGain.gain.setTargetAtTime(PAD_BASE_GAIN * (0.6 + 0.7 * phase), context.currentTime, 0.8);
  }

  function suspend() {
    if (context && context.state === 'running') void context.suspend();
  }

  return { ensure, setQuiet, chime, breathTone, suspend };
}
