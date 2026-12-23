"""What the mounts' forged pieces are painted as: oak, iron, brass, leather, rubber and enamel, by where a texel lies along its piece."""
import numpy as np

import forge as F
from horse_shape import ramp


def noise(x, seed):
    """Smooth 1D noise, -1..1, of a different run for each `seed` (an array)."""
    def h(n, s):
        v = np.sin(n * 127.1 + s * 311.7) * 43758.5453
        return (v - np.floor(v)) * 2 - 1
    i = np.floor(x)
    f = x - i
    f = f * f * (3 - 2 * f)
    return h(i, seed) * (1 - f) + h(i + 1, seed) * f


def noise2(x, y, seed):
    i = np.floor(y)
    f = y - i
    f = f * f * (3 - 2 * f)
    return noise(x, seed + i * 17.3) * (1 - f) + noise(x, seed + (i + 1) * 17.3) * f


WOODS = {F.WOOD: (.268, .180, .112), F.DARKWOOD: (.142, .096, .068), F.PALE: (.40, .27, .15)}
FLAT = {F.IRON: (.150, .152, .160), F.BRASS: (.80, .625, .285), F.LEATHER: (.070, .060, .058), F.RUBBER: (.088, .084, .082), F.TREAD: (.080, .076, .074),
        F.ENAMEL: (.060, .062, .072), F.CANVAS: (.40, .36, .27), F.ROPE: (.42, .33, .20), F.GLASS: (.30, .29, .26)}
GLOSS = {F.WOOD: .20, F.DARKWOOD: .34, F.PALE: .12, F.IRON: .42, F.BRASS: 1.0, F.LEATHER: .46, F.RUBBER: .08, F.TREAD: .08, F.ENAMEL: .85, F.CANVAS: 0, F.ROPE: 0, F.GLASS: 1.0}


def painter(mud=.55, colours=None, wood_scale=1.0):
    """A painter for forge.Page.paint. `mud`: the height the road's dirt climbs to; `colours`: other colours by kind."""
    woods = {**WOODS, **{k: v for k, v in (colours or {}).items() if k in WOODS}}
    flat = {**FLAT, **{k: v for k, v in (colours or {}).items() if k in FLAT}}

    def paint(kind, al, piece, pos, nrm, texel):
        rng = np.random.default_rng(5)
        grit = rng.normal(0, 1, len(kind))
        out, gloss = np.zeros((len(kind), 3)), np.zeros(len(kind))
        u, v, up = al[:, 0], al[:, 1], nrm[:, 1]
        seed = piece * 7.77
        rim = np.minimum(v, 1 - v)
        for k, c in woods.items():
            on = kind == k
            if not on.any():
                continue
            x, y, s, e = u[on] * wood_scale, v[on], seed[on], rim[on]
            wander = noise(x * 2.1, s) * .10 + noise(x * 5.3, s + 3) * .03
            rings = noise2(x * 1.7, (y + wander) * 9, s) * .55 + noise2(x * 4, (y + wander) * 26, s + 9) * .45
            pores = noise2(x * 16, (y + wander) * 60, s + 21)
            tone = 1 + .20 * noise(s * 1.31, 2.0) + .24 * rings + .13 * pores + .05 * grit[on]
            col = np.array(c) * tone[:, None]
            col[:, 0] *= 1 + .05 * noise(s * 2.7, 5.0)
            crack = (np.abs(noise2(x * 1.1, (y + wander * .6) * 7, s + 40)) < .035) & (noise(x * .9, s + 50) > .1)
            col[crack] *= .55
            worn = ramp(.075, .02, e) * (.5 + .5 * noise(x * 6, s + 60))
            col += np.array([.085, .055, .032]) * np.clip(worn, 0, 1)[:, None]
            out[on], gloss[on] = col, GLOSS[k] * (1 - .5 * np.clip(rings, 0, 1))
        for k, c in flat.items():
            on = kind == k
            if not on.any():
                continue
            x, y, s, e, g, n = u[on], v[on], seed[on], rim[on], grit[on], np.clip(up[on], 0, 1)
            blot = noise2(x * 7, y * 5, s) * .6 + noise2(x * 23, y * 13, s + 4) * .4
            col = np.tile(np.array(c), (int(on.sum()), 1))
            shine = np.full(len(x), GLOSS[k])
            if k == F.IRON:
                col *= (1 + .16 * blot + .08 * g + .25 * n)[:, None]
                rust = ramp(.25, .75, noise2(x * 11, y * 8, s + 31))
                col += np.array([.075, .028, .004]) * rust[:, None]
                shine *= 1 - .7 * rust
            elif k == F.BRASS:
                col *= (.80 + .10 * blot + .05 * g + .30 * n ** 2)[:, None]
                tarnish = ramp(.2, .8, noise2(x * 9, y * 6, s + 12))
                col *= 1 - tarnish[:, None] * np.array([.22, .26, .20])
                shine *= 1 - .35 * tarnish
            elif k in (F.LEATHER, F.CANVAS, F.ROPE):
                col *= (1 + .16 * blot + .09 * g + .30 * n)[:, None]
                if k == F.ROPE:
                    col *= (.78 + .30 * ((x * 60 + y * 6) % 1))[:, None]
                if k == F.CANVAS:
                    col *= (1 + .10 * np.sin(x * 90) * np.sin(y * 70))[:, None]
            elif k in (F.RUBBER, F.TREAD):
                col *= (1 + .12 * blot + .10 * g)[:, None]
            elif k == F.ENAMEL:
                col *= (1 + .05 * blot + .03 * g + .20 * n)[:, None]
                shine *= 1 - .15 * np.clip(blot, 0, 1)
            else:
                col *= (1 + .06 * g)[:, None]
            out[on], gloss[on] = col, shine
        # the road's dirt, from the ground up, thicker on what faces up and in the hollows
        dirt = ramp(mud, .06, pos[:, 1]) * np.clip(.45 + .55 * noise2(pos[:, 0] * 9 + pos[:, 2] * 7, pos[:, 1] * 11, 3.0), 0, 1) * .62
        out = out * (1 - dirt[:, None]) + np.array([.165, .128, .092]) * dirt[:, None] * (1 + .1 * grit[:, None])
        return out, gloss * (1 - .8 * dirt)
    return paint
