// The screenshot scenes behind ?shot=start|play|dim|breathe. Each one plays
// the real rules forward from a fresh world for a fixed number of steps, so
// the frame is what a real session looks like at that point and the same seed
// always gives the same frame. No autopilot is needed: the pieces are settled
// by steering the world directly, the way a slow player would.

import { PHASE_BREATHE, PHASE_PLAY } from './world.js';
import { STEP } from './config.js';

const SAMPLE = STEP;

/** Hold the piece in its slot's window until it settles, stepping the world. */
function settleNextPiece(world, maxSeconds) {
  const limit = Math.floor(maxSeconds / SAMPLE);
  for (let i = 0; i < limit; i += 1) {
    // Steer: turn toward the target slot at the gentle maximum.
    const diff = world.targetAngle() - world.state.pieceAngle;
    const wrapped = ((diff + 540) % 360) - 180;
    world.setTurn(wrapped > 2 ? 1 : wrapped < -2 ? -1 : 0);
    const before = world.state.settled.size;
    world.step(SAMPLE);
    if (world.state.settled.size > before) return true;
    if (world.state.phase !== PHASE_PLAY) return false;
  }
  return false;
}

/** Let the world idle for `seconds` with no input. */
function idle(world, seconds) {
  world.setTurn(0);
  for (let i = 0; i < Math.floor(seconds / SAMPLE); i += 1) world.step(SAMPLE);
}

/**
 * Set `world` to the named scene (start, play, dim or breathe) and return the
 * screen to draw over it.
 */
export function stageShot(name, world) {
  world.reset();
  if (name === 'play') {
    world.begin();
    settleNextPiece(world, 40);
    settleNextPiece(world, 40);
    idle(world, 2);
    return;
  }
  if (name === 'dim') {
    world.begin();
    for (let i = 0; i < 4; i += 1) settleNextPiece(world, 40);
    idle(world, 2);
    return;
  }
  if (name === 'breathe') {
    world.begin();
    for (let i = 0; i < 5; i += 1) settleNextPiece(world, 40);
    // Halfway through the first slow breath.
    world.step(SAMPLE);
    world.state.phase = PHASE_BREATHE;
    world.state.breathIndex = 0;
    world.state.breathTime = 2.0;
    world.state.brightness = 0.42;
    world.state.brightnessTarget = 0.38;
    world.state.quiet = 0.3;
    world.state.quietTarget = 0.3;
    return;
  }
  // start (and any other name): the title screen, the ring turning behind it.
  idle(world, 3);
}
