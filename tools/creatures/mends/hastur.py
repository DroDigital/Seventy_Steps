"""
Hastur's pictures (tools/creatures/wear_retouch.py): the mantle came a clear olive gold, its sleeves for the greater part a dark brown and its tatters a
brownish straw. They are one dull old yellow cloth; and “the fantastic colours of his tattered mantle” (R. W. Chambers, The King in Yellow), of which the
generator made nothing, are stains in it. The pallid face came whole, its porcelain unbroken and its eyes filled in, and the clasp a plain black stone: the
hollow sockets, the cracks and the Yellow Sign are drawn on them.
"""

from __future__ import annotations

import numpy as np
from scipy.ndimage import gaussian_filter
from scipy.spatial import cKDTree

from paint import _value_noise
from wear_retouch import lab, ramp

YELLOW, BROWN = (182, 151, 48), (92, 70, 36)
SUNLIT = (236, 202, 84)  # the yellow where the light is full on it
GREEN, ROSE, VIOLET = (72, 116, 104), (140, 76, 70), (94, 78, 124)  # the sea under Carcosa's cloud waves, the twin suns that sink in it, the dusk
CHALK, ASH = (214, 208, 190), (92, 86, 78)
DUST = (88, 83, 74)  # his hands
EYES, SOCKET = ((-0.158, 0.545), (0.170, 0.548)), (0.098, 0.062)  # the middles of the blank eyes, across and up, and how large a hole is made of each
MOUTH = (0.020, 0.246)
GOLD, PALE = (200, 158, 56), (238, 214, 146)
LIGHT = np.array([-0.5, 0.86], np.float32)  # where the light comes from that the Sign's edges are seen by: above, and from its right


def _stained(p, q, most):
    """“the fantastic colours of his tattered mantle”: its light is left as it is, and what has soaked into it lies in the folds (his sheet: “seen only from
    near”), so that the cloth is yellow from hood to hem."""
    fold = 0.12 + 0.88 * ramp(0.0, -0.07, p.L - gaussian_filter(p.L, 28))
    for colour, seed in ((GREEN, 21), (ROSE, 23), (VIOLET, 25)):
        spread = 0.7 * _value_noise(q, seed) + 0.3 * _value_noise(q * 4.0, seed + 40)
        p.dye(colour, most * fold, ramp(0.57, 0.72, spread), least=0.5)


def _gilt(p):
    """The brightest of the cloth stays yellow: a light so strong that no yellow is left in it came out of the night as a cold white patch on his hood."""
    bright = ramp(0.74, 0.86, p.L)
    p.L = np.where(p.L > 0.78, 0.78 + 0.45 * (p.L - 0.78), p.L)
    p.dye(SUNLIT, 0.9, bright)


def _robe(p):
    """The King in Yellow. It came greenish behind, and slate and violet low in the middle of its front, where it shows between the tatters."""
    up = p.at[0][..., 1]
    p.evened(0.60, 0.75, ramp(0.02, 0.07, up) * ramp(0.24, 0.30, p.L), wide=0.12, most=1.7).dye(YELLOW, 0.90)
    _gilt(p)
    _stained(p, p.at[0] * np.array([6.0, 3.0, 6.0]), 0.34)


def _sleeve(p):
    """The yellow of the mantle down to its scorched edge, and let up to it."""
    up = p.at[0][..., 1]
    whole = ramp(0.05, 0.20, up)
    p.evened(0.57, 0.80, ramp(0.03, 0.16, up), wide=0.10, most=1.8).light(1.08, about=0.55)
    p.dye(BROWN, 0.85, 1.0 - whole).dye(YELLOW, 0.92, whole)
    _gilt(p)
    _stained(p, p.at[0] * np.array([7.0, 3.5, 7.0]), 0.36)


def _strip(p):
    """Every tatter is cut from this one: yellow, “brown toward the hem and black at its edge” (his sheet), so that tier is told from tier."""
    up = p.at[0][..., 1] + 0.05 * (_value_noise(p.at[0] * np.array([16.0, 5.0, 16.0]), 51) - 0.5)
    whole = ramp(0.10, 0.34, up)
    p.dye(BROWN, 0.85, 1.0 - whole).light(1.0 - 0.62 * ramp(0.18, 0.03, up)).light(1.0 - 0.20 * (1.0 - whole))
    p.light(1.0 + 0.10 * whole, about=0.55).dye(YELLOW, 0.92, whole)
    _stained(p, p.at[0] * np.array([4.5, 4.0, 4.5]), 0.36)


def _hand(p):
    """“long, thin, grey-black” (his sheet): it came with the blue of slate in it, which the moon makes bluer."""
    p.dye(DUST, 0.85, least=0.4)


def _cracks(q, many, wide, seed):
    """How far each place (across, up) lies in a crack `wide` broad: the edges between shards strewn at random, `many` to the whole face, drawn a little awry."""
    r = np.random.default_rng(seed)
    shard = np.stack([r.uniform(-0.5, 0.5, many), r.uniform(0.0, 1.0, many)], 1).astype(np.float32)
    deep = np.concatenate([q, np.zeros_like(q[:, :1])], 1)
    awry = np.stack([_value_noise(deep * 26.0, seed + k) + 0.5 * _value_noise(deep * 70.0, seed + 5 + k) - 0.75 for k in (0, 1)], 1)
    at = (q + 0.016 * awry).astype(np.float32)
    d, k = cKDTree(shard).query(at, 2, workers=-1)
    apart = np.linalg.norm(shard[k[:, 1]] - shard[k[:, 0]], axis=1)
    edge = (d[:, 1] ** 2 - d[:, 0] ** 2) / (2.0 * np.maximum(apart, 1e-6))
    return ramp(wide, 0.35 * wide, edge)


def _face(p):
    """“The Pallid Mask”; “I wear no mask.” Its porcelain and its light as they came, a little to the white of chalk. Where the generator left the eyes blank
    there is nothing at all; and it is cracked, most about the sockets, as what is very old and was never alive."""
    q = p.at[0]
    flat, shape = q.reshape(-1, 3), p.L.shape
    front = flat[:, 2] > -0.10
    some = flat[front]
    x, y = some[:, 0], some[:, 1]

    def whole(v):
        out = np.zeros(len(flat), np.float32)
        out[front] = v
        return out.reshape(shape)
    ragged = 0.16 * (_value_noise(some * 34.0, 71) - 0.5)
    r = np.min([np.hypot((x - ex) / SOCKET[0], (y - ey) / SOCKET[1]) for ex, ey in EYES], 0)
    about = ramp(5.5, 1.2, r)
    healed = _value_noise(some * 5.0, 73)
    large = _cracks(some[:, :2], 34, 0.0064, 75) * ramp(0.62 - 0.40 * about, 0.70 - 0.40 * about, healed + 0.12)
    fine = _cracks(some[:, :2], 420, 0.0034, 77) * ramp(0.52 - 0.25 * about, 0.66 - 0.25 * about, _value_noise(some * 7.0, 79))
    p.dye(CHALK, 0.8)
    _over(p, ASH, whole(0.55 * ramp(2.1, 0.95, r + ragged)))
    _over(p, (46, 42, 40), whole(np.maximum(0.90 * large, 0.42 * fine)))
    _over(p, (12, 10, 10), whole(0.98 * ramp(1.04, 0.84, r + ragged)))
    mx, my = MOUTH
    line = np.abs(y - my - 0.012 * np.cos((x - mx) * 22.0))
    _over(p, (24, 20, 20), whole(0.80 * ramp(0.013, 0.004, line) * ramp(0.145, 0.105, np.abs(x - mx))))
    _over(p, (6, 5, 7), whole(ramp(0.16, 0.02, some[:, 2] + 0.10 * ramp(0.2, 0.6, y))) + (q[..., 2] <= -0.10))  # (its edge goes into the dark)


def _over(p, colour, where):
    """`colour` laid over the picture, `where` (0..1) of it."""
    t = lab(np.asarray(colour, np.float32))
    p.L = p.L + (t[0] - p.L) * where
    p.ab = p.ab + (t[1:] - p.ab) * where[..., None]


def _sign(q):
    """How far each place of the clasp (across, up) lies in the Sign: three arms that curl out of one heart, each with a bead at its end; and in heart or bead."""
    r, a = np.hypot(q[..., 0], q[..., 1]), np.arctan2(q[..., 1], q[..., 0])
    large = 1.30  # (the Sign's own size on the disc)
    out, round_ = np.zeros(r.shape, np.float32), ramp(0.215, 0.185, r)
    for arm in range(3):
        turn = 2.0 * np.pi * arm / 3.0 + np.pi / 2.0
        on = np.clip((r * large - 0.2) / 0.22, 0.0, 4.0)
        off = np.abs((a - turn - 0.34 * on + np.pi) % (2.0 * np.pi) - np.pi) * r
        wide = 0.120 - 0.016 * on
        out = np.maximum(out, ramp(wide + 0.012, wide - 0.012, off) * ramp(1.10, 1.06, r * large) * ramp(0.05, 0.12, r))
        end = 1.08 / large * np.array([np.cos(turn + 4.0 * 0.34), np.sin(turn + 4.0 * 0.34)], np.float32)
        round_ = np.maximum(round_, ramp(0.118, 0.092, np.linalg.norm(q - end, axis=-1)))
    return np.maximum(out, round_), round_


def _clasp(p):
    """The game's own Yellow Sign, let into the polished stone it came as, of the gold of its own rim."""
    q, n = p.at
    flat = (q[..., :2] - np.array([0.0, 0.5], np.float32)) * 2.0
    front = ramp(-0.4, -0.1, n[..., 2]) * ramp(0.0, 0.03, q[..., 2])
    on, round_ = _sign(flat)
    lit = np.maximum(_sign(flat - 0.022 * LIGHT)[0] - _sign(flat + 0.022 * LIGHT)[0], -0.7)

    def rim(at, way):
        a = 2.2 + 2.6 * (at[:, 1] - 0.5) + 1.1 * at[:, 0]
        across = np.abs(np.mod(at[:, 0] * 0.6 + 0.35 * at[:, 1], 0.18) - 0.09) - 0.02
        out = np.stack([np.cos(a), np.sin(a), np.zeros_like(a)], 1)
        return out * np.array([0.478, 0.478, 0.0]) + np.stack([np.zeros_like(a), np.full_like(a, 0.5), across], 1), out
    p.taken(on * front, rim).dye(GOLD, 1.0, on * front, least=0.75)
    p.L = p.L + (0.70 + 1.5 * (p.L - 0.49) - p.L) * on * front  # (as bright as polished gold, its brushed grain with it)
    p.dye(PALE, 0.6, round_ * front, least=0.75).light(1.12, round_ * front, about=0.82)
    p.L = np.clip(p.L + 0.30 * lit * np.maximum(on, 0.2) * front, 0.02, 0.97)


MENDED = {'hastur_robe': _robe, 'hastur_sleeve': _sleeve, 'hastur_strip': _strip, 'hastur_hand': _hand, 'hastur_face': _face, 'hastur_clasp': _clasp}
