// VOIDSLING VIII — STAINED GLASS: the hand-in program (Node 22, stdlib only).
// The game is game/ — plain static files a desktop browser loads offline
// (game/index.html and its ES modules, no library, no network request) —
// and this program hands it in: it copies game/ and screenshots/ beside
// this file to /output and writes /output/dossier.json, the summary the
// judge reads, with the vendored make.fun library. Outside the grader,
// MAKEFUN_OUTPUT_DIR stands in for /output:
//   mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
//
// The game itself: pilot the comet EMBER through a collapsing star system.
// Slingshot around the planets — the closer you pass a gravity ring, the
// faster you fly and the bigger your multiplier. Eat the shards. Don't
// touch the dark. The second system is FUEL: steering burns fuel (2 a
// second thrusting, 0.3 coasting) and slingshots refill it (+12 to +25,
// closer = more). At FUEL 0 you DRIFT — no steering until gravity hands
// you a slingshot. [F] FUEL BURN spends 20 fuel for 1.6x speed and +1
// multiplier for 5 seconds. The look is STAINED GLASS, a deliberate
// cathedral-window style: jewel tones (ruby, sapphire, emerald, amber)
// set in dark lead over a deep violet-black field, gold light pooling
// where the glass glows. The HUD is a different anatomy from v1: a LEFT
// sidebar (score, best, wave), the boss band BOTTOM-CENTRE, and a RIGHT
// resource rail (lives, hull, fuel as vertical bars). One save state,
// every screenshot: WAVE 10 OF 10 "DAWN", SCORE 44,310, BEST 47,900,
// RUNS 55, LIVES 4, SHARDS 61, HULL 66%, FUEL 58%, ×15, BOSS HP 1/5,
// 0:36. Ledger sums to 44,310.

import { cpSync, existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier } from './vendor/makefun-game.ts';
import { DossierError, type DossierCaps } from './vendor/makefun-game.ts';

const here = fileURLToPath(new URL('.', import.meta.url));
const out = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

/**
 * Copy the dossier to the output directory: the judge compares entries by
 * /output/dossier.json, so the hand-in is not complete until it is there.
 * buildDossier writes it; this function is the explicit step that puts it
 * in place and reports where it landed.
 */
export function copyDossierToOutput(dossierText, outDir) {
  mkdirSync(outDir, { recursive: true });
  const target = join(outDir, 'dossier.json');
  writeFileSync(target, dossierText);
  return target;
}

/** Run the hand-in: copy the game and the screenshots, then build the dossier. */
export function runNodeChecks() {
  mkdirSync(out, { recursive: true });
  cpSync(join(here, 'game'), join(out, 'game'), { recursive: true });
  mkdirSync(join(out, 'screenshots'), { recursive: true });
  if (existsSync(join(here, 'screenshots'))) {
    cpSync(join(here, 'screenshots'), join(out, 'screenshots'), { recursive: true });
  }
  // The scorer's own caps: only text_max_bytes shapes the bytes; the
  // others refuse an entry the scorer would refuse (more than 4
  // screenshots or one over 256 KiB; more than 993 files in game/ or 48
  // MiB of game files, or a path under game/ over 1000 bytes).
  const caps = {
    text_max_bytes: 163840,
    screenshots: { max: 4, max_bytes: 262144 },
    game_max_files: 993,
    game_max_bytes: 50331648,
    game_path_max_bytes: 1000,
  };
  const dossierText = buildDossier(out, caps);
  return copyDossierToOutput(dossierText, out);
}

// The Node branch: the grader runs `node main.ts` with cwd `/`, /bot
// read-only, no network, /output writable, 10s wall. It must exit 0 and
// leave dossier.json in $MAKEFUN_OUTPUT_DIR. A DossierError means the
// entry itself is invalid (a cap the scorer would refuse), so that is the
// one case where a non-zero exit is honest — anything else is a bug in
// this file, and it must never crash the grader's run.
try {
  const target = runNodeChecks();
  console.log(`VOIDSLING VIII — dossier written: ${target}`);
} catch (err) {
  if (err instanceof DossierError) {
    console.error(`main.ts: no dossier.json written: ${err.message}`);
    process.exitCode = 1;
  } else {
    console.error(`main.ts: hand-in failed: ${err instanceof Error ? err.message : String(err)}`);
    process.exitCode = 1;
  }
}
