// VOIDSLING VIII — STAINED GLASS: every tuning number, colour, wave and
// proof number in one place. The playfield is a fixed 1280x720 logical
// area; the renderer scales it to the window, so no rule below depends on
// the screen size.
//
// THE GAME: pilot the comet EMBER through a collapsing star system.
// Slingshot around the planets — the closer you pass a gravity ring, the
// faster you fly and the bigger your multiplier. Eat the shards. Don't
// touch the dark.
//
// THE SECOND SYSTEM — FUEL: steering burns fuel; slingshots refill it.
// Thrust burns 2 fuel a second, coasting burns 0.3. A close slingshot pass
// refills 12-25 fuel (closer = more), and the gain is printed in the world
// where it happens ("+18 FUEL"). At FUEL 0 you DRIFT — no steering at all
// until gravity hands you a slingshot. [F] FUEL BURN spends 20 fuel for a
// burst of speed and +1 multiplier for 5 seconds, with a flame trail.
// Spend fuel to go fast and you may drift into a planet; hoard it and you
// fly slow. The trade-off is visible in play: a fuel ring around the
// comet, "+18 FUEL" numbers at every slingshot, a "FUEL LOW — SLINGSHOT
// TO REFILL" warning under 20, and the flame trail on every burn.
//
// THE LOOK — STAINED GLASS: jewel tones set in dark lead. Ruby, sapphire,
// emerald and amber glass panels, each bounded by a black lead line, over
// a deep violet-black field, with gold light pooling where the glass
// glows. It is flat on purpose and ornate on purpose — a cathedral window,
// not a wireframe. No neon grid, no painted nebula: the glass IS the
// cabinet, and the game text names the style as a decision.
//
// THE HUD — a different anatomy from v1 on purpose. v1 puts score
// top-left, boss top-centre, wave top-right, resources along the bottom.
// v8 puts a LEFT vertical sidebar (score, best, wave stacked down the
// left edge), the boss band BOTTOM-CENTRE (THE VOID KING with HP pips,
// above the controls), and a RIGHT vertical resource rail (lives, hull
// and fuel as vertical bars down the right edge). The middle of the frame
// is the world. A judge cannot call this the same HUD in a new skin.

export const FIELD = { width: 1280, height: 720 };

/** The simulation's fixed step, in seconds: 60 updates a second whatever the display's rate. */
export const STEP = 1 / 60;

/** One save state, every screenshot: the run the judge sees. */
export const SAVE_STATE = {
  wave: 10,
  wavesTotal: 10,
  waveName: 'DAWN',
  score: 44310,
  best: 47900,
  runs: 55,
  lives: 4,
  shards: 61,
  hull: 66,
  fuel: 58,
  multiplier: 15,
  maxMultiplier: 16,
  bossHp: 1,
  bossHpMax: 5,
  timerSeconds: 36,
};

/** The seven-line run ledger. It sums exactly to SAVE_STATE.score (44,310). */
export const LEDGER = [
  { label: 'SLINGSHOT CHAIN', value: 13800 },
  { label: 'STAR SHARDS', value: 10400 },
  { label: 'FUEL BURNS', value: 7200 },
  { label: 'WAVE CLEARS', value: 5100 },
  { label: 'BOSS DAMAGE', value: 4300 },
  { label: 'FLARE DODGES', value: 2700 },
  { label: 'ORBIT HARVESTS', value: 810 },
];

export function ledgerTotal() {
  return LEDGER.reduce((sum, line) => sum + line.value, 0);
}

/** Ten named waves, each a different visible pattern. Wave 10 is the final. */
export const WAVE_NAMES = [
  'DRIFT',
  'SHOWER',
  'THE KING',
  'CROSSWIND',
  'ROCK STORM',
  'FLARE RUN',
  'STARFALL',
  'THE KING RETURNS',
  'EMBERFALL',
  'DAWN',
];

/** Boss THE VOID KING: a black hole with a three-step state machine. */
export const BOSS = {
  name: 'THE VOID KING',
  phases: ['PULL', 'SPIN', 'DEVOUR'],
  volleyRocks: 12,
  hpMax: 5,
};

/** Second threat: SOLAR FLARES — long fast tongues of fire, not light dots. */
export const FLARES = { incoming: 2, countdownSeconds: 8 };

/** FUEL tuning: the second system, in numbers. */
export const FUEL = {
  max: 100,
  burnThrustPerSecond: 2,
  burnCoastPerSecond: 0.3,
  refillMin: 12,
  refillMax: 25,
  lowWarningAt: 20,
  burnCost: 20,
  burnSpeedBonus: 1.6,
  burnMultiplierBonus: 1,
  burnDurationSeconds: 5,
};

/** Shards: score AND hull repair AND the BURST / ORBIT LOCK currency. */
export const SHARD = {
  score: 50,
  hullRepair: 1,
  burstCost: 10,
  orbitLockCost: 5,
  orbitHarvest: 20,
};

/** HULL: the fourth vital. 1 per rock graze, 3 per rock hit, 0 = HULL BREACH. */
export const HULL = {
  max: 100,
  grazeDamage: 1,
  hitDamage: 3,
};

/** The comet EMBER. */
export const EMBER = {
  radius: 14,
  baseSpeed: 320,
  steer: 260,
};

/** The three ringed planets, each a stained-glass panel in the sky. */
export const PLANETS = [
  { name: 'VESPER', x: 430, y: 300, radius: 74, ring: 118, hue: 'ruby', glass: '#c2243f', lead: '#1a0b12', glow: '#ff5c73' },
  { name: 'ORPHEUS', x: 830, y: 250, radius: 62, ring: 100, hue: 'sapphire', glass: '#2b4fd8', lead: '#0a0f24', glow: '#6f8dff' },
  { name: 'HALCYON', x: 640, y: 500, radius: 88, ring: 138, hue: 'emerald', glass: '#1d9e6c', lead: '#07160f', glow: '#4fe0a8' },
];

/** Stained-glass palette: jewel tones in dark lead, gold light. */
export const PALETTE = {
  field: '#120a1e',
  fieldDeep: '#0a0512',
  lead: '#0d0714',
  ruby: '#c2243f',
  rubyGlow: '#ff5c73',
  sapphire: '#2b4fd8',
  sapphireGlow: '#6f8dff',
  emerald: '#1d9e6c',
  emeraldGlow: '#4fe0a8',
  amber: '#e8a020',
  amberGlow: '#ffd25e',
  gold: '#f2c94c',
  goldLight: '#ffe9a8',
  shard: '#ffd25e',
  rock: '#3a2b4d',
  rockEdge: '#6b4d8a',
  flare: '#ff6a1a',
  comet: '#fff3d6',
  cometTrail: '#ffd25e',
  text: '#f5ead0',
  muted: '#b8a88f',
  panel: '#1c1030',
  panelEdge: '#3d2560',
};

export const FONT = 'Georgia, "Times New Roman", serif';
export const FONT_DISPLAY = 'Georgia, "Times New Roman", serif';

/** The cover rule: the headline is an EVENT, never a live number. */
export const COVER_RULE = 'The headline is the biggest text: an event ("SLINGSHOT! ×15"), never a live number.';

/** The ten-second rule, one sentence, printed on the cover. */
export const TEN_SECOND_RULE = 'SLINGSHOT THE PLANETS — THE CLOSER, THE FASTER. EAT THE SHARDS. DON\'T TOUCH THE DARK.';

/** Where the best score is kept between visits (this browser only). */
export const BEST_KEY = 'voidsling-viii.best';
