// Lullock — the boot and the frame loop. A fixed-step simulation (60 steps a
// second) decoupled from the display rate, so the slow turn, the dimming and
// the breathing cue run at the same pace on any screen. With ?shot= in the
// URL the world is staged to one fixed scene and the clock is frozen, so a
// screenshot is always the same frame.

import { STEP } from './config.js';
import { createAudio } from './audio.js';
import { createInput } from './input.js';
import { createRenderer } from './render.js';
import { stageShot } from './shots.js';
import { EVENT_BREATHE, EVENT_DONE, EVENT_SETTLE, createWorld } from './world.js';

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
const seed = Number(params.get('seed') || '20261129') || 20261129;

const canvas = document.getElementById('game');
const status = document.getElementById('status');
const world = createWorld(seed);
const renderer = createRenderer(canvas);
const audio = createAudio();

function announce(text) {
  status.textContent = text;
}

function onEvent(events) {
  if (events & EVENT_SETTLE) {
    audio.chime(world.state.settled.size - 1);
    announce(`A piece settled. ${5 - world.state.settled.size} pieces left.`);
  }
  if (events & EVENT_BREATHE) {
    audio.chime(4);
    announce('The ring is complete. Breathe in… breathe out…');
  }
  if (events & EVENT_DONE) {
    audio.suspend();
    announce('Sleep well. Press R to begin again.');
  }
}

createInput(canvas, {
  onTurn: (direction) => world.setTurn(direction),
  onDrag: (deltaDeg) => world.nudgePiece(deltaDeg),
  onBegin: () => {
    audio.ensure();
    if (world.state.phase === 'title') {
      world.begin();
      announce('The crescent turns slowly. Settle it into the glowing ring.');
    } else if (world.state.phase === 'done') {
      world.reset();
      world.begin();
    }
  },
  onRestart: () => {
    if (world.state.phase === 'done') {
      world.reset();
      world.begin();
      announce('A new night. The crescent turns slowly.');
    }
  },
});

if (shot) {
  // Screenshot mode: stage one fixed scene and draw it, the clock frozen.
  stageShot(shot, world);
  renderer.draw(world);
} else {
  let last = performance.now();
  let accumulator = 0;
  function frame(now) {
    const elapsed = Math.min(0.25, (now - last) / 1000);
    last = now;
    accumulator += elapsed;
    while (accumulator >= STEP) {
      const events = world.step(STEP);
      if (events) onEvent(events);
      accumulator -= STEP;
    }
    // The hum follows the scene's quiet level, smoothly.
    audio.setQuiet(world.state.quiet);
    if (world.state.phase === 'breathe') {
      const { t, inhale } = world.breathProgress();
      void t;
      audio.breathTone(inhale ? 0.4 + 0.6 * world.breathProgress().phase : 1 - world.breathProgress().phase);
    }
    renderer.draw(world);
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
}
