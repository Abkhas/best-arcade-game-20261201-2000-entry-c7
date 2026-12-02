#!/usr/bin/env python3
"""VOIDSLING VIII — STAINED GLASS: render the 4 screenshots with Pillow.

Fixed seed (20261202) so the cover freeze is byte-identical across two
independent renders. Each shot is 1280x720 JPEG, <= 256 KiB. The style is
STAINED GLASS: jewel tones (ruby, sapphire, emerald, amber) set in dark
lead over a deep violet-black field, gold light pooling at the top. The
HUD is a different anatomy from v1: a LEFT sidebar (score, best, wave),
the boss band BOTTOM-CENTRE, and a RIGHT resource rail (lives, hull,
fuel as vertical bars). Writes screenshots/ + render-manifest.json.

Layout rules (learned from the eye-check): the event headline sits
TOP-CENTRE, clear of the planets; the boss band keeps the name/HP on the
left and the controls right-aligned, never overlapping; the resource rail
uses explicit positions with room between sections; the left flare stays
clear of the sidebar.

Usage: python3 tools/render_shots.py [--out DIR] [--seed N]
"""
import argparse
import hashlib
import json
import math
import os
import random
import sys

from PIL import Image, ImageDraw, ImageFont

W, H = 1280, 720
SEED = 20261202

FIELD = (18, 10, 30)
LEAD = (13, 7, 20)
RUBY = (194, 36, 63)
RUBY_GLOW = (255, 92, 115)
SAPPHIRE = (43, 79, 216)
SAPPHIRE_GLOW = (111, 141, 255)
EMERALD = (29, 158, 108)
EMERALD_GLOW = (79, 224, 168)
AMBER = (232, 160, 32)
AMBER_GLOW = (255, 210, 94)
GOLD = (242, 201, 76)
GOLD_LIGHT = (255, 233, 168)
SHARD = (255, 210, 94)
ROCK = (58, 43, 77)
ROCK_EDGE = (107, 77, 138)
FLARE = (255, 106, 26)
COMET = (255, 243, 214)
TEXT = (245, 234, 208)
MUTED = (184, 168, 143)
PANEL = (28, 16, 48)
PANEL_EDGE = (61, 37, 96)

SAVE = {
    "wave": 10, "wavesTotal": 10, "waveName": "DAWN", "score": 44310,
    "best": 47900, "runs": 55, "lives": 4, "shards": 61, "hull": 66,
    "fuel": 58, "multiplier": 15, "bossHp": 1, "bossHpMax": 5, "timer": 36,
}
LEDGER = [
    ("SLINGSHOT CHAIN", 13800), ("STAR SHARDS", 10400), ("FUEL BURNS", 7200),
    ("WAVE CLEARS", 5100), ("BOSS DAMAGE", 4300), ("FLARE DODGES", 2700),
    ("ORBIT HARVESTS", 810),
]
PLANETS = [
    {"name": "VESPER", "x": 430, "y": 300, "r": 74, "ring": 118,
     "glass": RUBY, "glow": RUBY_GLOW},
    {"name": "ORPHEUS", "x": 830, "y": 250, "r": 62, "ring": 100,
     "glass": SAPPHIRE, "glow": SAPPHIRE_GLOW},
    {"name": "HALCYON", "x": 640, "y": 500, "r": 88, "ring": 138,
     "glass": EMERALD, "glow": EMERALD_GLOW},
]
PICKS = [
    ("WIDER SLINGSHOT", "FREE", "Gravity rings +20% wider — closer passes, more fuel."),
    ("+1 FUEL TANK", "10 SHARDS", "Fuel max 100 → 130. Burn longer, drift never."),
    ("BURNER COILS", "15 SHARDS", "FUEL BURN also refills 10 fuel on every slingshot."),
]
# Flares: kept clear of the sidebar (left) and the resource rail (right).
FLARES = [(140, 580, 150, -0.7), (1180, 480, 130, -2.4)]


def find_font(bold=False, size=20):
    """Best serif available; fall back to DejaVu sans, then Pillow default."""
    candidates = []
    if bold:
        candidates += [
            "/usr/share/fonts/truetype/dejavu/DejaVuSerif-Bold.ttf",
            "/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf",
        ]
    else:
        candidates += [
            "/usr/share/fonts/truetype/dejavu/DejaVuSerif.ttf",
            "/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf",
        ]
    for path in candidates:
        if os.path.exists(path):
            try:
                return ImageFont.truetype(path, size)
            except OSError:
                continue
    return ImageFont.load_default(size)


def font(bold, size):
    return find_font(bold=bold, size=size)


def fmt(n):
    return f"{n:,}"


def fmt_timer(s):
    return f"{s // 60}:{s % 60:02d}"


def diamond(draw, cx, cy, s, fill, outline, width=2):
    draw.polygon([(cx, cy - s), (cx + s * 0.7, cy), (cx, cy + s), (cx - s * 0.7, cy)],
                 fill=fill, outline=outline, width=width)


def glass_disc(draw, cx, cy, r, fill, glow, lead_w=5):
    """A glass panel: glow halo, fill, dark lead edge, bright rim."""
    for i in range(3, 0, -1):
        draw.ellipse([cx - r - i * 3, cy - r - i * 3, cx + r + i * 3, cy + r + i * 3],
                     outline=glow, width=1)
    draw.ellipse([cx - r, cy - r, cx + r, cy + r], fill=fill, outline=LEAD, width=lead_w)
    draw.ellipse([cx - r, cy - r, cx + r, cy + r], outline=glow, width=2)


def dashed_circle(draw, cx, cy, r, color, dash=10, gap=8, width=2):
    circ = 2 * math.pi * r
    step = dash + gap
    n = int(circ / step)
    for i in range(n):
        a0 = (i * step) / r
        a1 = (i * step + dash) / r
        draw.arc([cx - r, cy - r, cx + r, cy + r], math.degrees(a0), math.degrees(a1),
                 fill=color, width=width)


def draw_planet(draw, p, now=0.0):
    dashed_circle(draw, p["x"], p["y"], p["ring"], GOLD)
    glass_disc(draw, p["x"], p["y"], p["r"], p["glass"], p["glow"])
    for i in range(5):
        a = (i / 5) * math.pi * 2 + now * 0.05
        draw.line([p["x"], p["y"],
                   p["x"] + math.cos(a) * p["r"], p["y"] + math.sin(a) * p["r"]],
                  fill=LEAD, width=3)
    draw.text((p["x"], p["y"] + p["r"] + 26), p["name"], font=font(True, 20),
              fill=GOLD_LIGHT, anchor="ma")


def draw_flare(draw, x, y, length, angle):
    for t in (0.0, 0.33, 0.66, 1.0):
        px = x + math.cos(angle) * length * t
        py = y + math.sin(angle) * length * t
        w = 10 * (1 - t) + 1
        draw.ellipse([px - w, py - w, px + w, py + w], fill=FLARE)
    draw.line([(x, y), (x + math.cos(angle) * length, y + math.sin(angle) * length)],
              fill=FLARE, width=4)


def draw_rock(draw, x, y, r, angle):
    pts = []
    for i in range(5):
        a = (i / 5) * math.pi * 2 - math.pi / 2 + angle
        pts.append((x + math.cos(a) * r, y + math.sin(a) * r))
    draw.polygon(pts, fill=ROCK, outline=LEAD, width=3)
    draw.polygon(pts, outline=ROCK_EDGE, width=1)
    draw.line([(x - r * 0.5, y - r * 0.5), (x + r * 0.5, y + r * 0.5)], fill=LEAD, width=2)
    draw.line([(x + r * 0.5, y - r * 0.5), (x - r * 0.5, y + r * 0.5)], fill=LEAD, width=2)


def draw_ember(draw, ex, ey, fuel_frac, multiplier, burn=False):
    # Trail: fading gold glass beads behind the comet.
    for i, (tx, ty) in enumerate([(520, 410), (500, 425), (482, 438), (466, 449), (452, 458)]):
        r = 10 * (1 - i / 6) + 2
        draw.ellipse([tx - r, ty - r, tx + r, ty + r], fill=(255, 210, 94))
    if burn:
        draw.ellipse([ex - 52, ey - 4, ex - 28, ey + 20], fill=FLARE)
        draw.ellipse([ex - 48, ey - 1, ex - 32, ey + 17], fill=(255, 200, 90))
    # Fuel ring around the comet: the FUEL system, visible on the ship.
    draw.arc([ex - 24, ey - 24, ex + 24, ey + 24], 0, 360, fill=(42, 26, 61), width=5)
    draw.arc([ex - 24, ey - 24, ex + 24, ey + 24], -90, -90 + fuel_frac * 360,
             fill=AMBER_GLOW if fuel_frac > 0.2 else FLARE, width=5)
    glass_disc(draw, ex, ey, 14, COMET, SHARD, lead_w=3)
    # Multiplier at the tail, BELOW the comet (clear of VESPER's label and HALCYON's ring).
    draw.text((ex, ey + 42), f"×{multiplier}", font=font(True, 22),
              fill=GOLD, anchor="ma")


def draw_sidebar(draw):
    x = 24
    draw.text((x, 44), "SCORE", font=font(True, 15), fill=GOLD, anchor="la")
    draw.text((x, 62), fmt(SAVE["score"]), font=font(True, 34), fill=TEXT, anchor="la")
    draw.text((x, 108), f"BEST {fmt(SAVE['best'])}", font=font(True, 15), fill=MUTED, anchor="la")
    draw.text((x, 154), f"WAVE {SAVE['wave']} OF {SAVE['wavesTotal']}", font=font(True, 15),
              fill=GOLD, anchor="la")
    draw.text((x, 172), SAVE["waveName"], font=font(True, 26), fill=TEXT, anchor="la")
    draw.text((x, 212), f"{fmt_timer(SAVE['timer'])} — WAVE ENDS", font=font(True, 15),
              fill=MUTED, anchor="la")
    draw.text((x, 240), f"RUNS {SAVE['runs']}", font=font(True, 15), fill=GOLD, anchor="la")


def draw_rail(draw):
    """RIGHT resource rail, explicit positions with room between sections."""
    x = W - 56
    # LIVES: label 44, diamonds 70..142.
    draw.text((x, 44), "LIVES", font=font(True, 14), fill=GOLD, anchor="ma")
    for i in range(SAVE["lives"]):
        diamond(draw, x, 78 + i * 24, 9, AMBER, LEAD, width=2)
    # HULL: label 180, bar 190..300, percent 318.
    draw.text((x, 180), "HULL", font=font(True, 14), fill=GOLD, anchor="ma")
    draw.rectangle([x - 10, 190, x + 10, 300], fill=(42, 26, 61), outline=LEAD, width=3)
    hfrac = SAVE["hull"] / 100
    draw.rectangle([x - 10, 190 + 110 * (1 - hfrac), x + 10, 300],
                   fill=EMERALD_GLOW if SAVE["hull"] > 30 else FLARE)
    draw.text((x, 318), f"{SAVE['hull']}%", font=font(True, 15), fill=TEXT, anchor="ma")
    # FUEL: label 352, bar 362..472, percent 490.
    draw.text((x, 352), "FUEL", font=font(True, 14), fill=GOLD, anchor="ma")
    draw.rectangle([x - 10, 362, x + 10, 472], fill=(42, 26, 61), outline=LEAD, width=3)
    ffrac = SAVE["fuel"] / 100
    draw.rectangle([x - 10, 362 + 110 * (1 - ffrac), x + 10, 472],
                   fill=AMBER_GLOW if SAVE["fuel"] > 20 else FLARE)
    draw.text((x, 490), f"{SAVE['fuel']}%", font=font(True, 15), fill=TEXT, anchor="ma")
    # SHARDS: label 524, value 550.
    draw.text((x, 524), "SHARDS", font=font(True, 14), fill=GOLD, anchor="ma")
    draw.text((x, 550), f"{SAVE['shards']}", font=font(True, 20), fill=TEXT, anchor="ma")


def draw_boss_band(draw):
    """BOTTOM-CENTRE boss band, TWO rows: disc + name/HP on row 1, the
    controls centred on row 2 — never overlapping, whatever the widths."""
    cx = W // 2
    y = H - 66
    draw.rectangle([cx - 330, y - 36, cx + 330, y + 40], fill=PANEL, outline=PANEL_EDGE, width=2)
    glass_disc(draw, cx - 290, y - 10, 18, (0, 0, 0), (255, 79, 216), lead_w=3)
    for i in range(5):
        c = AMBER_GLOW if i < SAVE["bossHp"] else (58, 43, 77)
        draw.ellipse([cx - 310 + i * 10 - 4, y - 14, cx - 310 + i * 10 + 4, y - 6], fill=c)
    draw.text((cx - 150, y - 20), "THE VOID KING", font=font(True, 19), fill=TEXT, anchor="ma")
    draw.text((cx - 150, y + 2), f"HP {SAVE['bossHp']}/5 · NEXT: PULL", font=font(True, 14),
              fill=MUTED, anchor="ma")
    draw.text((cx, y + 26), "[B] BURST 10 · [O] LOCK 5 · [F] BURN 20 · [R] RESTART",
              font=font(True, 14), fill=GOLD, anchor="ma")


def base_scene(rng, burn=False):
    """The shared live-play field: glass planets, shards, rocks, flares, ember, HUD."""
    img = Image.new("RGB", (W, H), FIELD)
    draw = ImageDraw.Draw(img, "RGBA")
    # Faint lead tracery grid.
    for x in range(0, W + 1, 80):
        draw.line([(x, 0), (x, H)], fill=(30, 18, 51), width=1)
    for y in range(0, H + 1, 80):
        draw.line([(0, y), (W, y)], fill=(30, 18, 51), width=1)
    # Gold light pooling at the top: a few soft, wide, faint ellipses (not a target).
    for i in range(6, 0, -1):
        a = int(10 * (1 - i / 6))
        draw.ellipse([640 - i * 52, 60 - i * 8, 640 + i * 52, 60 + i * 8],
                     fill=(242, 201, 76, a))
    for p in PLANETS:
        draw_planet(draw, p)
    for (fx, fy, flen, fang) in FLARES:
        draw_flare(draw, fx, fy, flen, fang)
    for _ in range(26):
        sx = rng.uniform(180, W - 60)
        sy = rng.uniform(90, H - 90)
        diamond(draw, sx, sy, rng.uniform(7, 11), SHARD, LEAD, width=2)
    for _ in range(9):
        rx = rng.uniform(200, W - 80)
        ry = rng.uniform(90, H - 80)
        draw_rock(draw, rx, ry, rng.uniform(12, 20), rng.uniform(0, 6.28))
    draw_ember(draw, 560, 380, SAVE["fuel"] / 100, SAVE["multiplier"], burn=burn)
    # The last slingshot's fuel gain, printed in the world where it happened.
    draw.text((505, 330), "+18 FUEL", font=font(True, 22), fill=AMBER_GLOW, anchor="ma")
    draw.text((640, 30), "FLARES · 2 INCOMING · 8s", font=font(True, 16), fill=FLARE, anchor="ma")
    draw_sidebar(draw)
    draw_rail(draw)
    draw_boss_band(draw)
    return img, draw


def shot_cover(rng):
    img, draw = base_scene(rng)
    # Headline TOP-CENTRE, clear of the planets and the ember.
    draw.text((640, 130), f"SLINGSHOT! ×{SAVE['multiplier']}", font=font(True, 48),
              fill=GOLD_LIGHT, anchor="ma", stroke_width=2, stroke_fill=(120, 80, 10))
    return img


def shot_pick(rng):
    img, draw = base_scene(rng)
    draw.rectangle([0, 0, W, H], fill=(10, 5, 18, 210))
    draw.text((640, 100), f"WAVE {SAVE['wave']} CLEARED — PICK 1 OF 3", font=font(True, 40),
              fill=GOLD, anchor="ma")
    state_line = (f"WAVE {SAVE['wave']} OF {SAVE['wavesTotal']} {SAVE['waveName']} · SCORE "
                  f"{fmt(SAVE['score'])} · BEST {fmt(SAVE['best'])} · RUNS {SAVE['runs']} · "
                  f"LIVES {SAVE['lives']} · SHARDS {SAVE['shards']} · HULL {SAVE['hull']}% · "
                  f"FUEL {SAVE['fuel']}% · ×{SAVE['multiplier']}")
    draw.text((640, 140), state_line, font=font(True, 16), fill=TEXT, anchor="ma")
    for i, (title, cost, effect) in enumerate(PICKS):
        x = 250 + i * 260
        y = 220
        draw.rectangle([x, y, x + 220, y + 240], fill=PANEL, outline=PANEL_EDGE, width=3)
        draw.text((x + 110, y + 30), title, font=font(True, 20), fill=GOLD, anchor="ma")
        draw.text((x + 110, y + 64), cost, font=font(True, 16), fill=SHARD, anchor="ma")
        words = effect.split(" ")
        lines, cur = [], ""
        for word in words:
            test = f"{cur} {word}".strip()
            if draw.textlength(test, font=font(False, 16)) > 190 and cur:
                lines.append(cur)
                cur = word
            else:
                cur = test
        lines.append(cur)
        for j, line in enumerate(lines):
            draw.text((x + 110, y + 102 + j * 22), line, font=font(False, 16), fill=TEXT,
                      anchor="ma")
        draw.text((x + 110, y + 210), "TAKE IT", font=font(True, 17), fill=EMERALD_GLOW,
                  anchor="ma")
    return img


def shot_gameover(rng):
    img, draw = base_scene(rng)
    draw.rectangle([0, 0, W, H], fill=(10, 5, 18, 216))
    draw.text((640, 84), "GAME OVER — PLANET HIT", font=font(True, 44), fill=RUBY_GLOW,
              anchor="ma")
    draw.text((640, 160), f"FINAL SCORE {fmt(SAVE['score'])}", font=font(True, 58),
              fill=TEXT, anchor="ma")
    y = 218
    for label, value in LEDGER:
        draw.text((640, y), f"{label} {fmt(value)}", font=font(False, 19), fill=TEXT,
                  anchor="ma")
        y += 30
    draw.text((640, y + 8),
              f"BOSS ALIVE: THE VOID KING · HP {SAVE['bossHp']}/5 · MAX CHAIN ×{SAVE['multiplier']}",
              font=font(True, 17), fill=SHARD, anchor="ma")
    draw.text((640, y + 40), f"BEST {fmt(SAVE['best'])} · RUNS {SAVE['runs']}",
              font=font(True, 16), fill=MUTED, anchor="ma")
    draw.text((640, y + 76), "PRESS R — INSTANT RESTART", font=font(True, 20),
              fill=EMERALD_GLOW, anchor="ma")
    return img


def shot_fuel(rng):
    img, draw = base_scene(rng, burn=True)
    draw.text((640, 130), "FUEL BURN!", font=font(True, 48), fill=GOLD_LIGHT, anchor="ma",
              stroke_width=2, stroke_fill=(120, 80, 10))
    draw.text((640, 196), "[F] READY — 20 FUEL · +1 MULTIPLIER · 5s", font=font(True, 24),
              fill=SHARD, anchor="ma")
    return img


SHOTS = {
    "01-cover.jpg": shot_cover,
    "02-pick.jpg": shot_pick,
    "03-gameover.jpg": shot_gameover,
    "04-fuel.jpg": shot_fuel,
}


def render_all(out_dir, seed=SEED):
    os.makedirs(out_dir, exist_ok=True)
    manifest = {"seed": seed, "shots": {}}
    for name, fn in SHOTS.items():
        rng = random.Random(seed)
        img = fn(rng)
        path = os.path.join(out_dir, name)
        img.save(path, "JPEG", quality=82, optimize=True)
        size = os.path.getsize(path)
        sha = hashlib.sha256(open(path, "rb").read()).hexdigest()
        manifest["shots"][name] = {"bytes": size, "sha256": sha}
        print(f"{name}: {size} bytes, sha256 {sha[:12]}...")
        if size > 262144:
            print(f"WARNING: {name} is over the 256 KiB cap", file=sys.stderr)
    manifest_path = os.path.join(os.path.dirname(out_dir.rstrip("/")), "render-manifest.json")
    with open(manifest_path, "w") as f:
        json.dump(manifest, f, indent=2)
    print(f"manifest: {manifest_path}")
    return manifest


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("--out", default=None)
    parser.add_argument("--seed", type=int, default=SEED)
    args = parser.parse_args()
    here = os.path.dirname(os.path.abspath(__file__))
    repo = os.path.dirname(here)
    out_dir = args.out or os.path.join(repo, "screenshots")
    render_all(out_dir, seed=args.seed)


if __name__ == "__main__":
    main()
