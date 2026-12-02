// VOIDSLING VIII — read the game's tuning out of game/src/config.js
// without executing the game: a small static parse for the checks and
// the dossier. It pulls the save state, the ledger and the wave names.
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

const repo = join(fileURLToPath(new URL('.', import.meta.url)), '..');

/** The raw config source, for the checks that grep it. */
export function configSource() {
  return readFileSync(join(repo, 'game/src/config.js'), 'utf8');
}

/** The save-state numbers, parsed from the SAVE_STATE block. */
export function saveState() {
  const src = configSource();
  const num = (key) => {
    const m = src.match(new RegExp(`${key}:\\s*(\\d+)`));
    return m ? Number(m[1]) : null;
  };
  const str = (key) => {
    const m = src.match(new RegExp(`${key}:\\s*'([^']+)'`));
    return m ? m[1] : null;
  };
  return {
    wave: num('wave'),
    wavesTotal: num('wavesTotal'),
    waveName: str('waveName'),
    score: num('score'),
    best: num('best'),
    runs: num('runs'),
    lives: num('lives'),
    shards: num('shards'),
    hull: num('hull'),
    fuel: num('fuel'),
    multiplier: num('multiplier'),
    bossHp: num('bossHp'),
    timerSeconds: num('timerSeconds'),
  };
}

/** The ledger lines, parsed from the LEDGER block. */
export function ledger() {
  const src = configSource();
  const lines = [...src.matchAll(/\{ label: '([^']+)', value: (\d+) \}/g)];
  return lines.map(([, label, value]) => ({ label, value: Number(value) }));
}

if (import.meta.url === `file://${process.argv[1]}`) {
  console.log(JSON.stringify({ saveState: saveState(), ledger: ledger() }, null, 2));
}
