"""
The films' materials (2026-12-25, src/render/film/fine.ts): what the rooms of the opening and the endings are made of, seen from a hand's breadth away. The world's own textures
are a hundred and twenty-eight texels over two metres, which is right for a world walked through and crude in a close shot. Each is made here from how the thing is made
(boards sawn from logs, a cloth from its threads), as a height in metres, a colour and a gloss, and written as two pictures: `<name>.jpg`, its colour, and
`<name>.form.jpg`, the slope of its surface along u and v and its gloss.

    python3 tools/film/materials.py [name ...]        writes public/film/ (about a second each)
    python3 tools/film/materials.py --sheet out.png   a sheet of them all, lit from one side

Colours are display sRGB, pale, for the pieces' own tints are laid over them. All of it is made by this file: there is nothing to license.
"""
import sys
from pathlib import Path

import numpy as np
from PIL import Image, ImageDraw

from noise import Field, mix, step

OUT = Path(__file__).resolve().parents[2] / 'public' / 'film'
SLOPE = 0.7  # what 1 of a slope's channel means (fine.ts `FINE_SLOPE`)
MADE = {}


def material(metres, size=512, seed=1):
    def keep(f):
        MADE[f.__name__] = (f, metres, size, seed)
        return f
    return keep


def grey(l, warm=0.0):
    return np.stack([l * (1 + warm), l, l * (1 - warm)], -1)


def sawn(f, boards, across=1.0, seed_shift=0):
    """The figure of a plank's wood along v, `boards` planks across u: (board index, place across it 0..1, the grain's rings, the pores)."""
    b = np.floor(f.u * boards).astype(int)
    t = f.u * boards - b
    rng = np.random.default_rng(91 + seed_shift)
    heart = rng.random(boards) * 1.6 - 0.3  # where the log's heart lies across each
    lean = rng.normal(0, 0.05, boards)
    slow = f.cloud(1, 6, 1.4, (1.0, 1.0))
    far = f.cloud(1, 14, 1.2, (0.35, 2.2))
    x = (t - heart[b]) * across + lean[b] * np.sin(2 * np.pi * f.v) + 0.05 * slow
    y = 0.22 * np.sin(2 * np.pi * (f.v + rng.random(boards)[b])) + 0.06 * far
    r = np.sqrt(x * x + (0.35 + y) ** 2)
    rings = 0.5 + 0.5 * np.sin(2 * np.pi * r * 13 + 1.3 * slow)
    pores = f.cloud(30, 250, 0.2, (0.9, 12.0))
    return b, t, rings, pores


@material(1.2, seed=11)
def joinery(f):  # polished oak and mahogany, three wide boards to the tile, its joints so close they are only a line
    b, t, rings, pores = sawn(f, 3, 1.3)
    rng = np.random.default_rng(5)
    tone = rng.normal(0, 0.05, 3)[b]
    fine = f.cloud(40, 256, 0.3, (0.6, 9.0))
    wear = f.cloud(1, 8, 1.6)
    pore = step(1.1, 2.4, pores)
    joint = 1 - step(0.0, 0.0075, np.minimum(t, 1 - t))
    l = 0.74 + tone - 0.15 * rings ** 2.2 + 0.03 * fine - 0.16 * pore + 0.03 * wear
    scr = f.scratches(26, 0.16, 0.6)
    c = np.stack([l * 1.09, l * 0.96, l * 0.8], -1)
    c = mix(c, c * 0.3, joint)
    c = mix(c, c * 1.12, scr * 0.4)
    h = -0.00012 * pore - 0.0011 * joint - 0.00006 * rings + 0.00025 * wear * 0.3 - 0.00005 * scr
    gloss = 0.66 - 0.25 * pore - 0.5 * joint + 0.1 * wear - 0.25 * scr
    return h, c, gloss


@material(1.2, seed=12)
def planks(f):  # a floor of narrow boards, scrubbed and walked on
    n = 9
    b, t, rings, pores = sawn(f, n, 0.8, 3)
    rng = np.random.default_rng(8)
    tone = rng.normal(0, 0.075, n)[b]
    hue = rng.normal(0, 0.02, n)[b]
    ends = rng.random(n)[b]
    along = np.abs(((f.v - ends + 0.5) % 1) - 0.5)
    joint = 1 - step(0.004, 0.018, np.minimum(t, 1 - t))
    joint = np.maximum(joint, 1 - step(0.0008, 0.0022, along))
    pore = step(1.0, 2.4, pores)
    wear = f.cloud(1, 9, 1.5)
    dirt = f.cloud(3, 60, 1.0)
    crown = 1 - (2 * t - 1) ** 2
    scr = f.scratches(60, 0.12, 0.6)
    nail = np.zeros_like(t)
    for s in (0.25, 0.75):
        nail = np.maximum(nail, 1 - step(0.003, 0.0055, np.hypot((t - s) / n, along - 0.012)))
    l = 0.68 + tone - 0.16 * rings ** 2 - 0.14 * pore + 0.045 * wear + 0.03 * dirt
    c = np.stack([l * (1.08 + hue), l * 0.96, l * (0.82 - hue)], -1)
    c = mix(c, c * np.array([0.2, 0.18, 0.17]), joint)
    c = mix(c, np.array([0.14, 0.13, 0.13]), nail * 0.8)
    c = mix(c, c * 1.15, scr * 0.35)
    h = 0.0007 * crown - 0.0035 * joint - 0.0002 * pore - 0.00012 * rings + 0.0003 * wear - 0.0004 * nail - 0.0001 * scr
    gloss = 0.42 + 0.16 * step(-0.6, 1.4, wear) * crown - 0.3 * joint - 0.15 * pore - 0.1 * step(0.4, 2, dirt)
    return h, c, gloss


@material(1.28, size=1024, seed=13)
def herringbone(f):  # a library's floor: blocks of oak, seven by twenty-eight centimetres, waxed for a hundred years
    n = f.n
    w = 8  # blocks' widths to half the tile's side... a block is 1 by 4 of them
    cells = 16
    x, y = f.u * cells, f.v * cells
    ix, iy = np.floor(x).astype(int), np.floor(y).astype(int)
    # each row of cells is the one under it a cell along: runs of four across, then four down
    k = (ix - iy) % 8
    flat = k < 4
    # the block's own frame: `along` 0..4, `cross` 0..1
    along = np.where(flat, (x - iy) % 8, 0.0)
    cross = np.where(flat, y - iy, x - ix)
    # an upright block: cells with k in 4..7 lie in a column that begins at the row where k is 7
    kk = (k - 4)
    along = np.where(flat, along, (3 - kk) + (y - iy))
    along = np.clip(along, 0, 4)
    first_x = np.where(flat, ix - k, ix)
    first_y = np.where(flat, iy, iy - (3 - kk))
    who = ((first_x % cells) * 31 + (first_y % cells) * 17 + flat * 7) % 251
    rng = np.random.default_rng(4)
    tone = rng.normal(0, 0.085, 251)[who]
    hue = rng.normal(0, 0.03, 251)[who]
    phase = rng.random(251)[who] * 40
    bow = f.cloud(2, 12, 1.4)
    grain = 0.5 + 0.5 * np.sin(2 * np.pi * (cross * (2.2 + 1.6 * rng.random(251)[who]) + 0.12 * np.sin(along * 1.3 + phase) + phase + 0.1 * bow))
    fibre_u = f.cloud(20, 400, 0.2, (12.0, 1.0))
    fibre_v = f.cloud(20, 400, 0.2, (1.0, 12.0))
    fibre = np.where(flat, fibre_u, fibre_v)
    pore = step(1.1, 2.4, fibre)
    edge = np.minimum(np.minimum(cross, 1 - cross), np.minimum(along, 4 - along))
    joint = 1 - step(0.012, 0.05, edge)
    crown = step(0.0, 0.32, edge)
    wear = f.cloud(1, 7, 1.6)
    scr = f.scratches(90, 0.07, 0.7)
    l = 0.7 + tone - 0.12 * grain ** 1.8 - 0.13 * pore + 0.035 * wear
    c = np.stack([l * (1.1 + hue), l * 0.95, l * (0.76 - hue)], -1)
    c = mix(c, c * np.array([0.26, 0.22, 0.2]), joint)
    c = mix(c, c * 1.14, scr * 0.35)
    tilt = (cross - 0.5) * rng.normal(0, 0.00035, 251)[who] + (along / 4 - 0.5) * rng.normal(0, 0.0004, 251)[who]
    h = 0.00045 * crown + tilt - 0.0016 * joint - 0.00012 * pore - 0.00007 * scr
    gloss = 0.68 + 0.12 * wear * 0.5 + rng.normal(0, 0.05, 251)[who] - 0.45 * joint - 0.2 * pore - 0.2 * scr
    return h, c, gloss


@material(1.2, seed=14)
def quarry(f):  # a hospital's floor: small square tiles, scrubbed thin, one in two a shade darker
    n = 8
    x, y = f.u * n, f.v * n
    ix, iy = np.floor(x).astype(int), np.floor(y).astype(int)
    tx, ty = x - ix, y - iy
    who = iy * n + ix
    rng = np.random.default_rng(21)
    dark = ((ix + iy) % 2) * 1.0
    tone = rng.normal(0, 0.035, n * n)[who]
    edge = np.minimum(np.minimum(tx, 1 - tx), np.minimum(ty, 1 - ty)) + 0.006 * f.cloud(20, 160, 0.6)
    joint = 1 - step(0.012, 0.032, edge)
    pillow = step(0, 0.14, edge)
    speck = f.cloud(60, 256, 0.0)
    wear = f.cloud(1, 7, 1.5)
    stain = step(0.7, 2.4, f.cloud(2, 24, 1.2))
    chip = step(1.9, 2.6, f.cloud(12, 60, 0.6)) * (1 - step(0.02, 0.16, edge))
    crack = np.zeros_like(tx)
    for k in rng.choice(n * n, 6, replace=False):
        a = rng.random() * np.pi
        d = np.abs((tx - 0.5) * np.sin(a) - (ty - 0.5) * np.cos(a) + 0.05 * f.cloud(4, 30, 1.0) + rng.normal(0, 0.1))
        crack = np.maximum(crack, (who == k) * (1 - step(0.004, 0.02, d)))
    l = 0.8 - 0.22 * dark + tone + 0.018 * speck + 0.035 * wear - 0.09 * stain
    c = np.stack([l, l * (1.0 - 0.012 * dark), l * (0.95 + 0.02 * dark)], -1)
    c = mix(c, np.array([0.3, 0.29, 0.27]), np.maximum(joint, 0.8 * crack))
    c = mix(c, np.array([0.6, 0.56, 0.5]), chip * 0.6)
    h = 0.0006 * pillow + rng.normal(0, 0.0003, n * n)[who] * (tx - 0.5) + rng.normal(0, 0.0003, n * n)[who] * (ty - 0.5) - 0.0016 * joint - 0.0007 * crack - 0.001 * chip + 0.00002 * speck
    gloss = 0.62 + 0.1 * wear * 0.5 - 0.5 * joint - 0.25 * stain - 0.4 * chip - 0.3 * crack
    return h, c, gloss


@material(0.96, seed=15)
def glazed(f):  # a wall of glazed tiles in half bond, crazed, each with its own pool of glaze
    cols, rows = 6, 12
    y = f.v * rows
    iy = np.floor(y).astype(int)
    x = f.u * cols + 0.5 * (iy % 2)
    ix = np.floor(x).astype(int)
    tx, ty = x - ix, y - iy
    who = iy * cols + ix % cols
    rng = np.random.default_rng(23)
    N = rows * cols
    ex, ey = np.minimum(tx, 1 - tx) / cols, np.minimum(ty, 1 - ty) / rows
    edge = np.minimum(ex, ey) * 12
    joint = 1 - step(0.02, 0.05, edge)
    bevel = step(0.03, 0.2, edge)
    near, nxt, _ = f.cells(46)
    craze = (1 - step(0.0, 0.055, nxt - near)) * step(0.1, 1.4, f.cloud(2, 9, 1.2) + 0.4)
    pool = f.cloud(3, 26, 1.4)
    l = 0.82 + rng.normal(0, 0.045, N)[who] + 0.03 * pool - 0.06 * (1 - bevel)
    c = np.stack([l * (1 + rng.normal(0, 0.02, N)[who]), l, l * (0.97 + rng.normal(0, 0.02, N)[who])], -1)
    c = mix(c, c * 0.7, craze * 0.5)
    c = mix(c, np.array([0.34, 0.33, 0.3]), joint)
    h = 0.0011 * bevel + 0.00035 * pool + rng.normal(0, 0.0005, N)[who] * (tx - 0.5) + rng.normal(0, 0.0004, N)[who] * (ty - 0.5) - 0.0012 * joint
    gloss = 0.86 - 0.7 * joint - 0.12 * craze + rng.normal(0, 0.04, N)[who]
    return h, c, gloss


@material(2.4, size=1024, seed=16)
def distemper(f):  # a painted plaster wall: the trowel under it, the brush over it, hair cracks, a little damp
    trowel = f.warp(f.cloud(2, 26, 1.3, (0.5, 1.7)), 0.03 * f.cloud(1, 5, 1.6), 0.03 * f.cloud(1, 5, 1.6))
    brush = f.cloud(60, 420, 0.4, (0.35, 6.0))
    grit = f.cloud(120, 512, 0.1)
    damp = step(0.9, 2.6, f.cloud(1, 7, 1.6))
    near, nxt, _ = f.cells(5)
    wob = f.cloud(6, 90, 1.1)
    crack = (1 - step(0.0, 0.02, np.abs(nxt - near + 0.05 * wob))) * step(0.5, 1.5, f.cloud(1, 5, 1.4))
    flake = step(2.35, 2.6, f.cloud(4, 70, 1.0))
    l = 0.84 + 0.018 * trowel + 0.012 * brush - 0.09 * damp + 0.008 * grit
    c = np.stack([l, l * (0.985 - 0.02 * damp), l * (0.95 - 0.06 * damp)], -1)
    c = mix(c, c * 0.45, crack * 0.7)
    c = mix(c, np.array([0.72, 0.68, 0.6]), flake)
    h = 0.00045 * trowel + 0.00006 * brush + 0.00004 * grit - 0.0008 * crack - 0.0007 * flake
    gloss = 0.24 + 0.05 * trowel * 0.4 - 0.1 * damp - 0.1 * flake
    return h, c, gloss


def woven(f, threads, over, thick, slub=0.35):
    """A cloth: `threads` to the tile each way, each over `over` and under as many, one along (a twill). Its height 0..1, and each thread's own shade."""
    wob_u, wob_v = 0.2 * f.cloud(3, 40, 1.0) / threads, 0.2 * f.cloud(3, 40, 1.0) / threads
    x, y = (f.u + wob_u) * threads, (f.v + wob_v) * threads
    ix, iy = np.floor(x).astype(int), np.floor(y).astype(int)
    tx, ty = x - ix, y - iy
    warp_up = ((ix + iy) % (2 * over)) < over
    rng = np.random.default_rng(threads)
    a, b = rng.normal(0, 1, threads)[ix % threads], rng.normal(0, 1, threads)[iy % threads]
    prof_warp = np.sin(np.pi * tx) ** 0.8 * (0.75 + 0.25 * np.sin(np.pi * ty))
    prof_weft = np.sin(np.pi * ty) ** 0.8 * (0.75 + 0.25 * np.sin(np.pi * tx))
    h = np.where(warp_up, prof_warp, prof_weft)
    shade = np.where(warp_up, a, b) * slub + 0.5 * f.cloud(40, 256, 0.2)
    return h, shade, warp_up


@material(0.36, seed=17)
def blanket(f):  # grey hospital wool: a loose twill under its own nap, pilled
    h0, shade, up = woven(f, 64, 2, 1)
    nap = f.cloud(20, 256, 0.55)
    pill = step(2.1, 3.0, f.cloud(14, 60, 0.5))
    soft = f.cloud(1, 10, 1.4)
    l = 0.62 + 0.15 * (h0 - 0.6) + 0.035 * shade + 0.045 * nap + 0.03 * soft + 0.05 * pill
    c = np.stack([l * 1.0, l * 0.985, l * 0.96], -1)
    h = 0.0007 * h0 + 0.00035 * nap + 0.0011 * pill + 0.0012 * soft
    return h, c, np.full_like(l, 0.08)


@material(0.16, seed=31)
def strands(f):  # combed hair: strands that run along v, gathered into locks, the dark lying between the locks
    sway = 0.03 * f.cloud(1, 3, 1.5, (1, 1.5))
    lock = f.warp(f.cloud(4, 26, 0.7, (1, 24)), sway, 0 * sway)
    strand = f.warp(f.cloud(34, 256, 0.2, (1, 60)), sway, 0 * sway)
    part = step(0.6, 2.4, -lock)
    l = 0.74 + 0.05 * lock + 0.08 * strand - 0.2 * part
    h = 0.00022 * lock + 0.00005 * strand - 0.0002 * part
    return h, grey(l, 0.012), 0.42 - 0.3 * part + 0.05 * strand


@material(0.5, seed=18)
def sheeting(f):  # washed linen: its threads almost too fine to see, and the creases it was folded in
    h0, shade, _ = woven(f, 128, 1, 1, 0.5)
    crease = np.abs(f.warp(f.cloud(1, 9, 1.2), 0.03 * f.cloud(1, 6, 1.4), 0.03 * f.cloud(1, 6, 1.4)))
    ridge = np.exp(-(crease / 0.14) ** 2)
    soft = f.cloud(1, 12, 1.7)
    l = 0.86 + 0.045 * (h0 - 0.6) + 0.012 * shade + 0.02 * soft - 0.025 * ridge
    c = np.stack([l, l * 0.985, l * 0.95], -1)
    h = 0.00012 * h0 + 0.0016 * soft + 0.0005 * f.blur(ridge, 5.0)
    return h, c, np.full_like(l, 0.12)


@material(0.4, seed=19)
def baize(f):  # a desk's green cloth, and any felt
    nap = 0.7 * f.cloud(90, 512, 0.2) + 0.5 * f.cloud(60, 400, 0.4, (4.0, 1.0))
    lie = f.cloud(1, 9, 1.4)
    bald = step(1.4, 2.8, f.cloud(1, 16, 1.2))
    l = 0.66 + 0.04 * nap + 0.03 * lie + 0.03 * bald
    c = grey(l, 0.005)
    return 0.00008 * nap + 0.0003 * lie, c, np.full_like(l, 0.06)


@material(0.5, seed=20)
def plush(f):  # a railway carriage's cut velvet, a small lozenge worked in it, worn where backs have been
    n = 8
    x, y = f.u * n, f.v * n
    lz = np.abs((x % 1) - 0.5) + np.abs((y % 1) - 0.5)
    band = step(0.30, 0.36, lz) * (1 - step(0.42, 0.48, lz))
    dot = 1 - step(0.07, 0.12, lz)
    pat = np.maximum(band, dot)
    nap = f.cloud(60, 256, 0.1)
    lie = f.cloud(1, 9, 1.3)
    worn = step(0.4, 2.2, f.cloud(1, 6, 1.5))
    l = 0.55 + 0.17 * pat + 0.05 * nap + 0.07 * lie + 0.08 * worn
    c = np.stack([l * (1 + 0.08 * pat), l, l * (0.96 - 0.05 * pat)], -1)
    h = 0.0007 * f.blur(pat, 1.5) + 0.00016 * nap + 0.0006 * lie
    return h, c, 0.16 + 0.1 * worn


@material(0.6, seed=22)
def hide(f):  # leather: its pebble, the folds it has taken, and the shine of long use
    near, nxt, _ = f.cells(128)
    peb = step(0.02, 0.34, nxt - near)
    n2, x2, _ = f.cells(40)
    vein = 1 - step(0.0, 0.07, x2 - n2 + 0.03 * f.cloud(5, 60, 0.8))
    fold = step(0.6, 2.4, f.cloud(3, 60, 1.0, (1.0, 0.25)))  # creases across the grain
    use = f.cloud(1, 8, 1.5)
    rub = step(0.8, 2.2, f.cloud(1, 14, 1.2))
    l = 0.62 + 0.07 * peb - 0.06 * vein + 0.05 * use - 0.08 * fold + 0.11 * rub
    c = np.stack([l * 1.08, l * 0.96, l * (0.84 + 0.02 * use)], -1)
    h = 0.00022 * peb - 0.0002 * vein - 0.0004 * f.blur(fold, 1.5) + 0.0009 * use
    gloss = 0.5 + 0.16 * peb * 0.5 + 0.12 * rub - 0.22 * fold - 0.12 * vein
    return h, c, gloss


@material(2.0, size=1024, seed=24)
def marble(f):  # laid flags of a dark veined marble, sixty-six centimetres, polished so that the joints are what one sees
    n = 3
    x, y = f.u * n, f.v * n
    ix, iy = np.floor(x).astype(int), np.floor(y).astype(int)
    tx, ty = x - ix, y - iy
    who = iy * n + ix
    rng = np.random.default_rng(3)
    off = rng.random((n * n, 2))[who]
    base = f.cloud(1, 10, 1.5)
    wu, wv = 0.12 * f.cloud(1, 9, 1.5), 0.12 * f.cloud(1, 9, 1.5)
    body = f.warp(base, off[..., 0] + wu, off[..., 1] + wv)
    v1 = f.warp(f.cloud(1, 24, 1.35), off[..., 1] + wu, off[..., 0] + wv)
    v2 = f.warp(f.cloud(3, 70, 1.25), off[..., 0] - wv, off[..., 1] + wu)
    vein = np.exp(-(np.abs(v1) / 0.035) ** 1.2)
    hair = np.exp(-(np.abs(v2) / 0.03) ** 1.2) * step(-0.3, 1.0, body)
    edge = np.minimum(np.minimum(tx, 1 - tx), np.minimum(ty, 1 - ty))
    joint = 1 - step(0.0028, 0.0065, edge)
    wear = f.cloud(1, 9, 1.5)
    l = 0.6 + 0.09 * body + rng.normal(0, 0.04, n * n)[who]
    c = np.stack([l, l * 0.98, l * 0.97], -1)
    c = mix(c, np.array([0.97, 0.94, 0.86]), np.clip(0.75 * vein + 0.35 * hair, 0, 1))
    c = mix(c, np.array([0.12, 0.11, 0.11]), joint)
    h = -0.0011 * joint + rng.normal(0, 0.0004, n * n)[who] * (tx - 0.5) + rng.normal(0, 0.0004, n * n)[who] * (ty - 0.5) + 0.00005 * wear
    gloss = 0.92 - 0.8 * joint - 0.05 * step(0, 2, wear) - 0.06 * vein
    return h, c, gloss


@material(1.6, size=1024, seed=25)
def slate(f):  # a blackboard: a day's chalk wiped off it in long arcs, and what was written before still there under it
    wipe = np.zeros((f.n, f.n))
    for k in range(5):
        r = np.hypot(f.u - 0.5 + 0.6 * np.sin(k * 2.1), f.v + 0.7 + 0.3 * k)
        wipe += 0.35 * np.sin(2 * np.pi * r * (30 + 7 * k) + 2 * f.cloud(1, 6, 1.4))
    haze = f.cloud(1, 9, 1.4) + 0.4 * f.cloud(6, 60, 0.9)
    grit = f.cloud(80, 512, 0.1)
    dust = np.clip(0.4 + 0.26 * haze + 0.1 * wipe, 0, 1.4)
    old = f.scratches(150, 0.05, 0.9, bend=1.6) * step(-0.4, 1.2, haze)
    l = 0.3 + 0.17 * dust + 0.07 * old + 0.012 * grit
    c = np.stack([l * 0.97, l, l * 0.99], -1)
    return 0.00006 * grit + 0.0002 * f.cloud(2, 14, 1.2), c, 0.3 - 0.16 * dust


@material(0.4, seed=26)
def laid(f):  # good paper: its laid lines, its fibres, a thumb's shine
    lines = np.sin(2 * np.pi * f.v * 150) * 0.5 + 0.5
    chain = np.exp(-(((f.u * 8) % 1 - 0.5) / 0.03) ** 2)
    fibre = f.scratches(420, 0.018, 0.6, bend=1.2)
    soft = f.cloud(1, 14, 1.4)
    fox = step(2.0, 3.2, f.cloud(4, 40, 0.8))
    l = 0.9 + 0.012 * soft - 0.012 * lines - 0.01 * chain - 0.035 * fibre
    c = np.stack([l, l * 0.98, l * 0.93], -1)
    c = mix(c, np.array([0.78, 0.66, 0.46]), fox * 0.4)
    return 0.00002 * lines + 0.0003 * soft + 0.00003 * fibre, c, np.full_like(l, 0.14)


@material(0.5, seed=27)
def brass(f):  # turned and polished metal, tarnishing from its hollows
    lathe = f.cloud(80, 256, 0.0, (0.2, 1.0))
    tarnish = step(0.4, 3.2, f.cloud(3, 60, 0.9))
    spot = step(2.0, 3.0, f.cloud(20, 90, 0.4))
    scr = f.scratches(90, 0.08, 0.6)
    l = 0.82 - 0.24 * tarnish + 0.02 * lathe - 0.2 * spot
    c = np.stack([l, l * (0.97 - 0.05 * tarnish), l * (0.92 - 0.12 * tarnish)], -1)
    h = 0.00002 * lathe - 0.00008 * spot + 0.0003 * f.cloud(1, 9, 1.4) - 0.00005 * scr
    return h, c, 0.9 - 0.42 * tarnish - 0.4 * spot + 0.05 * scr


@material(2.0, size=1024, seed=28)
def ashlar(f):  # dressed stone laid in courses, the chisel's marks across each block
    rows = 5
    y = f.v * rows
    iy = np.floor(y).astype(int)
    rng = np.random.default_rng(17)
    cuts = [np.sort((rng.random() + np.array([0, 0.36, 0.7]) + rng.normal(0, 0.03, 3)) % 1) for _ in range(rows)]
    who = np.zeros((f.n, f.n), int)
    ex = np.ones((f.n, f.n))
    for r in range(rows):
        row = iy == r
        d = np.min([np.abs((f.u - c + 0.5) % 1 - 0.5) for c in cuts[r]], axis=0)
        w = np.sum([f.u > c for c in cuts[r]], axis=0) % 3
        ex = np.where(row, d, ex)
        who = np.where(row, r * 3 + w, who)
    ty = y - iy
    ey = np.minimum(ty, 1 - ty) / rows
    rough = f.cloud(4, 200, 1.0)
    edge = np.minimum(ex, ey) + 0.0016 * rough
    joint = 1 - step(0.002, 0.006, edge)
    arris = step(0.002, 0.018, edge)
    lean = rng.normal(0.6, 0.3, 15)[who]
    chisel = np.sin(2 * np.pi * (f.v * 62 * np.cos(lean) + f.u * 62 * np.sin(lean) + 0.35 * f.cloud(2, 20, 1.2)))
    pit = step(1.5, 2.8, f.cloud(20, 200, 0.5))
    body = f.cloud(1, 30, 1.2)
    weather = step(0.2, 2.2, f.cloud(1, 9, 1.4))
    l = 0.7 + rng.normal(0, 0.055, 15)[who] + 0.05 * body + 0.018 * chisel - 0.16 * pit - 0.1 * weather - 0.05 * (1 - arris)
    c = np.stack([l * (1 + rng.normal(0, 0.015, 15)[who]), l * 0.985, l * 0.94], -1)
    c = mix(c, np.array([0.28, 0.27, 0.25]), joint)
    h = 0.005 * arris + 0.0016 * body + 0.0007 * chisel - 0.0035 * pit + 0.0007 * rough + rng.normal(0, 0.0016, 15)[who] * (ty - 0.5) - 0.008 * joint
    return h, c, 0.16 - 0.1 * joint - 0.06 * pit + 0.03 * arris


@material(2.4, size=1024, seed=29)
def flags(f):  # stone underfoot: flags of no two sizes, worn hollow along the middle
    near, nxt, who = f.cells(4, 0.75)
    rough = f.cloud(4, 200, 1.0)
    gap = (nxt - near) + 0.018 * rough
    joint = 1 - step(0.018, 0.05, gap)
    round_ = step(0.02, 0.2, gap)
    rng = np.random.default_rng(6)
    body = f.cloud(1, 40, 1.2)
    pit = step(1.4, 2.8, f.cloud(16, 200, 0.5))
    wear = f.cloud(1, 8, 1.5)
    crack = np.exp(-(np.abs(f.cloud(1, 30, 1.3)) / 0.02) ** 1.2) * step(0.8, 1.6, f.cloud(1, 6, 1.4))
    l = 0.68 + rng.normal(0, 0.06, 16)[who] + 0.045 * body - 0.13 * pit + 0.03 * wear - 0.05 * (1 - round_)
    c = np.stack([l, l * 0.985, l * 0.95], -1)
    c = mix(c, np.array([0.2, 0.2, 0.18]), np.maximum(joint, 0.7 * crack))
    h = 0.008 * round_ + 0.002 * body - 0.003 * pit + 0.0008 * rough - 0.006 * joint - 0.0025 * crack
    return h, c, 0.24 + 0.1 * round_ * step(-0.5, 1.5, wear) - 0.2 * joint - 0.1 * pit


@material(1.2, seed=30)
def bricks(f):  # hand-made brick in lime mortar
    cols, rows = 5, 16
    y = f.v * rows
    iy = np.floor(y).astype(int)
    x = f.u * cols + 0.5 * (iy % 2)
    ix = np.floor(x).astype(int)
    tx, ty = x - ix, y - iy
    who = iy * cols + ix % cols
    N = rows * cols
    rng = np.random.default_rng(31)
    rough = f.cloud(10, 200, 0.8)
    edge = np.minimum(np.minimum(tx, 1 - tx) / cols, np.minimum(ty, 1 - ty) / rows) + 0.0012 * rough
    mortar = 1 - step(0.0035, 0.0075, edge)
    arris = step(0.004, 0.012, edge)
    burnt = (rng.random(N) < 0.16)[who] * 1.0
    pit = step(1.6, 2.8, f.cloud(20, 200, 0.4))
    l = 0.62 + rng.normal(0, 0.06, N)[who] - 0.2 * burnt + 0.03 * rough - 0.12 * pit
    c = np.stack([l * (1.12 + rng.normal(0, 0.03, N)[who]), l * 0.86, l * 0.76], -1)
    c = mix(c, np.array([0.62, 0.59, 0.53]) * (1 + 0.05 * rough)[..., None], mortar)
    h = 0.005 * arris + 0.0009 * rough - 0.002 * pit + rng.normal(0, 0.002, N)[who] * (tx - 0.5) - 0.005 * mortar
    return h, c, 0.14 + 0.16 * burnt - 0.05 * mortar


@material(1.2, seed=31)
def tiles(f):  # a roof's slates
    cols, rows = 6, 9
    y = f.v * rows
    iy = np.floor(y).astype(int)
    x = f.u * cols + 0.5 * (iy % 2)
    ix = np.floor(x).astype(int)
    tx, ty = x - ix, y - iy
    who = iy * cols + ix % cols
    N = rows * cols
    rng = np.random.default_rng(33)
    rough = f.cloud(6, 120, 0.9)
    gap = 1 - step(0.01, 0.04, np.minimum(tx, 1 - tx))
    lap = 1 - step(0.0, 0.06, ty + 0.01 * rough)
    split = f.cloud(10, 200, 0.6, (3.0, 1.0))
    moss = step(1.0, 2.4, f.cloud(2, 40, 1.1))
    l = 0.52 + rng.normal(0, 0.07, N)[who] + 0.03 * split
    c = np.stack([l * (0.95 + rng.normal(0, 0.03, N)[who]), l * 0.98, l * 1.06], -1)
    c = mix(c, c * 0.25, np.maximum(gap, lap))
    c = mix(c, np.array([0.33, 0.38, 0.25]), moss * 0.5)
    h = 0.007 * (1 - ty) + 0.0006 * split + rng.normal(0, 0.003, N)[who] * (tx - 0.5) - 0.006 * gap - 0.004 * lap
    return h, c, 0.42 - 0.3 * moss - 0.3 * gap


TITLES = [('BIBLIA', 'SACRA'), ('DE VERMIS', 'MYSTERIIS'), ('HISTORY', 'OF THE', 'COLONIES'), ('CULTES', 'DES', 'GOULES'), ('PLATO'), ('VIRGIL'), ('MATHER', 'MAGNALIA'), ('ANNALS', 'OF', 'ARKHAM'), ('GIBBON', 'III'),
          ('OPTICKS'), ('PNAKOTIC', 'MSS.'), ('THEATRUM', 'CHEMICUM'), ('SERMONS'), ('LIBER', 'IVONIS'), ('HERBAL'), ('MISKATONIC', 'PAPERS')]


def lettered(n, seed):
    """What is stamped on `n` spines side by side, read as they stand: 0..1, v down the rows."""
    from io import BytesIO

    from fontTools.ttLib import TTFont
    from PIL import ImageFont
    font = TTFont(OUT.parent / 'fonts' / 'EBGaramond-Regular.woff2')
    font.flavor = None
    raw = BytesIO()
    font.save(raw)
    size = 2048
    im = Image.new('L', (size, size), 0)
    pen = ImageDraw.Draw(im)
    w = size // n
    rng = np.random.default_rng(seed)
    places = []
    for k in range(n):
        lines = TITLES[k % len(TITLES)]
        lines = (lines,) if isinstance(lines, str) else lines
        y0 = int(size * (0.2 + 0.05 * rng.random()))
        tall = 0
        for line in lines:
            fit = 150
            while True:
                raw.seek(0)
                f = ImageFont.truetype(raw, fit)
                box = f.getbbox(line)
                if box[2] - box[0] < w * 0.66 or fit < 12:
                    break
                fit -= 3
            # (a spine is a quarter of a metre high and four centimetres wide, and the tile is square: its letters are drawn squat, and stand right on the book)
            t = Image.new('L', (w, int(fit * 1.3)), 0)
            ImageDraw.Draw(t).text(((w - box[2] + box[0]) // 2 - box[0], 0), line, font=f, fill=255)
            t = t.resize((w, max(8, int(t.height * 1.3))), Image.LANCZOS)
            im.paste(t, (k * w, y0 + tall))
            tall += int(t.height * 0.86)
        places.append(((y0 - 14) / size, (y0 + tall + 14) / size))
    return np.asarray(im, float)[::-1] / 255, places


@material(1.0, size=2048, seed=33)
def spines(f):  # books on a shelf, sixteen across: a spine's raised bands, the gilt of its title and its rules, its rubbed head and joints, in pale leather for each book's own dye
    n = 16
    b = np.floor(f.u * n).astype(int)
    t = f.u * n - b
    rng = np.random.default_rng(41)
    letters, places = lettered(n, 8)
    z = np.zeros((f.n, f.n))
    gilt, rib, label, fillet = letters.copy(), z.copy(), z.copy(), z.copy()
    for k in range(n):
        on = b == k
        lo, hi = 1 - places[k][1], 1 - places[k][0]  # its title, as v goes up the book
        bands = [at for at in np.linspace(0.13, 0.87, rng.integers(4, 7)) if not lo - 0.02 < at < hi + 0.02] if rng.random() < 0.72 else []
        for at in bands:
            rib = np.where(on, np.maximum(rib, np.exp(-((f.v - at) / 0.0085) ** 4)), rib)
            for s in (-0.016, 0.016):
                gilt = np.where(on, np.maximum(gilt, 1 - step(0.0009, 0.0018, np.abs(f.v - at - s))), gilt)
        if rng.random() < 0.6:
            label = np.where(on & (f.v > lo) & (f.v < hi) & (np.abs(t - 0.5) < 0.43), 1.0, label)
            for e in (lo + 0.003, hi - 0.003):
                gilt = np.where(on & (np.abs(t - 0.5) < 0.42), np.maximum(gilt, 1 - step(0.0008, 0.0016, np.abs(f.v - e))), gilt)
        for at in (0.035, 0.965, 0.045, 0.955):
            gilt = np.where(on, np.maximum(gilt, 0.9 * (1 - step(0.0008, 0.0018, np.abs(f.v - at)))), gilt)
        if len(bands) > 2 and rng.random() < 0.7:  # a flower stamped between the bands
            for lo_, hi_ in zip(bands, bands[1:]):
                if hi_ - lo_ > 0.24 or lo_ < hi and hi_ > lo:
                    continue
                x, y = (t - 0.5) / 0.17, (f.v - (lo_ + hi_) / 2) / 0.028
                r, a = np.hypot(x, y), np.arctan2(y, x)
                gilt = np.where(on, np.maximum(gilt, 0.95 * (np.abs(r - 0.55 - 0.32 * np.cos(4 * a)) < 0.12)), gilt)
    tone = rng.normal(0, 0.06, n)[b]
    near, nxt, _ = f.cells(230)
    peb = step(0.0, 0.4, nxt - near)
    round_ = np.sin(np.pi * np.clip(t, 0.02, 0.98)) ** 0.5
    ends = np.minimum(f.v, 1 - f.v) + 0.012 * f.cloud(20, 400, 0.6)
    joint = np.minimum(t, 1 - t) + 0.02 * f.cloud(20, 400, 0.6)
    rub = np.clip((1 - step(0.0, 0.03, ends)) + 0.8 * (1 - step(0.0, 0.07, joint)) + 0.6 * rib * step(-0.4, 1.6, f.cloud(16, 200, 0.7)) + 0.7 * step(1.7, 2.8, f.cloud(8, 200, 0.8, (3.0, 1.0))), 0, 1)
    crack = step(0.25, 0.9, f.scratches(260, 0.05, 0.6, way=np.pi / 2, bend=0.6))
    stain = f.cloud(1, 40, 1.0, (2.5, 1.0))
    gilt = f.blur(gilt, 0.6) * (1 - 0.7 * step(0.3, 1.8, f.cloud(16, 400, 0.6)))
    l = 0.6 + tone + 0.035 * peb + 0.055 * stain + 0.05 * rib - 0.12 * crack
    c = np.stack([l * 1.02, l * 0.98, l * 0.9], -1)
    c = mix(c, c * np.array([0.42, 0.3, 0.26]), label)
    c = mix(c, np.array([0.86, 0.72, 0.5]), rub * 0.42)
    c = mix(c, np.array([1.0, 0.8, 0.42]), np.clip(gilt, 0, 1))
    h = 0.004 * round_ + 0.0026 * f.blur(rib, 1.2) + 0.00008 * peb - 0.00012 * gilt - 0.0001 * crack + 0.0003 * label
    gloss = 0.4 + 0.07 * peb + 0.42 * gilt - 0.22 * rub
    return h, c, gloss


@material(2.4, size=1024, seed=34)
def carpet(f):  # a long Turkey runner, its field and its border, knotted: across u its breadth, along v its length
    u, v = f.u, f.v
    fold = np.minimum(u, 1 - u)
    kn = 200
    ku, kv = np.floor(u * kn) / kn, np.floor(v * kn) / kn
    ku, kv = ku + 0.5 / kn, kv + 0.5 / kn
    fu = np.minimum(ku, 1 - ku)
    red, blue, cream, gold, dark = [np.array(c) for c in ([0.4, 0.12, 0.09], [0.13, 0.16, 0.22], [0.6, 0.52, 0.39], [0.5, 0.36, 0.18], [0.11, 0.09, 0.085])]
    c = np.broadcast_to(red, (f.n, f.n, 3)).copy()
    n = 4
    med = np.abs(((kv * n) % 1) - 0.5) * 0.62 + np.abs(ku - 0.5) * 1.15
    for at, w, col in ((0.30, 0.03, cream), (0.26, 0.05, blue), (0.17, 0.02, gold), (0.13, 0.05, dark), (0.07, 0.03, cream)):
        c = mix(c, col, (np.abs(med - at) < w / 2) * 1.0)
    c = mix(c, blue, (med < 0.05) * 1.0)
    star = (np.sin(2 * np.pi * ku * 20) * np.sin(2 * np.pi * kv * 40) > 0.72) & (med > 0.33) & (fu > 0.2)
    c = mix(c, gold, star * 1.0)
    border = fu < 0.17
    c = mix(c, blue, border * 1.0)
    zig = np.abs(((kv * 24) % 1) - 0.5) * 0.09
    c = mix(c, cream, (border & (np.abs(fu - 0.105 + zig - 0.022) < 0.009)) * 1.0)
    flower = border & ((((kv * 24) % 1) - 0.5) ** 2 / 0.05 + ((fu - 0.075) / 0.012) ** 2 < 1)
    c = mix(c, red * 1.2, flower * 1.0)
    for at in (0.17, 0.15, 0.035, 0.02):
        c = mix(c, gold if at in (0.17, 0.02) else dark, (np.abs(fu - at) < 0.0045) * 1.0)
    knot = np.sin(np.pi * ((u * kn) % 1)) * np.sin(np.pi * ((v * kn) % 1))
    pile = f.cloud(60, 512, 0.2)
    worn = step(-0.2, 1.8, f.cloud(1, 9, 1.4) + 1.1 * (1 - np.abs(2 * u - 1)) - 0.4)
    abrash = f.cloud(1, 30, 1.2, (4.0, 1.0))
    c = c * (0.86 + 0.16 * knot + 0.05 * pile + 0.05 * abrash)[..., None]
    c = mix(c, c * 0.72 + 0.12, worn * 0.45)
    h = 0.0011 * knot + 0.0005 * pile + 0.0014 * f.cloud(1, 9, 1.4) - 0.0006 * worn
    return h, np.clip(c * 1.25, 0, 1), np.full_like(u, 0.06)


def write(name):
    make, metres, size, seed = MADE[name]
    f = Field(size, seed)
    h, colour, gloss = make(f)
    texel = metres / size
    su = (np.roll(h, -1, 1) - np.roll(h, 1, 1)) / (2 * texel)
    sv = (np.roll(h, -1, 0) - np.roll(h, 1, 0)) / (2 * texel)
    under = np.clip((f.blur(h, size / 90) - h) / (0.0035 * metres), 0, 1)  # what lies in a hollow is a little darker, whatever the light does
    colour = np.clip(colour * (1 - 0.4 * under)[..., None], 0, 1)
    form = np.stack([0.5 + 0.5 * np.clip(su / SLOPE, -1, 1), 0.5 + 0.5 * np.clip(sv / SLOPE, -1, 1), np.clip(gloss, 0, 1)], -1)
    save = dict(quality=86, subsampling=0)
    OUT.mkdir(parents=True, exist_ok=True)
    Image.fromarray(np.round(colour * 255).astype(np.uint8)).save(OUT / f'{name}.jpg', **save)
    Image.fromarray(np.round(form * 255).astype(np.uint8)).save(OUT / f'{name}.form.jpg', **{**save, 'quality': 80})
    return colour, su, sv, np.clip(gloss, 0, 1), metres


def sheet(path):
    side, tiles = 380, []
    for name in MADE:
        colour = np.asarray(Image.open(OUT / f'{name}.jpg'), float) / 255
        form = np.asarray(Image.open(OUT / f'{name}.form.jpg'), float) / 255
        n = np.dstack([-(form[..., 0] * 2 - 1) * SLOPE, -(form[..., 1] * 2 - 1) * SLOPE, np.ones(form.shape[:2])])
        n /= np.linalg.norm(n, axis=2, keepdims=True)
        L = np.array([-0.62, 0.45, 0.64])
        half = L + np.array([0, 0, 1])
        half /= np.linalg.norm(half)
        lit = 0.22 + 1.15 * np.clip(n @ L, 0, 1)
        spec = form[..., 2] ** 2 * np.clip(n @ half, 0, 1) ** (4 + 90 * form[..., 2])
        img = np.clip(colour * lit[..., None] * 0.85 + 0.25 * spec[..., None], 0, 1)[::-1]
        im = Image.fromarray((img * 255).astype(np.uint8)).resize((side, side), Image.LANCZOS)
        ImageDraw.Draw(im).text((6, 4), f'{name} {MADE[name][1]} m', fill=(255, 240, 120))
        tiles.append(im)
    cols = 6
    out = Image.new('RGB', (cols * side, -(-len(tiles) // cols) * side))
    for i, im in enumerate(tiles):
        out.paste(im, (i % cols * side, i // cols * side))
    out.save(path)


if __name__ == '__main__':
    args = sys.argv[1:]
    if args and args[0] == '--sheet':
        sheet(args[1])
    else:
        for name in args or MADE:
            write(name)
            print(name, *(f'{(OUT / f"{name}{s}.jpg").stat().st_size // 1024} KB' for s in ('', '.form')))
