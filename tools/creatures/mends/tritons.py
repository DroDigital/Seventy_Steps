"""
The triton's picture (tools/creatures/wear_retouch.py).
"""

from __future__ import annotations

import numpy as np
from scipy.ndimage import gaussian_filter, gaussian_filter1d
from scipy.spatial import cKDTree

from wear_retouch import ramp

EYES = ((-0.0163, 0.9372), 1.0), ((0.0160, 0.9370), -1.0)  # the middle of each of his eyes seen from ahead, and which way the nose lies
OPEN = 0.0062, 0.0018, 0.0024  # how far his lids stand open about it: to a side, up and down
IRIS = 0.0026, 0.0011  # and his pupil
WHITE, PALE = (184, 170, 154), (78, 52, 34)  # the ball, the iris
TAN = (184, 134, 102)  # his cheek where the light is on it
STEEL = (92, 128, 158)  # the scales where a soft light is on them
NOSTRIL = 0.0040, 0.0600  # how far to a side, how far ahead
WAIST, TURNS = (0.620, 0.652), 72  # his scales end somewhere between these heights; asked at so many places round him
OVER = 0.058, 0.088  # how high the last of them stand over that line: on the belly and the small of his back, and on his flanks
UNDER, ROUND = 0.030, 0.07  # how far under it the scales are whole and clear; his tail's own half width
SCALES = 34, 0.0088  # so many go round him, each so high
BARE = (0.004, 0.505, -0.050), (0.056, 0.125, 0.060)  # the place on the back of his tail where the generator left no scales


def _cheek(at, _):
    """The plain skin of the cheek on the same side: the pores of what is grown over."""
    across, up = np.sign(at[:, 0]) * (0.0185 + 0.3 * (np.abs(at[:, 0]) - 0.016)), 0.9175 + 0.2 * (at[:, 1] - 0.9372)
    return np.stack([across, up, np.full(len(at), 0.050)], 1), np.tile((0.0, 0.0, 1.0), (len(at), 1))


def _tritons(p):
    """“a man to the hips”, and a man's face, by which an ally is told from a foe (his sheet). The generator set a lamp to his left: the one eye came a white
    ball with two moons in it, the other half of his face was lost in brown, and the shade under his nose was a scab. The shade is lifted by half, the eyes
    are two of one kind, dark, a light in each, and beneath his nose is a plain shadow. And his tail ended at the waist in a line, as a belt does: its own
    scales go on over the hip now, each whole, fewer and fewer, “scales thinning” (his sheet); the bare place on the back of it has the scales of its front."""
    q, way = p.at
    x, y, z = q[..., 0], q[..., 1], q[..., 2]
    ahead = ramp(0.012, 0.028, z)
    skin = p.hue(50, 45) * ramp(0.010, 0.028, p.strength)
    shade = ahead * ramp(0.004, -0.008, x) * ramp(0.880, 0.892, y) * ramp(0.968, 0.960, y)
    p.evened(0.57, 0.72, shade * skin, 0.024)
    p.dye(TAN, 0.6, shade * ramp(0.935, 0.925, y) * ramp(0.30, 0.42, p.L))  # (the grey of another lamp along his jaw)
    lids = np.zeros_like(p.L)
    for (across, up), _ in EYES:
        lids = np.maximum(lids, ahead * ramp(1.0, 0.72, np.hypot((x - across) / 0.0098, (y - up + 0.0012) / 0.0072)))
    _tail(p, y, z)
    _back(p)
    _hip(p)
    under = ahead * ramp(0.0125, 0.0095, np.abs(x)) * ramp(0.9085, 0.9105, y) * ramp(0.9225, 0.9205, y) * ramp(0.036, 0.040, z)
    p.healed(np.maximum(lids, under), _cheek, fine=0.004, broad=0.0016)
    for middle, nose in EYES:
        p.eye(middle, nose, OPEN, IRIS, WHITE, PALE)
        p.light(0.80, ahead * ramp(1.0, 0.0, np.hypot((x - middle[0]) / 0.0080, (y - middle[1] - 0.0040) / 0.0018)))  # (the fold over his lid)
    below = gaussian_filter(way[..., 1] * p.laid, 5.0) / np.maximum(gaussian_filter(p.laid * 1.0, 5.0), 0.05)  # (how far the skin looks to the ground, evenly)
    p.light(1.0 - 0.45 * ramp(-0.10, -0.70, below), under)
    p.light(0.50, under * ramp(-0.2, -0.5, below) * ramp(0.0024, 0.0008, np.hypot(np.abs(x) - NOSTRIL[0], (z - NOSTRIL[1]) * 0.7)))


def _tail(p, y, z):
    """His fluke, and the tail behind him, came near black where no lamp of the generator's fell, and were lost against the ground: they are raised to the steel
    and navy of the scales before him (“grey-blue”: his sheet), each ray and scale kept; the gleam down the front is not touched."""
    fluke, behind = ramp(0.185, 0.150, y), ramp(0.600, 0.575, y) * ramp(0.020, -0.030, z)
    p.light(1.0 + 0.50 * ramp(0.62, 0.30, p.L), fluke)
    p.light(1.0 + 0.40 * ramp(0.55, 0.25, p.L), behind * (1.0 - fluke))
    p.dye(STEEL, 0.70, np.maximum(fluke, 0.6 * behind), 0.3)


def _about(p, some):
    """Where the texels `some` lie on his tail as it goes round: how far from ahead (the left the more), and the height."""
    x, y, z = p.at[0].reshape(-1, 3)[some].T
    return np.arctan2(x, z), y


def _nearest(turn, high, to_turn, to_high):
    """Which of the places (`turn`, `high`) lies nearest to each of those asked for."""
    return cKDTree(np.stack([turn * ROUND, high], 1)).query(np.stack([to_turn * ROUND, to_high], 1), workers=-1)[1]


def _back(p):
    """The scales of the front of his tail laid on the bare place behind, in the light and the blue that are there."""
    bare = p.ball(*BARE, soft=0.5)
    front = p.laid & (p.at[0][..., 2] > 0.0) & (p.at[0][..., 1] > 0.35) & (p.at[0][..., 1] < WAIST[0])
    some, scales = np.flatnonzero(bare.ravel() > 0.004), np.flatnonzero(front.ravel())
    turn, high = _about(p, some)
    took = scales[_nearest(*_about(p, scales), np.angle(np.exp(1j * (np.pi - turn))), high)]
    light = p._bands()[0]
    net = light[took] / np.maximum(p._about(light, took, 0.012), 0.05)
    light[some] += (p._about(light, some, 0.012) * net - light[some]) * bare.ravel()[some][:, None]


def _hip(p):
    """The scales a little under his waist laid over it as in a mirror, each whole or not at all: near the line all of them, and the higher the fewer."""
    q = p.at[0]
    near = (q[..., 1] > WAIST[0] - 0.14) & (q[..., 1] < WAIST[1] + 0.08) & (np.abs(q[..., 0]) < 0.12)
    some = np.flatnonzero(near.ravel())
    turn, y = _about(p, some)
    step = np.clip(((turn / np.pi + 1.0) * 0.5 * TURNS).astype(int), 0, TURNS - 1)
    blue, tries, edge = p.ab[..., 1].ravel()[some] < 0.0, np.linspace(*WAIST, 33), []
    for s in range(TURNS):
        k = np.flatnonzero((step == s) & (np.abs(y - 0.636) < 0.03))
        edge.append(tries[np.argmin([(blue[k] == (y[k] > h)).sum() for h in tries])])
    line = np.interp(turn, (np.arange(TURNS) + 0.5) / TURNS * 2.0 * np.pi - np.pi, gaussian_filter1d(edge, 1.0, mode='wrap'), period=2.0 * np.pi)
    over = y - line
    fish, man = np.flatnonzero((over < -0.5 * UNDER) & p.laid.ravel()[some]), np.flatnonzero((over > -0.002) & (over < OVER[1] + 0.012))
    took = fish[_nearest(turn[fish], over[fish], turn[man], -over[man] - UNDER)]
    across, up = turn[man] * SCALES[0] / (2.0 * np.pi), over[man] / SCALES[1]
    one, two = np.floor(across + up), np.floor(across - up)  # (the two ways the net of his scales runs)
    off = 2.0 * np.hypot((across + up - one - 0.5) ** 2, (across - up - two - 0.5) ** 2) ** 0.5  # (0 in the middle of a scale, 1 at its edge, its corners round)
    member = np.unique((one - two) * 1000.0 + np.mod(one + two, 2 * SCALES[0]), return_inverse=True)[1]
    many, lot = np.bincount(member), np.random.default_rng(7)
    high, flank = np.bincount(member, over[man]) / many, np.bincount(member, np.sin(turn[man]) ** 2) / many
    few = np.clip(high / (OVER[0] + (OVER[1] - OVER[0]) * flank), 0.0, 1.0)
    large = np.where(lot.random(len(many)) > few ** 0.6, 1.12 - 0.35 * few, 0.0)[member]
    low = np.clip(0.5 - (up - 0.5 * (one - two)), 0.0, 1.0)  # (how far down a scale: it stands out from him there)
    shade = (0.80 + 0.30 * low) * (1.0 + 0.2 * (lot.random(len(many))[member] - 0.5)) * ramp(1.0, 0.72, off / np.maximum(large, 0.01))
    there = ramp(1.06, 0.98, off / np.maximum(large, 0.01))[:, None] * (large > 0.0)[:, None]
    for flat in p._bands():
        scale = np.stack([np.bincount(member, flat[some[took], c]) / many for c in range(flat.shape[1])], 1)[member]
        if flat.shape[1] == 1:
            scale = scale * 1.15 * (0.25 + 0.75 * shade[:, None])
        flat[some[man]] += (scale - flat[some[man]]) * there


MENDED = {'tritons': _tritons}
