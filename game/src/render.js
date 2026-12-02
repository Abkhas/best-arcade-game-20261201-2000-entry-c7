// VOIDSLING VIII — the renderer: STAINED GLASS on canvas. Jewel tones
// set in dark lead over a deep violet-black field, gold light pooling
// where the glass glows. Every sprite is a glass panel bounded by a lead
// line — flat on purpose, ornate on purpose. No neon grid, no painted
// nebula: a cathedral window.
//
// THE HUD is a different anatomy from v1 on purpose. v1: score top-left,
// boss top-centre, wave top-right, resources along the bottom. v8: a LEFT
// vertical sidebar (score, best, wave stacked down the left edge), the
// boss band BOTTOM-CENTRE (THE VOID KING with HP pips, above the
// controls), and a RIGHT vertical resource rail (lives, hull and fuel as
// vertical bars down the right edge). The middle of the frame is the
// world, with the event headline ("SLINGSHOT! ×15") as the biggest text.

import { BOSS, FIELD, FLARES, FUEL, PALETTE } from './config.js';
import { CONTROL_LINE } from './input.js';

/** Format a score with a thousands separator. */
export function fmt(n) {
  return Math.round(n).toLocaleString('en-US');
}

/** Format a wave timer as M:SS. */
export function fmtTimer(seconds) {
  const s = Math.max(0, Math.ceil(seconds));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
}

/** A glass panel: a filled shape with a dark lead outline and a glow edge. */
function glassPanel(ctx, path, fill, glow, leadWidth = 4) {
  ctx.save();
  ctx.shadowColor = glow;
  ctx.shadowBlur = 18;
  ctx.fillStyle = fill;
  ctx.fill(path);
  ctx.restore();
  ctx.lineWidth = leadWidth;
  ctx.strokeStyle = PALETTE.lead;
  ctx.stroke(path);
  ctx.lineWidth = 1.5;
  ctx.strokeStyle = glow;
  ctx.globalAlpha = 0.55;
  ctx.stroke(path);
  ctx.globalAlpha = 1;
}

/** A circle path centred at (x, y) with radius r. */
function circlePath(ctx, x, y, r) {
  const p = new Path2D();
  p.arc(x, y, r, 0, Math.PI * 2);
  return p;
}

/** A diamond path (a shard) centred at (x, y) with half-size s. */
function diamondPath(ctx, x, y, s) {
  const p = new Path2D();
  p.moveTo(x, y - s);
  p.lineTo(x + s * 0.7, y);
  p.lineTo(x, y + s);
  p.lineTo(x - s * 0.7, y);
  p.closePath();
  return p;
}

/** Draw one ringed planet as a stained-glass panel: glass disc, lead ring, facet lines. */
export function drawPlanet(ctx, planet, now) {
  // Gravity ring: a dashed gold circle, the slingshot line.
  ctx.save();
  ctx.setLineDash([10, 8]);
  ctx.lineWidth = 2;
  ctx.strokeStyle = PALETTE.gold;
  ctx.globalAlpha = 0.75;
  ctx.beginPath();
  ctx.arc(planet.x, planet.y, planet.ring, 0, Math.PI * 2);
  ctx.stroke();
  ctx.restore();
  // Glass disc with lead edge.
  glassPanel(ctx, circlePath(ctx, planet.x, planet.y, planet.radius), planet.glass, planet.glow, 5);
  // Facet lines: the lead tracery inside the glass.
  ctx.save();
  ctx.strokeStyle = PALETTE.lead;
  ctx.lineWidth = 3;
  ctx.globalAlpha = 0.85;
  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * Math.PI * 2 + now * 0.05;
    ctx.beginPath();
    ctx.moveTo(planet.x, planet.y);
    ctx.lineTo(planet.x + Math.cos(a) * planet.radius, planet.y + Math.sin(a) * planet.radius);
    ctx.stroke();
  }
  ctx.restore();
  // Name, in gold, under the disc.
  ctx.fillStyle = PALETTE.goldLight;
  ctx.font = 'bold 20px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.fillText(planet.name, planet.x, planet.y + planet.radius + 26);
}

/** Draw the comet EMBER: a bright glass core, a gold trail, a fuel ring. */
export function drawEmber(ctx, state) {
  const e = state.ember;
  // Trail: fading gold glass.
  for (let i = 0; i < e.trail.length; i++) {
    const t = e.trail[i];
    const alpha = (1 - t.age / 1.2) * (i / e.trail.length) * 0.8;
    if (alpha <= 0) continue;
    ctx.globalAlpha = Math.max(0, alpha);
    ctx.fillStyle = PALETTE.cometTrail;
    ctx.beginPath();
    ctx.arc(t.x, t.y, 10 * (i / e.trail.length) + 2, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
  // Flame trail while FUEL BURN is active.
  if (e.burnTimer > 0) {
    ctx.save();
    ctx.shadowColor = PALETTE.flare;
    ctx.shadowBlur = 24;
    ctx.fillStyle = PALETTE.flare;
    ctx.beginPath();
    ctx.arc(e.x - Math.cos(e.angle) * 26, e.y - Math.sin(e.angle) * 26, 12, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
  // Fuel ring around the comet: the FUEL system, visible on the ship.
  const fuelFrac = state.fuel / FUEL.max;
  ctx.save();
  ctx.lineWidth = 5;
  ctx.strokeStyle = '#2a1a3d';
  ctx.beginPath();
  ctx.arc(e.x, e.y, 24, 0, Math.PI * 2);
  ctx.stroke();
  ctx.lineWidth = 5;
  ctx.strokeStyle = fuelFrac > 0.2 ? PALETTE.amberGlow : PALETTE.flare;
  ctx.beginPath();
  ctx.arc(e.x, e.y, 24, -Math.PI / 2, -Math.PI / 2 + fuelFrac * Math.PI * 2);
  ctx.stroke();
  ctx.restore();
  // Glass core.
  glassPanel(ctx, circlePath(ctx, e.x, e.y, 14), '#fff3d6', PALETTE.cometTrail, 3);
  // Multiplier at the tail, BELOW the comet (clear of VESPER's label and HALCYON's ring).
  ctx.fillStyle = PALETTE.gold;
  ctx.font = 'bold 22px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.fillText(`×${state.multiplier}`, e.x, e.y + 42);
}

/** Draw the boss THE VOID KING: a black disc in a magenta glass ring, with HP pips. */
export function drawBoss(ctx, state, x, y) {
  const r = 34;
  glassPanel(ctx, circlePath(ctx, x, y, r), '#000000', '#ff4fd8', 4);
  // HP pips inside the disc, amber on black.
  for (let i = 0; i < 5; i++) {
    ctx.fillStyle = i < state.bossHp ? PALETTE.amberGlow : '#3a2b4d';
    ctx.beginPath();
    ctx.arc(x - 20 + i * 10, y, 4, 0, Math.PI * 2);
    ctx.fill();
  }
}

/** Draw a solar flare: a long fast tongue of fire, not a light dot. */
export function drawFlare(ctx, flare) {
  ctx.save();
  ctx.translate(flare.x, flare.y);
  ctx.rotate(flare.angle);
  ctx.shadowColor = PALETTE.flare;
  ctx.shadowBlur = 20;
  ctx.fillStyle = PALETTE.flare;
  ctx.beginPath();
  ctx.moveTo(0, -10);
  ctx.lineTo(flare.length, 0);
  ctx.lineTo(0, 10);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

/** The LEFT vertical sidebar: score, best, wave — stacked down the left edge. */
export function drawSidebar(ctx, state) {
  const x = 24;
  ctx.textAlign = 'left';
  ctx.fillStyle = PALETTE.gold;
  ctx.font = 'bold 15px Georgia, serif';
  ctx.fillText('SCORE', x, 60);
  ctx.fillStyle = PALETTE.text;
  ctx.font = 'bold 34px Georgia, serif';
  ctx.fillText(fmt(state.score), x, 96);
  ctx.fillStyle = PALETTE.muted;
  ctx.font = 'bold 15px Georgia, serif';
  ctx.fillText(`BEST ${fmt(state.best)}`, x, 124);
  ctx.fillStyle = PALETTE.gold;
  ctx.font = 'bold 15px Georgia, serif';
  ctx.fillText(`WAVE ${state.wave} OF ${state.wavesTotal}`, x, 170);
  ctx.fillStyle = PALETTE.text;
  ctx.font = 'bold 26px Georgia, serif';
  ctx.fillText(state.waveName, x, 200);
  ctx.fillStyle = PALETTE.muted;
  ctx.font = 'bold 15px Georgia, serif';
  ctx.fillText(`${fmtTimer(state.timerSeconds)} — WAVE ENDS`, x, 228);
  ctx.fillStyle = PALETTE.gold;
  ctx.font = 'bold 15px Georgia, serif';
  ctx.fillText(`RUNS ${state.runs}`, x, 256);
}

/** The RIGHT vertical resource rail: lives, hull and fuel as vertical bars.
 * Explicit positions with room between sections — the percent labels never
 * touch the next section's heading. */
export function drawResourceRail(ctx, state) {
  const x = FIELD.width - 56;
  ctx.textAlign = 'center';
  // LIVES: label 44, diamonds 78..150.
  ctx.fillStyle = PALETTE.gold;
  ctx.font = 'bold 14px Georgia, serif';
  ctx.fillText('LIVES', x, 44);
  for (let i = 0; i < state.lives; i++) {
    glassPanel(ctx, diamondPath(ctx, x, 78 + i * 24, 9), PALETTE.amber, PALETTE.amberGlow, 2);
  }
  // HULL: label 180, bar 190..300, percent 318.
  ctx.fillStyle = PALETTE.gold;
  ctx.font = 'bold 14px Georgia, serif';
  ctx.fillText('HULL', x, 180);
  ctx.fillStyle = '#2a1a3d';
  ctx.fillRect(x - 10, 190, 20, 110);
  ctx.fillStyle = state.hull > 30 ? PALETTE.emeraldGlow : PALETTE.flare;
  ctx.fillRect(x - 10, 190 + 110 * (1 - state.hull / 100), 20, 110 * (state.hull / 100));
  ctx.strokeStyle = PALETTE.lead;
  ctx.lineWidth = 3;
  ctx.strokeRect(x - 10, 190, 20, 110);
  ctx.fillStyle = PALETTE.text;
  ctx.font = 'bold 15px Georgia, serif';
  ctx.fillText(`${state.hull}%`, x, 318);
  // FUEL: label 352, bar 362..472, percent 490.
  ctx.fillStyle = PALETTE.gold;
  ctx.font = 'bold 14px Georgia, serif';
  ctx.fillText('FUEL', x, 352);
  ctx.fillStyle = '#2a1a3d';
  ctx.fillRect(x - 10, 362, 20, 110);
  ctx.fillStyle = state.fuel > FUEL.lowWarningAt ? PALETTE.amberGlow : PALETTE.flare;
  ctx.fillRect(x - 10, 362 + 110 * (1 - state.fuel / FUEL.max), 20, 110 * (state.fuel / FUEL.max));
  ctx.strokeStyle = PALETTE.lead;
  ctx.lineWidth = 3;
  ctx.strokeRect(x - 10, 362, 20, 110);
  ctx.fillStyle = PALETTE.text;
  ctx.font = 'bold 15px Georgia, serif';
  ctx.fillText(`${Math.round(state.fuel)}%`, x, 490);
  // SHARDS: label 524, value 550.
  ctx.fillStyle = PALETTE.gold;
  ctx.font = 'bold 14px Georgia, serif';
  ctx.fillText('SHARDS', x, 524);
  ctx.fillStyle = PALETTE.text;
  ctx.font = 'bold 20px Georgia, serif';
  ctx.fillText(`${state.shards}`, x, 550);
  // FUEL LOW warning, when the tank is nearly empty.
  if (state.fuel <= FUEL.lowWarningAt && !state.gameOver) {
    ctx.fillStyle = PALETTE.flare;
    ctx.font = 'bold 17px Georgia, serif';
    ctx.fillText('FUEL LOW', x, 584);
    ctx.fillStyle = PALETTE.text;
    ctx.font = 'bold 13px Georgia, serif';
    ctx.fillText('SLINGSHOT', x, 604);
    ctx.fillText('TO REFILL', x, 622);
  }
}

/** The BOTTOM-CENTRE boss band, TWO rows: disc + name/HP on row 1, the
 * controls centred on row 2 — never overlapping, whatever the widths. */
export function drawBossBand(ctx, state) {
  const cx = FIELD.width / 2;
  const y = FIELD.height - 66;
  ctx.textAlign = 'center';
  ctx.fillStyle = PALETTE.panel;
  ctx.globalAlpha = 0.92;
  ctx.fillRect(cx - 330, y - 36, 660, 76);
  ctx.globalAlpha = 1;
  ctx.strokeStyle = PALETTE.panelEdge;
  ctx.lineWidth = 2;
  ctx.strokeRect(cx - 330, y - 36, 660, 76);
  drawBoss(ctx, state, cx - 290, y - 10);
  ctx.fillStyle = PALETTE.text;
  ctx.font = 'bold 19px Georgia, serif';
  ctx.fillText(BOSS.name, cx - 150, y - 20);
  ctx.fillStyle = PALETTE.muted;
  ctx.font = 'bold 14px Georgia, serif';
  ctx.fillText(`HP ${state.bossHp}/5 · NEXT: ${state.bossPhase}`, cx - 150, y + 2);
  ctx.fillStyle = PALETTE.gold;
  ctx.font = 'bold 14px Georgia, serif';
  ctx.fillText('[B] BURST 10 · [O] LOCK 5 · [F] BURN 20 · [R] RESTART', cx, y + 26);
}

/** The event headline: the biggest text on the cover, an event not a number. */
export function drawHeadline(ctx, text, x, y) {
  ctx.save();
  ctx.shadowColor = PALETTE.amberGlow;
  ctx.shadowBlur = 26;
  ctx.fillStyle = PALETTE.goldLight;
  ctx.font = 'bold 54px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.fillText(text, x, y);
  ctx.restore();
}

/** The full scene: field, planets, shards, rocks, flares, ember, HUD. */
export function drawScene(ctx, state, now = 0) {
  // Field: deep violet-black with a faint lead tracery grid.
  ctx.fillStyle = PALETTE.field;
  ctx.fillRect(0, 0, FIELD.width, FIELD.height);
  ctx.save();
  ctx.strokeStyle = '#1e1233';
  ctx.lineWidth = 1;
  for (let x = 0; x <= FIELD.width; x += 80) {
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, FIELD.height);
    ctx.stroke();
  }
  for (let y = 0; y <= FIELD.height; y += 80) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(FIELD.width, y);
    ctx.stroke();
  }
  ctx.restore();
  // Gold light pooling at the top: the dying star's glow.
  const glow = ctx.createRadialGradient(640, 60, 10, 640, 60, 420);
  glow.addColorStop(0, 'rgba(242, 201, 76, 0.20)');
  glow.addColorStop(1, 'rgba(242, 201, 76, 0)');
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, FIELD.width, FIELD.height);

  for (const planet of state.planets) drawPlanet(ctx, planet, now);
  for (const flare of state.flares) drawFlare(ctx, flare);
  // Shards: gold glass diamonds, pulsing.
  for (const shard of state.shardsOnField) {
    const pulse = 0.75 + 0.25 * Math.sin(now * 2 + shard.phase);
    ctx.globalAlpha = pulse;
    glassPanel(ctx, diamondPath(ctx, shard.x, shard.y, shard.size), PALETTE.shard, PALETTE.amberGlow, 2);
  }
  ctx.globalAlpha = 1;
  // Rocks: violet glass pentagons with a lead X.
  for (const rock of state.rocks) {
    ctx.save();
    ctx.translate(rock.x, rock.y);
    ctx.rotate(rock.angle);
    const p = new Path2D();
    for (let i = 0; i < 5; i++) {
      const a = (i / 5) * Math.PI * 2 - Math.PI / 2;
      const px = Math.cos(a) * rock.r;
      const py = Math.sin(a) * rock.r;
      if (i === 0) p.moveTo(px, py);
      else p.lineTo(px, py);
    }
    p.closePath();
    glassPanel(ctx, p, PALETTE.rock, PALETTE.rockEdge, 3);
    ctx.strokeStyle = PALETTE.lead;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(-rock.r * 0.5, -rock.r * 0.5);
    ctx.lineTo(rock.r * 0.5, rock.r * 0.5);
    ctx.moveTo(rock.r * 0.5, -rock.r * 0.5);
    ctx.lineTo(-rock.r * 0.5, rock.r * 0.5);
    ctx.stroke();
    ctx.restore();
  }
  drawEmber(ctx, state);
  // The last slingshot's fuel gain, printed in the world where it happened.
  if (state.lastFuelGain && state.lastFuelGain.age < 2.5) {
    ctx.globalAlpha = Math.max(0, 1 - state.lastFuelGain.age / 2.5);
    ctx.fillStyle = PALETTE.amberGlow;
    ctx.font = 'bold 22px Georgia, serif';
    ctx.textAlign = 'center';
    ctx.fillText(`+${state.lastFuelGain.amount} FUEL`, state.lastFuelGain.x, state.lastFuelGain.y);
    ctx.globalAlpha = 1;
  }
  // Flare warning, top of the field, clear of the sidebar.
  ctx.fillStyle = PALETTE.flare;
  ctx.font = 'bold 16px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.fillText(`FLARES · ${FLARES.incoming} INCOMING · ${FLARES.countdownSeconds}s`, 640, 46);

  drawSidebar(ctx, state);
  drawResourceRail(ctx, state);
  drawBossBand(ctx, state);
}
