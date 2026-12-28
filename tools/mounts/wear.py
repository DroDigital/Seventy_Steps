"""
What was forged for the mounts, as it is painted (docs/MOUNTS.md "The surface"): oak, iron, leather, hickory and rubber in the Studio's own paint
(swatches.py), laid along each piece's grain, and on it what years and the road have done: arrises rubbed pale, iron bare along its edges and rusted in its
corners, brass gone brown but where a hand keeps it bright, dust where nothing reaches, mud as high as the wheels throw it. Each painter gives
colours, gloss and a height in texels (relief.py).
"""
import numpy as np

import horse_tack as ht
from horse_shape import ramp
from relief import noise

LUMA = np.array([.2126, .7152, .0722])
OAK, DARK, ASH, IRON, BRASS, HIDE, TAN, BLACK, STUFFED, CLOTH, ROPE, GLASS, HICKORY, RUBBER = range(100, 114)  # (BLACK: a harness's straps; STUFFED: its collar and pad)
STEEL, RUST, DUST, MUD = np.array([.62, .61, .59]), np.array([.262, .140, .078]), np.array([.232, .190, .140]), np.array([.176, .134, .094])
PALE = np.array([.62, .485, .35])  # oak rubbed to the wood
GILT, TARNISH, VERDIGRIS = np.array([.93, .72, .36]), np.array([.255, .180, .092]), np.array([.150, .195, .150])
RUBBED = np.array([.345, .235, .155])  # black leather worn through its dye
DYED = {HIDE: (.86, .72, .64), TAN: (2.05, 1.32, .92), BLACK: (.52, .45, .42), STUFFED: (.50, .43, .39)}  # what each leather makes of the Studio's; a harness is black, to stand out from the coat across a street
BARS, TREAD = 24, .052  # a tyre's bars, all round it; and how far from its crown they go (metres along its section)
CANVAS, HEMP = np.array([.545, .485, .370]), np.array([.560, .450, .300])


def hashed(n, k):
    v = np.sin(np.asarray(n, float) * 45.164 + k * 94.673) * 24634.6345
    return v - np.floor(v)


def mixed(a, b, share):
    share = np.clip(share, 0, 1)[:, None]
    return a * (1 - share) + b * share


def painted(sw, matter, u, edge, piece, pos, nrm, open_, texel):
    """`matter`: OAK... for each texel; the rest as forge.Page.dress gives them."""
    n = len(matter)
    a, half, what, long = edge.T
    loose = half < 1e-6  # (a piece that does not say how wide it is)
    a, half = np.where(loose, 0, a), np.where(loose, .05, half)
    v = np.clip(a / half * .5 + .5, 0, 1)
    v = np.where(loose, noise(pos, .2, 3), v)
    rim = np.where(what == ht.ROUND, 1.0, half - np.abs(a))  # metres to its nearest long edge
    end = np.where((what == ht.BOARD) & (long > 0), np.minimum(u, long - u), 1.0)
    fine, broad = noise(pos, .025, 1), noise(pos, .16, 2)
    shut = 1 - open_
    rgb, gloss, height = np.zeros((n, 3)), np.zeros(n), np.zeros(n)
    for m in np.unique(matter):
        of = matter == m
        U, V, W, R, B, F, S, P = u[of], v[of], 2 * half[of], rim[of], broad[of], fine[of], shut[of], piece[of]
        flat, facing = what[of] == ht.FLAT, nrm[of][:, 1]
        chip = ramp(.30, .62, F)
        if m in (OAK, DARK, ASH, HICKORY):
            col = sw.lay({OAK: 'oak', DARK: 'dark', ASH: 'ash', HICKORY: 'hickory'}[m], U, V, W, P)
            light = np.log(col @ LUMA + .02)
            light -= light.mean()
            col = col * np.exp(.28 * light)[:, None] * [1.10, 1.04, .95]  # (the grain a little deeper: it is seen from farther off than the Studio's)
            sawn = what[of] == ht.SAWN
            col *= (1 + .26 * (hashed(P, 1) - .5))[:, None] * (1 + np.array([.10, 0, -.12]) * (hashed(P, 2) - .5)[:, None])
            col *= np.where(sawn, .62, 1)[:, None]
            worn = ramp(.0105, .0025, np.minimum(R, end[of])) * (.25 + .75 * chip) * ~sawn
            col = mixed(col, PALE * (.72 + .5 * F)[:, None], .62 * worn)
            h = 1.25 * np.clip(light, -.7, .7) - .5 * worn * chip
            g = .30 + .10 * np.clip(light, -.5, .5) - .12 * worn - .10 * B
        elif m == IRON:
            col = np.where(flat[:, None], sw.lay('strap', U, V, W, P, whole=True), sw.lay('iron', U, V, W, P))
            light = np.log(col @ LUMA + .02)
            light -= light.mean()
            col = col * np.exp(.3 * light)[:, None] * [.96, .99, 1.03]
            rust = ramp(.50, .74, .55 * B + .30 * F + .30 * S + .10 * (hashed(P, 1) - .5))
            bare = ramp(.0045, .0010, R) * chip * (1 - .8 * rust) * flat
            col = mixed(mixed(col, RUST * (.62 + .75 * F)[:, None], .78 * rust), STEEL, .62 * bare)
            h = .7 * np.clip(light, -.6, .6) + .9 * rust * (F - .5)
            g = .56 - .36 * rust + .16 * bare + .10 * np.clip(light, -.5, .5)
        elif m == BRASS:
            dull = ramp(.34, .76, .55 * B + .35 * F + .55 * S)
            col = mixed(GILT * (.80 + .36 * F)[:, None], TARNISH * (.75 + .5 * F)[:, None], .92 * dull)
            col = mixed(col, VERDIGRIS, .55 * ramp(.55, .85, S) * chip)
            h = .25 * (F - .5)
            g = .93 - .34 * dull
        elif m in DYED:
            col = np.where((flat & (W > .015))[:, None], sw.lay('rein', U, V, W, P, whole=True), sw.lay('hide', U, V, W, P))
            light = np.log(col @ LUMA + .02)
            light -= light.mean()
            crease = 1 - np.abs(2 * noise(pos[of], .045, 6, 2) - 1)
            col = col * DYED[m] * (.80 + .26 * F + .10 * crease ** 6 + .24 * B)[:, None]
            edges = ramp(.0042, .0008, R) * flat
            rub = np.clip(edges * (.35 + .65 * chip) + .75 * ramp(.60, .80, F * .6 + B * .5) * open_[of], 0, 1)
            col = mixed(col, RUBBED * (1.45 if m == TAN else 1), .58 * rub)
            thread = flat & (W > .032) & (np.abs(R - .0055) < .0016) & ((U / .013) % 1 < .62)
            col[thread] = [.40, .335, .245]
            h = .8 * np.clip(light, -.5, .5) + .55 * (F - .5) - .22 * crease ** 8 - .5 * edges + .5 * thread
            g = np.where(m == STUFFED, .40, .47) + .10 * (.5 - B) - .20 * rub
        elif m == RUBBER:  # a tyre: its bars slant to the middle as its tracks do in the snow (src/render/snowPrints.ts), worn down along the crown
            col = sw.lay('rubber', U, V, W, P)
            light = np.log(col @ LUMA + .02)
            light -= light.mean()
            out = np.abs(a[of])  # metres from the crown
            bar = (U / np.maximum(long[of], 1e-6) * BARS + out * 9) % 1
            cut = ramp(.0, .05, bar) * ramp(.47, .42, bar) * ramp(TREAD, TREAD - .006, out)
            col = col * np.exp(.35 * light)[:, None] * (1 + .22 * ramp(.020, .004, out) * (1 - cut))[:, None]
            col = mixed(col, DUST * (.55 + .4 * F)[:, None], .55 * cut)
            h = .9 * np.clip(light, -.5, .5) - 2.6 * cut
            g = .30 - .14 * cut - .10 * B
        elif m == CLOTH:
            col = sw.lay('cloth', U, V, W, P)
            light = np.log(col @ LUMA + .02)
            light -= light.mean()
            weave = np.sin(U * 900) * np.sin(V * W * 900)
            col = CANVAS * np.exp(1.1 * np.clip(light, -.8, .8) + .30 * (B - .5) + .22 * (F - .5) + .05 * weave)[:, None]
            h = 1.0 * np.clip(light, -.6, .6) + .22 * weave
            g = np.full(len(U), .05)
        elif m == ROPE:
            lay = np.sin((U / .034 + V * 2) * 2 * np.pi)
            col = HEMP * (.80 + .24 * lay + .45 * (F - .5))[:, None]
            h = 1.3 * lay
            g = np.full(len(U), .04)
        else:
            col = np.tile([.30, .29, .26], (len(U), 1)) * (.9 + .2 * F)[:, None]
            h, g = np.zeros(len(U)), np.full(len(U), .95)
        if m not in (BRASS, GLASS):  # dust lies where nothing rubs it, thickest on what faces up
            lie = .55 * ramp(.30, .85, S) * (.5 + .7 * B) + .22 * ramp(.6, .95, facing) * ramp(.42, .7, B)
            col, g = mixed(col, DUST * (.75 + .5 * F)[:, None], lie), g * (1 - .8 * lie)
        rgb[of], gloss[of], height[of] = col * (1 - .62 * S[:, None] ** 1.15), g, h
    return np.clip(rgb, 0, 1), np.clip(gloss, 0, 1), height


def muddied(rgb, gloss, height, pos, nrm, most, foot=.05):
    """The road's mud, from the ground up to `most` metres, in spatters thinner the higher."""
    thrown, clot = noise(pos, .055, 8), noise(pos, .20, 9)
    much = ramp(most, foot, pos[:, 1])
    mud = ramp(1.02 - .78 * much, 1.26 - .78 * much, .55 * thrown + .55 * clot + .10 * nrm[:, 1]) * .86
    wet = ramp(.62, .75, clot)
    out = mixed(rgb, MUD * (.70 + .60 * thrown)[:, None] * (1 - .25 * wet)[:, None], mud)
    return out, gloss * (1 - mud) + mud * (.10 + .26 * wet), height * (1 - .7 * mud) + 2.2 * mud * thrown
