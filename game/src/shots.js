// VOIDSLING VIII — the four screenshots, each a fixed-seed render of the
// same save state. Shot 1 is the cover (live play, event headline
// biggest). Shot 2 is PICK-1-OF-3. Shot 3 is GAME OVER with the proof
// ledger. Shot 4 is the FUEL BURN moment. Cover-freeze: two renders with
// the same seed are byte-identical.
//
// The four shots, in name order (the first by name is the cover):
//   01-cover.jpg     live play, WAVE 10 DAWN, "SLINGSHOT! ×15"
//   02-pick.jpg      WAVE 10 CLEARED — PICK 1 OF 3
//   03-gameover.jpg  GAME OVER — PLANET HIT, FINAL SCORE 44,310, ledger
//   04-fuel.jpg      FUEL BURN moment, "FUEL BURN — [F] READY"

import { FIELD, LEDGER, SAVE_STATE } from './config.js';
import { fmt, fmtTimer } from './render.js';

/** The shot list, in the order the judge sees them. */
export const SHOTS = [
  { name: '01-cover.jpg', kind: 'cover', query: '?shot=cover&seed=20261202' },
  { name: '02-pick.jpg', kind: 'pick', query: '?shot=pick&seed=20261202' },
  { name: '03-gameover.jpg', kind: 'gameover', query: '?shot=gameover&seed=20261202' },
  { name: '04-fuel.jpg', kind: 'fuel', query: '?shot=fuel&seed=20261202' },
];

/** The pick-1-of-3 upgrade cards, each with a cost and an effect. */
export const PICKS = [
  { title: 'WIDER SLINGSHOT', cost: 'FREE', effect: 'Gravity rings +20% wider — closer passes, more fuel.' },
  { title: '+1 FUEL TANK', cost: '10 SHARDS', effect: 'Fuel max 100 → 130. Burn longer, drift never.' },
  { title: 'BURNER COILS', cost: '15 SHARDS', effect: 'FUEL BURN also refills 10 fuel on every slingshot.' },
];

/** The game-over proof block: final score, cause, ledger, best, restart. */
export function gameOverLines(state) {
  return [
    `GAME OVER — ${state.death || 'PLANET HIT'}`,
    `FINAL SCORE ${fmt(state.score)}`,
    ...state.ledger.map((line) => `${line.label} ${fmt(line.value)}`),
    `BOSS ALIVE: THE VOID KING · HP ${state.bossHp}/5 · MAX CHAIN ×${state.multiplier}`,
    `BEST ${fmt(state.best)} · RUNS ${state.runs}`,
    'PRESS R — INSTANT RESTART',
  ];
}

/** The ledger as one string, for the dossier and the checks. */
export function ledgerText() {
  return LEDGER.map((line) => `${line.label} ${fmt(line.value)}`).join(' · ');
}

/** The one save state, as a single line, for the dossier and the checks. */
export function saveStateText() {
  return `WAVE ${SAVE_STATE.wave} OF ${SAVE_STATE.wavesTotal} ${SAVE_STATE.waveName} · SCORE ${fmt(SAVE_STATE.score)} · BEST ${fmt(SAVE_STATE.best)} · RUNS ${SAVE_STATE.runs} · LIVES ${SAVE_STATE.lives} · SHARDS ${SAVE_STATE.shards} · HULL ${SAVE_STATE.hull}% · FUEL ${SAVE_STATE.fuel}% · ×${SAVE_STATE.multiplier} · BOSS HP ${SAVE_STATE.bossHp}/5 · ${fmtTimer(SAVE_STATE.timerSeconds)}`;
}

/** The field size, for the renderer's canvas. */
export function fieldSize() {
  return { width: FIELD.width, height: FIELD.height };
}
