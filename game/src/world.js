// Lullock's rules and state, with no drawing and no browser in it: one slow
// rotating puzzle. A loose piece drifts around an outer track on its own; the
// player nudges it left or right with the arrow keys (or A/D, or by dragging)
// until it lines up with the one glowing empty slot in the dream ring. Held
// in line a moment, the piece drifts in and settles with a soft chime, the
// scene dims a little and the hum quiets a little. Five pieces complete the
// ring, and the session closes on three slow breaths. No score, no timer, no
// fail state: nothing here can be lost.

import { BREATH, DIM, FIELD, RING, STARS } from './config.js';
import { angleDiffDeg, approach, clamp, mulberry32 } from './random.js';

export const PHASE_TITLE = 'title';
export const PHASE_PLAY = 'play';
export const PHASE_BREATHE = 'breathe';
export const PHASE_DONE = 'done';

export const EVENT_SETTLE = 1;
export const EVENT_BREATHE = 2;
export const EVENT_DONE = 4;

/** The five slot angles, spread evenly around the ring starting at the top. */
function slotAngles() {
  const angles = [];
  for (let i = 0; i < RING.slots; i += 1) angles.push(-90 + (360 / RING.slots) * i);
  return angles;
}

export function createWorld(seed) {
  const random = mulberry32(seed);
  const slots = slotAngles();

  // The night sky: fixed stars, each with its own slow twinkle phase.
  const stars = [];
  for (let i = 0; i < STARS.count; i += 1) {
    stars.push({
      x: random() * FIELD.width,
      y: random() * (FIELD.height - 120),
      size: 0.6 + random() * 1.5,
      phase: random() * Math.PI * 2,
      speed: 0.2 + random() * 0.5,
    });
  }

  const state = {
    phase: PHASE_TITLE,
    elapsed: 0,
    // The loose piece's angle on the outer track, in degrees.
    pieceAngle: -140,
    // Which slot the loose piece belongs to (the next empty one).
    targetSlot: 0,
    // The slots already settled, as a set of slot indexes.
    settled: new Set(),
    // Seconds the piece has held inside the settle window.
    holdTime: 0,
    // 0..1 progress of the settle glide, once it starts.
    glide: 0,
    // Brightness 1 at the start, easing down toward its target as pieces settle.
    brightness: 1,
    brightnessTarget: 1,
    // Sound level 1 at the start, easing down the same way.
    quiet: 1,
    quietTarget: 1,
    // Breathing cue progress: breath index and 0..1 through the current breath.
    breathIndex: 0,
    breathTime: 0,
    // A gentle pulse for the moon, so the scene never feels frozen.
    moonPulse: 0,
    // Which way the player is turning the piece: -1, 0 or 1.
    turn: 0,
    // True once the player has begun (title dismissed).
    begun: false,
    seed,
  };

  function targetAngle() {
    return slots[state.targetSlot];
  }

  function reset() {
    state.phase = PHASE_TITLE;
    state.elapsed = 0;
    state.pieceAngle = -140;
    state.targetSlot = 0;
    state.settled = new Set();
    state.holdTime = 0;
    state.glide = 0;
    state.brightness = 1;
    state.brightnessTarget = 1;
    state.quiet = 1;
    state.quietTarget = 1;
    state.breathIndex = 0;
    state.breathTime = 0;
    state.moonPulse = 0;
    state.turn = 0;
    state.begun = false;
  }

  /** Begin the session from the title screen. */
  function begin() {
    if (state.phase !== PHASE_TITLE) return;
    state.phase = PHASE_PLAY;
    state.begun = true;
  }

  /** Turn the piece: -1 left, 0 still, 1 right. */
  function setTurn(direction) {
    state.turn = clamp(direction, -1, 1);
  }

  /** Drag the piece directly: rotate it by this many degrees. */
  function nudgePiece(deltaDeg) {
    state.pieceAngle = (state.pieceAngle + deltaDeg) % 360;
  }

  function settlePiece() {
    state.settled.add(state.targetSlot);
    state.glide = 0;
    const settledCount = state.settled.size;
    state.brightnessTarget = Math.max(DIM.floor, 1 - DIM.perPiece * settledCount);
    state.quietTarget = Math.max(DIM.quietFloor, 1 - DIM.perPiece * settledCount);
    if (settledCount >= RING.slots) {
      state.phase = PHASE_BREATHE;
      state.breathIndex = 0;
      state.breathTime = 0;
      state.brightnessTarget = DIM.breathe;
      state.quietTarget = DIM.quietFloor;
      return EVENT_BREATHE;
    }
    // The next empty slot becomes the target; the new piece starts elsewhere.
    let next = state.targetSlot;
    for (let i = 0; i < RING.slots; i += 1) {
      next = (next + 1) % RING.slots;
      if (!state.settled.has(next)) break;
    }
    state.targetSlot = next;
    state.pieceAngle = (targetAngle() + 150) % 360;
    state.holdTime = 0;
    return EVENT_SETTLE;
  }

  /**
   * One fixed step. `dt` is STEP. Returns what happened as bit flags, so the
   * caller can chime or change the sound without the world knowing about audio.
   */
  function step(dt) {
    let events = 0;
    state.elapsed += dt;
    state.moonPulse += dt;

    // The light and the sound ease toward their targets, never jumping.
    state.brightness = approach(state.brightness, state.brightnessTarget, DIM.easePerSec, dt);
    state.quiet = approach(state.quiet, state.quietTarget, DIM.easePerSec, dt);

    if (state.phase === PHASE_TITLE) {
      // The ring turns on its own behind the title, slow and unhurried.
      state.pieceAngle = (state.pieceAngle + RING.driftDegPerSec * dt) % 360;
      return events;
    }

    if (state.phase === PHASE_PLAY) {
      // The piece always drifts, gently; the player's turn adds to the drift.
      const speed = RING.driftDegPerSec + state.turn * RING.turnDegPerSec;
      state.pieceAngle = (state.pieceAngle + speed * dt) % 360;

      if (state.glide > 0) {
        // Mid-glide: the piece is drifting in to its slot.
        state.glide = Math.min(1, state.glide + dt / RING.settleGlideSec);
        if (state.glide >= 1) events |= settlePiece();
        return events;
      }

      const diff = Math.abs(angleDiffDeg(state.pieceAngle, targetAngle()));
      if (diff <= RING.settleWindowDeg) {
        state.holdTime += dt;
        if (state.holdTime >= RING.settleHoldSec) state.glide = Math.max(state.glide, 0.0001);
      } else {
        state.holdTime = 0;
      }
      return events;
    }

    if (state.phase === PHASE_BREATHE) {
      state.breathTime += dt;
      const breathLength = BREATH.inSec + BREATH.outSec;
      if (state.breathTime >= breathLength) {
        state.breathTime -= breathLength;
        state.breathIndex += 1;
        if (state.breathIndex >= BREATH.breaths) {
          state.phase = PHASE_DONE;
          events |= EVENT_DONE;
        }
      }
      return events;
    }

    return events;
  }

  /** 0..1 through the current breath (in then out), and whether it is an inhale. */
  function breathProgress() {
    const breathLength = BREATH.inSec + BREATH.outSec;
    const t = state.breathTime / breathLength;
    const inhale = state.breathTime < BREATH.inSec;
    return { t, inhale, phase: inhale ? state.breathTime / BREATH.inSec : (state.breathTime - BREATH.inSec) / BREATH.outSec };
  }

  return {
    state,
    stars,
    slots,
    reset,
    begin,
    setTurn,
    nudgePiece,
    step,
    targetAngle,
    breathProgress,
  };
}
