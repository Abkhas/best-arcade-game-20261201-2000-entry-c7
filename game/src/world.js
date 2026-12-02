// VOIDSLING VIII — the world: state, physics, FUEL, the boss machine, the
// wave ladder, and the ledger. One job: the rules of the game, no drawing.
//
// THE LOOP: steer EMBER with thrust. Every close slingshot pass around a
// planet's gravity ring raises the multiplier (up to x16) and REFILLS fuel
// (+12 to +25, closer = more). Touch a planet and you die. Shards are
// score (+50) and hull repair (+1) and the currency for [B] BURST (10,
// clears rocks) and [O] ORBIT LOCK (5, harvest 20 next wave).
//
// FUEL (the second system): thrust burns 2 fuel a second, coasting burns
// 0.3. At FUEL 0 EMBER DRIFTS — no steering until a slingshot refills it.
// [F] FUEL BURN spends 20 fuel for 1.6x speed and +1 multiplier for 5
// seconds, with a flame trail. The fuel ring around the comet, the "+18
// FUEL" numbers at every slingshot, and the "FUEL LOW" warning make the
// trade-off visible in play, not just in a bar.

import { BOSS, EMBER, FIELD, FLARES, FUEL, HULL, LEDGER, PLANETS, SAVE_STATE, SHARD, STEP, WAVE_NAMES } from './config.js';
import { makeRng, range } from './random.js';

/** The three ways a run ends, each with its own game-over line. */
export const DEATHS = {
  planet: 'PLANET HIT',
  hull: 'HULL BREACH',
  devoured: 'DEVOURED',
  drift: 'DRIFTED INTO THE DARK',
};

/** A fresh run, starting from the one save state every screenshot shows. */
export function createState(seed = 20261202) {
  const rng = makeRng(seed);
  return {
    seed,
    time: 0,
    wave: SAVE_STATE.wave,
    wavesTotal: SAVE_STATE.wavesTotal,
    waveName: SAVE_STATE.waveName,
    score: SAVE_STATE.score,
    best: SAVE_STATE.best,
    runs: SAVE_STATE.runs,
    lives: SAVE_STATE.lives,
    shards: SAVE_STATE.shards,
    hull: SAVE_STATE.hull,
    fuel: SAVE_STATE.fuel,
    multiplier: SAVE_STATE.multiplier,
    maxMultiplier: SAVE_STATE.maxMultiplier,
    bossHp: SAVE_STATE.bossHp,
    bossPhase: 'PULL',
    bossPhaseTimer: 4,
    timerSeconds: SAVE_STATE.timerSeconds,
    gameOver: false,
    death: null,
    // EMBER, mid-slingshot off VESPER, on the cover.
    ember: {
      x: 560,
      y: 380,
      vx: 210,
      vy: -160,
      angle: -0.65,
      trail: [],
      burnTimer: 0,
      drifting: false,
    },
    planets: PLANETS.map((p) => ({ ...p })),
    // Shards scattered as stained-glass diamonds across the field.
    shardsOnField: Array.from({ length: 26 }, (_, i) => ({
      x: range(rng, 180, FIELD.width - 60),
      y: range(rng, 90, FIELD.height - 90),
      size: range(rng, 7, 11),
      phase: range(rng, 0, Math.PI * 2),
      id: i,
    })),
    rocks: Array.from({ length: 9 }, (_, i) => ({
      x: range(rng, 200, FIELD.width - 80),
      y: range(rng, 90, FIELD.height - 80),
      r: range(rng, 12, 20),
      vx: range(rng, -40, 40),
      vy: range(rng, 20, 70),
      spin: range(rng, -1.2, 1.2),
      angle: range(rng, 0, Math.PI * 2),
      id: i,
    })),
    flares: [
      { x: 140, y: 580, length: 150, angle: -0.7, countdown: FLARES.countdownSeconds },
      { x: 1180, y: 480, length: 130, angle: -2.4, countdown: FLARES.countdownSeconds + 3 },
    ],
    // The last slingshot's fuel gain, drawn in the world where it happened.
    lastFuelGain: { x: 505, y: 330, amount: 18, age: 0 },
    fuelBurns: 3,
    wellNote: null,
    ledger: LEDGER.map((line) => ({ ...line })),
  };
}

/** The ledger total — must equal SAVE_STATE.score. */
export function ledgerTotal(state) {
  return state.ledger.reduce((sum, line) => sum + line.value, 0);
}

/** Distance from a point to a planet's centre. */
export function distanceToPlanet(x, y, planet) {
  const dx = x - planet.x;
  const dy = y - planet.y;
  return Math.hypot(dx, dy);
}

/**
 * A slingshot pass: EMBER inside a planet's gravity ring but outside the
 * planet itself. Returns the pass quality 0..1 (1 = skimming the surface)
 * or null when there is no pass. A pass raises the multiplier and refills
 * fuel — the closer, the more of both.
 */
export function slingshotPass(state) {
  const e = state.ember;
  for (const planet of state.planets) {
    const d = distanceToPlanet(e.x, e.y, planet);
    if (d < planet.ring && d > planet.radius + EMBER.radius) {
      const quality = 1 - (d - planet.radius - EMBER.radius) / (planet.ring - planet.radius - EMBER.radius);
      return { planet, quality };
    }
  }
  return null;
}

/** Apply one slingshot pass: multiplier up, fuel refilled, gain noted in-world. */
export function applySlingshot(state, pass) {
  const gain = Math.round(FUEL.refillMin + pass.quality * (FUEL.refillMax - FUEL.refillMin));
  state.fuel = Math.min(FUEL.max, state.fuel + gain);
  state.multiplier = Math.min(state.maxMultiplier, state.multiplier + (pass.quality > 0.7 ? 2 : 1));
  state.lastFuelGain = { x: state.ember.x, y: state.ember.y - 30, amount: gain, age: 0 };
  return gain;
}

/** [F] FUEL BURN: spend 20 fuel for speed and +1 multiplier for 5 seconds. */
export function fuelBurn(state) {
  if (state.fuel < FUEL.burnCost || state.ember.burnTimer > 0 || state.gameOver) return false;
  state.fuel -= FUEL.burnCost;
  state.ember.burnTimer = FUEL.burnDurationSeconds;
  state.multiplier = Math.min(state.maxMultiplier, state.multiplier + FUEL.burnMultiplierBonus);
  state.fuelBurns += 1;
  return true;
}

/** [B] BURST: spend 10 shards, clear every rock within 210px. */
export function burst(state) {
  if (state.shards < SHARD.burstCost || state.gameOver) return 0;
  state.shards -= SHARD.burstCost;
  const cleared = state.rocks.filter((r) => Math.hypot(r.x - state.ember.x, r.y - state.ember.y) < 210).length;
  state.rocks = state.rocks.filter((r) => Math.hypot(r.x - state.ember.x, r.y - state.ember.y) >= 210);
  return cleared;
}

/** [O] ORBIT LOCK: spend 5 shards, lock an orbit that harvests 20 next wave. */
export function orbitLock(state) {
  if (state.shards < SHARD.orbitLockCost || state.gameOver) return false;
  state.shards -= SHARD.orbitLockCost;
  state.shards += SHARD.orbitHarvest;
  return true;
}

/** Eat a shard: +50 score (times multiplier) and +1 hull. */
export function eatShard(state, shard) {
  state.shards += 1;
  state.score += SHARD.score * state.multiplier;
  state.hull = Math.min(HULL.max, state.hull + SHARD.hullRepair);
  state.shardsOnField = state.shardsOnField.filter((s) => s.id !== shard.id);
}

/** The boss state machine: PULL (gravity well drags you) -> SPIN (debris ring) -> DEVOUR (12-rock volley). */
export function stepBoss(state, dt) {
  state.bossPhaseTimer -= dt;
  if (state.bossPhaseTimer > 0) return;
  const next = { PULL: 'SPIN', SPIN: 'DEVOUR', DEVOUR: 'PULL' }[state.bossPhase];
  state.bossPhase = next;
  state.bossPhaseTimer = next === 'DEVOUR' ? 3 : 5;
  if (next === 'DEVOUR') {
    for (let i = 0; i < BOSS.volleyRocks; i++) {
      state.rocks.push({
        x: 640 + Math.cos((i / BOSS.volleyRocks) * Math.PI * 2) * 60,
        y: 110 + Math.sin((i / BOSS.volleyRocks) * Math.PI * 2) * 30,
        r: 12,
        vx: 0,
        vy: 90,
        spin: 0.8,
        angle: 0,
        id: 100 + i,
      });
    }
  }
}

/** One fixed simulation step. Steering burns fuel; at 0, EMBER drifts. */
export function step(state, input, dt = STEP) {
  if (state.gameOver) return;
  state.time += dt;
  state.timerSeconds = Math.max(0, state.timerSeconds - dt);
  const e = state.ember;
  const thrusting = input.up || input.left || input.right;
  const burnRate = thrusting ? FUEL.burnThrustPerSecond : FUEL.burnCoastPerSecond;
  state.fuel = Math.max(0, state.fuel - burnRate * dt);
  e.drifting = state.fuel <= 0;
  if (e.burnTimer > 0) e.burnTimer -= dt;

  if (!e.drifting) {
    const speed = EMBER.baseSpeed * (e.burnTimer > 0 ? FUEL.burnSpeedBonus : 1);
    if (input.left) e.vx -= EMBER.steer * dt;
    if (input.right) e.vx += EMBER.steer * dt;
    if (input.up) {
      e.vx += Math.cos(e.angle) * speed * dt;
      e.vy += Math.sin(e.angle) * speed * dt;
    }
  }
  // Gravity from each planet bends the flight — the slingshot itself.
  for (const planet of state.planets) {
    const d = distanceToPlanet(e.x, e.y, planet);
    if (d > planet.radius && d < planet.ring * 2.2) {
      const pull = 26000 / (d * d);
      e.vx += ((planet.x - e.x) / d) * pull * dt * 60;
      e.vy += ((planet.y - e.y) / d) * pull * dt * 60;
    }
  }
  e.x += e.vx * dt;
  e.y += e.vy * dt;
  e.angle = Math.atan2(e.vy, e.vx);
  e.trail.push({ x: e.x, y: e.y, age: 0 });
  if (e.trail.length > 26) e.trail.shift();
  for (const t of e.trail) t.age += dt;
  if (state.lastFuelGain) {
    state.lastFuelGain.age += dt;
    if (state.lastFuelGain.age > 2.5) state.lastFuelGain = null;
  }

  // Planet touch = death. Rock hit = hull damage.
  for (const planet of state.planets) {
    if (distanceToPlanet(e.x, e.y, planet) <= planet.radius + EMBER.radius) {
      endRun(state, DEATHS.planet);
      return;
    }
  }
  for (const rock of state.rocks) {
    rock.x += rock.vx * dt;
    rock.y += rock.vy * dt;
    rock.angle += rock.spin * dt;
    if (rock.y > FIELD.height + 30) {
      rock.y = -30;
      rock.x = range(Math.random, 200, FIELD.width - 80);
    }
    if (Math.hypot(rock.x - e.x, rock.y - e.y) < rock.r + EMBER.radius) {
      state.hull -= HULL.hitDamage;
      state.multiplier = 1;
      if (state.hull <= 0) {
        state.hull = 0;
        endRun(state, DEATHS.hull);
        return;
      }
    }
  }
  // Shard pickup.
  for (const shard of [...state.shardsOnField]) {
    if (Math.hypot(shard.x - e.x, shard.y - e.y) < 26) eatShard(state, shard);
  }
  // A slingshot pass refills fuel and raises the multiplier.
  const pass = slingshotPass(state);
  if (pass) applySlingshot(state, pass);

  stepBoss(state, dt);
  if (state.timerSeconds <= 0) {
    state.wave = Math.min(state.wavesTotal, state.wave + 1);
    state.waveName = WAVE_NAMES[state.wave - 1];
    state.timerSeconds = 47;
  }
}

/** End the run with a named cause. */
export function endRun(state, death) {
  state.gameOver = true;
  state.death = death;
  state.best = Math.max(state.best, state.score);
}

/** Wave names, for the HUD sidebar and the pick screen. */
export function waveLabel(state) {
  return `WAVE ${state.wave} OF ${state.wavesTotal} · ${state.waveName}`;
}
