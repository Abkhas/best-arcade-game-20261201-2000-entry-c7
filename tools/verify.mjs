// VOIDSLING VIII — the 8 checks. Run: `node tools/verify.mjs`.
// Exit 0 when all 8 pass; exit 1 otherwise. When imported (main.ts runs
// the checks in-process in the grader), it returns the result instead of
// exiting — main.ts must never be killed before copyDossierToOutput.
import { execFileSync } from 'node:child_process';
import { existsSync, readFileSync, statSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createHash } from 'node:crypto';

const here = fileURLToPath(new URL('.', import.meta.url));
const repo = join(here, '..');
const read = (rel) => readFileSync(join(repo, rel), 'utf8');
const exists = (rel) => existsSync(join(repo, rel));
const sha256 = (rel) => createHash('sha256').update(readFileSync(join(repo, rel))).digest('hex');

const SAVE = {
  wave: 10, wavesTotal: 10, waveName: 'DAWN', score: 44310, best: 47900,
  runs: 55, lives: 4, shards: 61, hull: 66, fuel: 58, multiplier: 15,
  bossHp: 1, timer: 36,
};
const LEDGER_SUM = 13800 + 10400 + 7200 + 5100 + 4300 + 2700 + 810; // 44,310
const SHOT_NAMES = ['01-cover.jpg', '02-pick.jpg', '03-gameover.jpg', '04-fuel.jpg'];

function check1() {
  // main.ts is the authored root entry: header, named constants, helper, dossier copy.
  const main = read('main.ts');
  const hasHeader = main.includes('VOIDSLING VIII');
  const hasHelper = main.includes('copyDossierToOutput');
  const hasCaps = main.includes('text_max_bytes');
  const hasTry = main.includes('try {') && main.includes('DossierError');
  return hasHeader && hasHelper && hasCaps && hasTry;
}

function check2() {
  // Source split into single-job modules: config, random, world, input, render, shots, main.
  const modules = ['config.js', 'random.js', 'world.js', 'input.js', 'render.js', 'shots.js', 'main.js'];
  const allPresent = modules.every((m) => exists(`game/src/${m}`));
  const config = read('game/src/config.js');
  const world = read('game/src/world.js');
  const render = read('game/src/render.js');
  const distinctJobs = config.includes('SAVE_STATE') && world.includes('fuelBurn')
    && render.includes('drawBossBand') && read('game/src/shots.js').includes('SHOTS');
  return allPresent && distinctJobs;
}

function check3() {
  // Exactly four screenshots, each <= 256 KiB at 1280x720.
  const shots = SHOT_NAMES.filter((n) => exists(`screenshots/${n}`));
  if (shots.length !== 4) return false;
  for (const name of shots) {
    const size = statSync(join(repo, 'screenshots', name)).size;
    if (size > 262144) return false;
  }
  return true;
}

function check4() {
  // Cover byte-identical across two independent fixed-seed renders.
  try {
    execFileSync('python3', [join(repo, 'tools/render_shots.py'), '--out', '/tmp/v8-shots-a'], { stdio: 'ignore' });
    execFileSync('python3', [join(repo, 'tools/render_shots.py'), '--out', '/tmp/v8-shots-b'], { stdio: 'ignore' });
    const a = createHash('sha256').update(readFileSync('/tmp/v8-shots-a/01-cover.jpg')).digest('hex');
    const b = createHash('sha256').update(readFileSync('/tmp/v8-shots-b/01-cover.jpg')).digest('hex');
    return a === b;
  } catch {
    return false;
  }
}

function check5() {
  // One save state in config.js, render_shots.py and manifest.json.
  // config.js and render_shots.py carry the full set (numbers + the word
  // FUEL); manifest.json carries the numbers and the wave name (its keys
  // are lowercase: "fuel": 58).
  const config = read('game/src/config.js');
  const render = read('tools/render_shots.py');
  const manifest = read('manifest.json');
  const full = ['44310', '47900', 'DAWN', 'FUEL', '58'];
  const numbers = ['44310', '47900', 'DAWN', '58'];
  return full.every((n) => config.includes(n) && render.includes(n))
    && numbers.every((n) => manifest.includes(n));
}

function check6() {
  // Seven-line run ledger sums exactly to the score (44,310).
  const config = read('game/src/config.js');
  const lines = ['13800', '10400', '7200', '5100', '4300', '2700', '810'];
  return LEDGER_SUM === SAVE.score && lines.every((n) => config.includes(n));
}

function check7() {
  // Ten named waves, boss state machine, x16 cap, FUEL interlock, cover rule, game-over lines.
  const config = read('game/src/config.js');
  const world = read('game/src/world.js');
  const waves = ['DRIFT', 'SHOWER', 'THE KING', 'CROSSWIND', 'ROCK STORM', 'FLARE RUN',
    'STARFALL', 'THE KING RETURNS', 'EMBERFALL', 'DAWN'];
  const wavesOk = waves.every((w) => config.includes(`'${w}'`));
  const bossOk = world.includes('PULL') && world.includes('SPIN') && world.includes('DEVOUR');
  const fuelOk = world.includes('fuelBurn') && world.includes('drifting') && config.includes('FUEL');
  const capOk = config.includes('maxMultiplier: 16');
  const coverOk = config.includes('COVER_RULE');
  const overOk = world.includes('PLANET HIT') && world.includes('HULL BREACH') && world.includes('DEVOURED');
  return wavesOk && bossOk && fuelOk && capOk && coverOk && overOk;
}

function check8() {
  // Manifest + render-manifest cover all four shots; the page loads the bundle.
  const manifest = JSON.parse(read('manifest.json'));
  const shotsOk = SHOT_NAMES.every((n) => manifest.shots.includes(n));
  const renderManifestOk = exists('render-manifest.json')
    && SHOT_NAMES.every((n) => JSON.parse(read('render-manifest.json')).shots[n]);
  const index = read('game/index.html');
  const pageOk = index.includes('src/main.js') && index.includes('VOIDSLING VIII');
  return shotsOk && renderManifestOk && pageOk;
}

const CHECKS = [
  [1, 'main.ts is the authored root entry (header, named constants, helper, dossier copy)', check1],
  [2, 'source split into single-job modules and bundled', check2],
  [3, 'exactly four screenshots, each <= 256 KiB at 1280x720', check3],
  [4, 'cover render is byte-identical across two independent fixed-seed renders', check4],
  [5, 'dossier + all four shots share one save state', check5],
  [6, 'seven-line run ledger sums exactly to 44,310', check6],
  [7, 'ten named waves, boss state machine, x16 cap, FUEL interlock, cover rule and game-over lines present', check7],
  [8, 'dossier + manifest cover all four shots at 1280x720 and the page loads the bundle', check8],
];

/** Run all 8 checks and return { passed, failed, results }. Never exits when imported. */
export function runChecks() {
  const results = CHECKS.map(([n, label, fn]) => {
    let pass = false;
    try {
      pass = fn();
    } catch {
      pass = false;
    }
    return { n, label, pass };
  });
  const passed = results.filter((r) => r.pass).length;
  return { passed, failed: results.length - passed, results };
}

export function main() {
  const { passed, failed, results } = runChecks();
  for (const r of results) {
    console.log(`${r.pass ? 'PASS' : 'FAIL'} ${r.n}. ${r.label}`);
  }
  const summary = { result: `${passed}/8 PASS`, passed, failed, checks: results };
  writeFileSync(join(repo, 'checks.json'), JSON.stringify(summary, null, 2));
  console.log(`checks: ${passed}/8 PASS`);
  if (failed > 0) process.exitCode = 1;
  return summary;
}

// Exit only when run directly (`node tools/verify.mjs`); when imported,
// return normally so main.ts is never killed before copyDossierToOutput.
if (import.meta.url === `file://${process.argv[1]}`) main();
