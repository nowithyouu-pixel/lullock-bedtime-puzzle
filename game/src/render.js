// Lullock's drawing: a night sky, a soft moon, the dream ring and its loose
// piece, all in a calm low-contrast palette that stays readable as the scene
// dims. One canvas, one fixed logical size, scaled to the window. The dim is
// a dark veil drawn last over everything, so the whole scene darkens together
// and nothing ever jumps.

import { BREATH, FIELD, FONT, FONT_UI, PALETTE, RING } from './config.js';
import { PHASE_BREATHE, PHASE_DONE, PHASE_PLAY, PHASE_TITLE } from './world.js';

const TAU = Math.PI * 2;
const DEG = Math.PI / 180;

function pointOnCircle(cx, cy, radius, angleDeg) {
  const a = angleDeg * DEG;
  return { x: cx + radius * Math.cos(a), y: cy + radius * Math.sin(a) };
}

/** A small five-point star, drawn as a filled path. */
function drawStar(ctx, x, y, radius, rotation) {
  ctx.beginPath();
  for (let i = 0; i < 10; i += 1) {
    const r = i % 2 === 0 ? radius : radius * 0.45;
    const a = rotation + (i * Math.PI) / 5 - Math.PI / 2;
    const px = x + r * Math.cos(a);
    const py = y + r * Math.sin(a);
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.closePath();
  ctx.fill();
}

/** A crescent moon: a disc with a bite taken out of it. */
function drawCrescent(ctx, x, y, radius, rotation) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(rotation);
  ctx.beginPath();
  ctx.arc(0, 0, radius, 0, TAU);
  ctx.arc(radius * 0.45, -radius * 0.25, radius * 0.85, 0, TAU);
  ctx.fill('evenodd');
  ctx.restore();
}

/** A soft petal: the shape of a settled dream piece in the ring. */
function drawPetal(ctx, x, y, radius, rotation) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(rotation);
  ctx.beginPath();
  ctx.moveTo(0, -radius);
  ctx.bezierCurveTo(radius * 0.9, -radius * 0.4, radius * 0.9, radius * 0.4, 0, radius);
  ctx.bezierCurveTo(-radius * 0.9, radius * 0.4, -radius * 0.9, -radius * 0.4, 0, -radius);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

export function createRenderer(canvas) {
  const ctx = canvas.getContext('2d');
  canvas.width = FIELD.width;
  canvas.height = FIELD.height;

  function drawSky(world) {
    const { state } = world;
    const gradient = ctx.createLinearGradient(0, 0, 0, FIELD.height);
    gradient.addColorStop(0, PALETTE.skyTop);
    gradient.addColorStop(1, PALETTE.skyBottom);
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, FIELD.width, FIELD.height);

    // Stars, twinkling slowly, fading as the scene dims.
    for (const star of world.stars) {
      const twinkle = 0.55 + 0.45 * Math.sin(state.elapsed * star.speed + star.phase);
      ctx.globalAlpha = 0.85 * twinkle * state.brightness;
      ctx.fillStyle = PALETTE.star;
      ctx.beginPath();
      ctx.arc(star.x, star.y, star.size, 0, TAU);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  }

  function drawMoon(world) {
    const { state } = world;
    const cx = RING.centreX;
    const cy = RING.centreY;
    const pulse = 1 + 0.03 * Math.sin(state.moonPulse * 0.5);
    const glowRadius = 150 * pulse;

    const glow = ctx.createRadialGradient(cx, cy, 10, cx, cy, glowRadius);
    glow.addColorStop(0, 'rgba(232, 217, 174, 0.35)');
    glow.addColorStop(1, 'rgba(232, 217, 174, 0)');
    ctx.fillStyle = glow;
    ctx.fillRect(cx - glowRadius, cy - glowRadius, glowRadius * 2, glowRadius * 2);

    ctx.globalAlpha = 0.95 * state.brightness + 0.05;
    ctx.fillStyle = PALETTE.moon;
    ctx.beginPath();
    ctx.arc(cx, cy, 58 * pulse, 0, TAU);
    ctx.fill();
    // The moon's quiet face: two closed eyes and a small smile.
    ctx.strokeStyle = '#8a7a52';
    ctx.lineWidth = 3;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.arc(cx - 20, cy - 6, 9, Math.PI * 1.15, Math.PI * 1.85);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(cx + 20, cy - 6, 9, Math.PI * 1.15, Math.PI * 1.85);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(cx, cy + 14, 12, Math.PI * 0.15, Math.PI * 0.85);
    ctx.stroke();
    ctx.globalAlpha = 1;
  }

  function drawRing(world) {
    const { state } = world;
    const cx = RING.centreX;
    const cy = RING.centreY;

    ctx.strokeStyle = PALETTE.ring;
    ctx.globalAlpha = 0.5 * state.brightness + 0.1;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(cx, cy, RING.radius, 0, TAU);
    ctx.stroke();
    ctx.globalAlpha = 1;

    for (let i = 0; i < world.slots.length; i += 1) {
      const angle = world.slots[i];
      const p = pointOnCircle(cx, cy, RING.radius, angle);
      if (state.settled.has(i)) {
        // A settled piece: a soft petal, glowing faintly.
        ctx.save();
        ctx.shadowColor = PALETTE.petal;
        ctx.shadowBlur = 18;
        ctx.fillStyle = PALETTE.petal;
        ctx.globalAlpha = 0.65 + 0.35 * state.brightness;
        drawPetal(ctx, p.x, p.y, 26, angle * DEG + Math.PI / 2);
        ctx.restore();
      } else if (i === state.targetSlot && (state.phase === PHASE_PLAY || state.phase === PHASE_TITLE)) {
        // The waiting slot: a gentle pulsing outline, never flashing.
        const pulse = 0.5 + 0.3 * Math.sin(state.elapsed * 1.2);
        ctx.save();
        ctx.globalAlpha = pulse * state.brightness + 0.15;
        ctx.strokeStyle = PALETTE.slotGlow;
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.arc(p.x, p.y, 26, 0, TAU);
        ctx.stroke();
        ctx.fillStyle = PALETTE.slotGlow;
        ctx.globalAlpha = 0.12;
        ctx.beginPath();
        ctx.arc(p.x, p.y, 26, 0, TAU);
        ctx.fill();
        ctx.restore();
      } else {
        ctx.save();
        ctx.globalAlpha = 0.4 * state.brightness + 0.08;
        ctx.strokeStyle = PALETTE.slotEmpty;
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.arc(p.x, p.y, 22, 0, TAU);
        ctx.stroke();
        ctx.restore();
      }
    }
  }

  function drawLoosePiece(world) {
    const { state } = world;
    if (state.phase !== PHASE_PLAY && state.phase !== PHASE_TITLE) return;
    const cx = RING.centreX;
    const cy = RING.centreY;

    // During the settle glide the piece drifts from the track into its slot.
    const g = state.glide;
    const radius = RING.trackRadius + (RING.radius - RING.trackRadius) * g;
    let angle = state.pieceAngle;
    if (g > 0) {
      const target = world.targetAngle();
      let diff = target - angle;
      if (diff > 180) diff -= 360;
      if (diff < -180) diff += 360;
      angle = angle + diff * g;
    }
    const p = pointOnCircle(cx, cy, radius, angle);

    // A faint guide from the piece toward its slot while it is close.
    const diff = Math.abs(((world.targetAngle() - state.pieceAngle + 540) % 360) - 180);
    if (state.phase === PHASE_PLAY && g === 0 && diff <= RING.settleWindowDeg + 14) {
      const slot = pointOnCircle(cx, cy, RING.radius, world.targetAngle());
      ctx.save();
      ctx.globalAlpha = 0.25 * state.brightness;
      ctx.strokeStyle = PALETTE.slotGlow;
      ctx.lineWidth = 1.5;
      ctx.setLineDash([4, 8]);
      ctx.beginPath();
      ctx.moveTo(p.x, p.y);
      ctx.lineTo(slot.x, slot.y);
      ctx.stroke();
      ctx.restore();
    }

    // The hold meter: a thin ring filling while the piece waits in line.
    if (state.phase === PHASE_PLAY && g === 0 && state.holdTime > 0) {
      ctx.save();
      ctx.globalAlpha = 0.7;
      ctx.strokeStyle = PALETTE.slotGlow;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(p.x, p.y, 34, -Math.PI / 2, -Math.PI / 2 + TAU * (state.holdTime / 0.6));
      ctx.stroke();
      ctx.restore();
    }

    ctx.save();
    ctx.shadowColor = PALETTE.pieceGlow;
    ctx.shadowBlur = 22;
    ctx.fillStyle = PALETTE.piece;
    ctx.globalAlpha = 0.55 + 0.45 * state.brightness;
    drawCrescent(ctx, p.x, p.y, 24, angle * DEG);
    ctx.restore();
    ctx.save();
    ctx.fillStyle = PALETTE.pieceGlow;
    drawStar(ctx, p.x + 14, p.y - 16, 7, state.elapsed * 0.4);
    ctx.restore();
  }

  function drawText(world) {
    const { state } = world;
    ctx.textAlign = 'center';
    ctx.fillStyle = PALETTE.text;

    if (state.phase === PHASE_TITLE) {
      ctx.globalAlpha = 0.95;
      ctx.font = `300 64px ${FONT}`;
      ctx.fillText('Lullock', FIELD.width / 2, 118);
      ctx.globalAlpha = 0.75;
      ctx.font = `italic 300 22px ${FONT}`;
      ctx.fillText('the bedtime puzzle that dims you to sleep', FIELD.width / 2, 156);
      ctx.globalAlpha = 0.6;
      ctx.font = `16px ${FONT_UI}`;
      ctx.fillText('Turn the crescent with  ←  →  or drag  ·  settle it into the glowing ring', FIELD.width / 2, 668);
      ctx.fillText('press any key or click to begin', FIELD.width / 2, 694);
      ctx.globalAlpha = 1;
      return;
    }

    if (state.phase === PHASE_PLAY) {
      const remaining = world.slots.length - state.settled.size;
      ctx.globalAlpha = 0.55 * state.brightness + 0.2;
      ctx.font = `italic 300 20px ${FONT}`;
      const line = remaining === 1
        ? 'one last piece, then rest'
        : `${remaining} pieces left — no hurry`;
      ctx.fillText(line, FIELD.width / 2, 668);
      ctx.globalAlpha = 0.4 * state.brightness + 0.15;
      ctx.font = `15px ${FONT_UI}`;
      ctx.fillText('←  →  or drag to turn  ·  hold it in the glow to settle', FIELD.width / 2, 694);
      ctx.globalAlpha = 1;
      return;
    }

    if (state.phase === PHASE_BREATHE) {
      const { t, inhale, phase } = world.breathProgress();
      void t;
      const cx = RING.centreX;
      const cy = RING.centreY;
      // The breathing circle swells on the inhale, shrinks on the exhale.
      const radius = inhale ? 70 + 55 * phase : 125 - 55 * phase;
      ctx.save();
      ctx.globalAlpha = 0.5 + 0.3 * state.brightness;
      ctx.strokeStyle = PALETTE.breath;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(cx, cy, radius, 0, TAU);
      ctx.stroke();
      ctx.globalAlpha = 0.12;
      ctx.fillStyle = PALETTE.breath;
      ctx.beginPath();
      ctx.arc(cx, cy, radius, 0, TAU);
      ctx.fill();
      ctx.restore();

      ctx.globalAlpha = 0.9;
      ctx.font = `300 34px ${FONT}`;
      ctx.fillText(inhale ? 'breathe in…' : 'breathe out…', FIELD.width / 2, 600);
      ctx.globalAlpha = 0.55;
      ctx.font = `16px ${FONT_UI}`;
      ctx.fillText(`breath ${state.breathIndex + 1} of ${BREATH.breaths}`, FIELD.width / 2, 632);
      ctx.globalAlpha = 1;
      return;
    }

    if (state.phase === PHASE_DONE) {
      ctx.globalAlpha = 0.9;
      ctx.font = `300 52px ${FONT}`;
      ctx.fillText('Sleep well.', FIELD.width / 2, 600);
      ctx.globalAlpha = 0.55;
      ctx.font = `italic 300 20px ${FONT}`;
      ctx.fillText('the ring is complete — goodnight', FIELD.width / 2, 640);
      ctx.globalAlpha = 0.45;
      ctx.font = `15px ${FONT_UI}`;
      ctx.fillText('press R or click to begin again', FIELD.width / 2, 676);
      ctx.globalAlpha = 1;
    }
  }

  /** Draw one frame of `world` at its current state. */
  function draw(world) {
    const { state } = world;
    drawSky(world);
    drawMoon(world);
    drawRing(world);
    drawLoosePiece(world);
    drawText(world);

    // The dim: one dark veil over the whole scene, deepening as the session
    // winds down. It never jumps — brightness only ever eases toward its target.
    const veil = (1 - state.brightness) * 0.62;
    if (veil > 0.001) {
      ctx.fillStyle = `rgba(3, 5, 16, ${veil.toFixed(3)})`;
      ctx.fillRect(0, 0, FIELD.width, FIELD.height);
    }
  }

  return { draw, canvas };
}
