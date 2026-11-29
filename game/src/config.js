// Lullock — every tuning number and colour in one place.
// The playfield is a fixed 1280x720 logical area; the renderer scales it to
// the window, so no rule below depends on the screen size.

export const FIELD = { width: 1280, height: 720 };

/** The simulation's fixed step, in seconds: 60 updates a second whatever the display's rate. */
export const STEP = 1 / 60;

/** The dream ring: five empty slots around the moon, one loose piece at a time. */
export const RING = {
  centreX: 640,
  centreY: 330,
  radius: 205,
  trackRadius: 305,
  slots: 5,
  /** The loose piece drifts on its own this slowly, degrees per second. */
  driftDegPerSec: 4,
  /** The fastest the player can turn the piece, degrees per second. */
  turnDegPerSec: 26,
  /** How close, in degrees, the piece must be to its slot to start settling. */
  settleWindowDeg: 9,
  /** Seconds held inside the window before the piece drifts in and settles. */
  settleHoldSec: 0.6,
  /** Seconds the settle glide takes. */
  settleGlideSec: 1.4,
};

/** How much light and sound remain after each settled piece (multipliers). */
export const DIM = {
  /** Brightness after each settled piece, from 1.0 down. */
  perPiece: 0.11,
  /** The dimmest the scene ever gets while pieces are still settling. */
  floor: 0.45,
  /** Brightness during the breathing cue. */
  breathe: 0.38,
  /** How fast brightness chases its target (per second). */
  easePerSec: 0.25,
  /** Sound follows the same curve, from full to this. */
  quietFloor: 0.3,
};

/** The closing breathing cue: three slow breaths, in for 4, out for 6. */
export const BREATH = {
  breaths: 3,
  inSec: 4,
  outSec: 6,
};

/** Stars scattered across the night sky; the seed keeps them fixed. */
export const STARS = { count: 110, seed: 20261129 };

export const PALETTE = {
  skyTop: '#1d2340',
  skyBottom: '#0a0d20',
  star: '#dfe6ff',
  moon: '#f6ead0',
  moonGlow: '#e8d9ae',
  ring: '#8f96c9',
  slotEmpty: '#5a6394',
  slotGlow: '#ffd9a0',
  piece: '#ffe9b8',
  pieceGlow: '#ffcf7d',
  petal: '#b9a7e6',
  text: '#e9e6f5',
  muted: '#9aa0c2',
  breath: '#cbb8f0',
};

export const FONT = '"Georgia", "Times New Roman", serif';
export const FONT_UI = 'system-ui, -apple-system, "Segoe UI", sans-serif';
