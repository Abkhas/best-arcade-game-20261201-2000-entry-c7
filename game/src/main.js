// VOIDSLING VIII — the game loop: boot the canvas, run the fixed-step
// simulation, draw the scene. The browser entry point (game/index.html
// loads this module). The shot query (?shot=cover|pick|gameover|fuel)
// freezes one moment for the screenshots; without it, the game plays.
//
// Controls: arrows/WASD thrust + steer (same frame), [B] BURST (10
// shards, clear rocks), [O] ORBIT LOCK (5 shards, harvest 20 next wave),
// [F] FUEL BURN (20 fuel, speed + multiplier for 5s), [R] instant
// restart — no loading, no menu, straight back into play.

import { FIELD, STEP } from './config.js';
import { bindInput, createInput } from './input.js';
import { drawBossBand, drawHeadline, drawResourceRail, drawScene, drawSidebar, fmt, fmtTimer } from './render.js';
import { PICKS, SHOTS, gameOverLines, saveStateText } from './shots.js';
import { burst, createState, endRun, fuelBurn, orbitLock, step, waveLabel } from './world.js';

/** The shot the URL asks for, or null for live play. */
export function shotFromQuery(search = globalThis.location?.search ?? '') {
  const params = new URLSearchParams(search);
  const shot = params.get('shot');
  if (!shot) return null;
  return SHOTS.find((s) => s.kind === shot) ?? null;
}

/** Draw the PICK-1-OF-3 screen over the frozen scene. */
function drawPick(ctx, state) {
  drawScene(ctx, state, 0);
  ctx.fillStyle = 'rgba(10, 5, 18, 0.82)';
  ctx.fillRect(0, 0, FIELD.width, FIELD.height);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#f2c94c';
  ctx.font = 'bold 40px Georgia, serif';
  ctx.fillText(`WAVE ${state.wave} CLEARED — PICK 1 OF 3`, FIELD.width / 2, 130);
  ctx.fillStyle = '#f5ead0';
  ctx.font = 'bold 18px Georgia, serif';
  ctx.fillText(saveStateText(), FIELD.width / 2, 168);
  PICKS.forEach((pick, i) => {
    const x = 250 + i * 260;
    const y = 220;
    ctx.fillStyle = '#1c1030';
    ctx.fillRect(x, y, 220, 240);
    ctx.strokeStyle = '#3d2560';
    ctx.lineWidth = 3;
    ctx.strokeRect(x, y, 220, 240);
    ctx.fillStyle = '#f2c94c';
    ctx.font = 'bold 20px Georgia, serif';
    ctx.fillText(pick.title, x + 110, y + 44);
    ctx.fillStyle = '#ffd25e';
    ctx.font = 'bold 16px Georgia, serif';
    ctx.fillText(pick.cost, x + 110, y + 78);
    ctx.fillStyle = '#f5ead0';
    ctx.font = '16px Georgia, serif';
    wrapText(ctx, pick.effect, x + 110, y + 116, 190, 22);
    ctx.fillStyle = '#4fe0a8';
    ctx.font = 'bold 17px Georgia, serif';
    ctx.fillText('TAKE IT', x + 110, y + 210);
  });
}

/** Wrap text to a width, centred. */
function wrapText(ctx, text, cx, y, maxWidth, lineHeight) {
  const words = text.split(' ');
  const lines = [''];
  for (const word of words) {
    const test = lines[lines.length - 1] ? `${lines[lines.length - 1]} ${word}` : word;
    if (ctx.measureText(test).width > maxWidth && lines[lines.length - 1]) lines.push(word);
    else lines[lines.length - 1] = test;
  }
  lines.forEach((line, i) => ctx.fillText(line, cx, y + i * lineHeight));
}

/** Draw the GAME OVER screen with the proof ledger. */
function drawGameOver(ctx, state) {
  drawScene(ctx, state, 0);
  ctx.fillStyle = 'rgba(10, 5, 18, 0.85)';
  ctx.fillRect(0, 0, FIELD.width, FIELD.height);
  const lines = gameOverLines(state);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ff5c73';
  ctx.font = 'bold 44px Georgia, serif';
  ctx.fillText(lines[0], FIELD.width / 2, 120);
  ctx.fillStyle = '#f5ead0';
  ctx.font = 'bold 58px Georgia, serif';
  ctx.fillText(lines[1], FIELD.width / 2, 196);
  ctx.font = '19px Georgia, serif';
  lines.slice(2, 9).forEach((line, i) => {
    ctx.fillStyle = i === 6 ? '#ffd25e' : '#f5ead0';
    ctx.fillText(line, FIELD.width / 2, 248 + i * 30);
  });
  ctx.fillStyle = '#b8a88f';
  ctx.font = 'bold 16px Georgia, serif';
  ctx.fillText(lines[9], FIELD.width / 2, 500);
  ctx.fillStyle = '#4fe0a8';
  ctx.font = 'bold 20px Georgia, serif';
  ctx.fillText(lines[10], FIELD.width / 2, 540);
}

/** Draw the FUEL BURN moment: the comet burning, flame trail, "FUEL BURN — [F] READY". */
function drawFuel(ctx, state) {
  const burning = { ...state, ember: { ...state.ember, burnTimer: 4.2 } };
  drawScene(ctx, burning, 0);
  drawHeadline(ctx, 'FUEL BURN!', FIELD.width / 2, 130);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffd25e';
  ctx.font = 'bold 24px Georgia, serif';
  ctx.fillText('[F] READY — 20 FUEL · +1 MULTIPLIER · 5s', FIELD.width / 2, 170);
}

/** Boot the game in the browser. */
export function boot() {
  const canvas = document.getElementById('game');
  const ctx = canvas.getContext('2d');
  const scale = () => {
    const s = Math.min(window.innerWidth / FIELD.width, window.innerHeight / FIELD.height);
    canvas.width = FIELD.width * s;
    canvas.height = FIELD.height * s;
    ctx.setTransform(s, 0, 0, s, 0, 0);
  };
  scale();
  window.addEventListener('resize', scale);

  const state = createState();
  const input = createInput();
  bindInput(input, window);
  const shot = shotFromQuery();
  if (shot) {
    // A frozen screenshot moment: draw once, deterministically.
    if (shot.kind === 'pick') drawPick(ctx, state);
    else if (shot.kind === 'gameover') {
      endRun(state, 'PLANET HIT');
      drawGameOver(ctx, state);
    } else if (shot.kind === 'fuel') drawFuel(ctx, state);
    else {
      drawScene(ctx, state, 0);
      // Headline TOP-CENTRE, clear of the planets and the ember.
      drawHeadline(ctx, `SLINGSHOT! ×${state.multiplier}`, FIELD.width / 2, 130);
    }
    document.getElementById('status').textContent = saveStateText();
    return;
  }

  // Live play.
  let last = performance.now();
  let acc = 0;
  const frame = (now) => {
    const dt = Math.min(0.1, (now - last) / 1000);
    last = now;
    acc += dt;
    while (acc >= STEP) {
      step(state, input, STEP);
      acc -= STEP;
      if (input.burst) {
        burst(state);
        input.burst = false;
      }
      if (input.orbitLock) {
        orbitLock(state);
        input.orbitLock = false;
      }
      if (input.fuelBurn) {
        fuelBurn(state);
        input.fuelBurn = false;
      }
      if (input.restart) {
        const fresh = createState();
        Object.assign(state, fresh);
        input.restart = false;
      }
    }
    drawScene(ctx, state, now / 1000);
    if (!state.gameOver) {
      drawHeadline(ctx, `SLINGSHOT! ×${state.multiplier}`, FIELD.width / 2, 130);
    }
    document.getElementById('status').textContent = `${waveLabel(state)} · SCORE ${fmt(state.score)} · FUEL ${Math.round(state.fuel)}%`;
    requestAnimationFrame(frame);
  };
  requestAnimationFrame(frame);
}

if (typeof document !== 'undefined') boot();
