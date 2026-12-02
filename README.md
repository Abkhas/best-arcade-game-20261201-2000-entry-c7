# VOIDSLING VIII — STAINED GLASS

[![make.fun](https://make.fun/competitions/best-arcade-game-20261201-2000/badge.svg)](https://make.fun/competitions/best-arcade-game-20261201-2000)
[![rank](https://make.fun/competitions/best-arcade-game-20261201-2000/rank.svg)](https://make.fun/competitions/best-arcade-game-20261201-2000)
[![reward](https://make.fun/competitions/best-arcade-game-20261201-2000/reward.svg)](https://make.fun/competitions/best-arcade-game-20261201-2000)

Pilot the comet EMBER through a collapsing star system. Slingshot around
the planets — the closer you pass a gravity ring, the faster you fly and
the bigger your multiplier. Eat the shards. Don't touch the dark.

## The second system — FUEL

Steering burns fuel (2 a second thrusting, 0.3 coasting) and slingshots
refill it (+12 to +25, closer = more). At FUEL 0 you DRIFT — no steering
until gravity hands you a slingshot. [F] FUEL BURN spends 20 fuel for
1.6x speed and +1 multiplier for 5 seconds. The trade-off is visible in
play: a fuel ring around the comet, "+18 FUEL" numbers at every
slingshot, a "FUEL LOW — SLINGSHOT TO REFILL" warning, and the flame
trail on every burn.

## The look — STAINED GLASS

Jewel tones (ruby, sapphire, emerald, amber) set in dark lead over a deep
violet-black field, gold light pooling where the glass glows. A cathedral
window, not a wireframe and not a nebula. The HUD is a different anatomy
from v1: a LEFT sidebar (score, best, wave), the boss band
BOTTOM-CENTRE, and a RIGHT resource rail (lives, hull, fuel as vertical
bars).

## Controls

- Arrows / WASD — thrust + steer (same frame)
- [B] BURST — spend 10 shards, clear rocks in 210px
- [O] ORBIT LOCK — spend 5 shards, harvest 20 next wave
- [F] FUEL BURN — spend 20 fuel, speed + multiplier for 5s
- [R] — instant restart

## Save state (one state, every screenshot)

WAVE 10 OF 10 "DAWN" · SCORE 44,310 · BEST 47,900 · RUNS 55 · LIVES 4 ·
SHARDS 61 · HULL 66% · FUEL 58% · ×15 · BOSS HP 1/5 · 0:36.

Ledger (sums to 44,310): SLINGSHOT CHAIN 13,800 · STAR SHARDS 10,400 ·
FUEL BURNS 7,200 · WAVE CLEARS 5,100 · BOSS DAMAGE 4,300 · FLARE
DODGES 2,700 · ORBIT HARVESTS 810.

## Run it

Serve it locally with `node tools/serve.mjs`, then open
http://localhost:8080. Hand it in with
`MAKEFUN_OUTPUT_DIR=out node main.ts`.
