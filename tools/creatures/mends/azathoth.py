"""
Azathoth's pictures (tools/creatures/wear_retouch.py): the mass he is heaped of, the domes that swell out of it, his mouths and his ropes. All four came as
black as was asked and a good deal darker than he had been: “black Azathoth gnaws shapeless and ravenous” (The Dream-Quest of Unknown Kadath), and what tells
a black wet thing from a hole is its gleams. They are let up by a fifth, and what shone shines more.
"""

from __future__ import annotations

import numpy as np

from wear_retouch import ramp

SLATE = (74, 78, 84)  # what the most of him came as
TAR = (74, 59, 48)  # what shows where a dome is drawn thin: “black as tar is, that shows brown at its thin edge” (his sheet)
GUM, IVORY, STAIN = (74, 58, 78), (196, 184, 152), (92, 72, 52)
GLEAM = 0.0, 62.0  # degrees round a dome (from +z toward +x) and up it that its gleam stands: so it looks up and forward on the three before him, and straight up
SECOND = 180.0, 82.0  # on the great one behind, as he lies (azathoth_rig.DOMES); and the streak beside it

# His teeth: the rows, from the lips in: how far in their roots stand (a mouth one high), how many there are round it, how long they are
ROWS = (0.075, 27, 0.056), (0.135, 32, 0.054), (0.196, 24, 0.050)


def _cold(p, like=SLATE):
    """The heat that was painted into him, orange and rust, gone as grey as the rest of him, each fold and gleam of it as it was."""
    return p.dye(like, 0.92, p.hue(50, 60) * ramp(0.010, 0.028, p.strength))


def _wet(p, by, from_, gleam):
    """Its light `by` times as strong, and what is lighter than `from_` then lighter by `gleam` of the rest."""
    p.light(by)
    p.L = p.L + gleam * np.maximum(p.L - from_, 0.0)


def _mass(p):
    """“the monstrous nuclear chaos beyond angled space which the Necronomicon had mercifully cloaked under the name of Azathoth” (The Whisperer in Darkness)."""
    _cold(p)
    _wet(p, 1.22, 0.40, 0.6)


def _rope(p):
    _wet(p, 1.12, 0.46, 0.4)


def _dome(p):
    """“blasphemes and bubbles at the centre of all infinity” (The Dream-Quest of Unknown Kadath): of his bubbles one side came the tan of a drum-skin with a
    fire inside, the other its shadow, and the whole a dull grey ball. It is his own black, drawn tight, its pits and stains as they were and each with a wet
    edge; the light lies broad on the third of it that looks up and out of him, as on black glass, with one harder gleam in it and a streak under that; where the
    light runs out the tar shows brown, and low down stands the pale of the horizon. (Until 2027-01-02 it was a third lighter with one gleam alone, then black
    with a spot and a streak: in the game both were the dullest thing on him from ahead, where his old domes had been half white.)"""
    _cold(p, TAR)
    p.dye(SLATE, 0.85, ramp(0.006, 0.016, p.strength) * (1.0 - p.hue(50, 60)))
    p.evened(0.26, 0.92, 1.0, 0.16)
    way = p.at[0] - np.array([0.0, 0.42, 0.0], np.float32)
    way = way / np.maximum(np.linalg.norm(way, axis=-1, keepdims=True), 1e-6)
    off, beside = _from(way, *GLEAM), _from(way, *SECOND)
    own = np.clip(p.L - 0.26, -0.12, 0.14)  # (how its own skin stands out of the whole)
    sheen = ramp(0.26, 0.92, np.cos(off) + 1.1 * own) ** 1.3  # the light lies over the third of it that looks up and out and runs out to black as the skin does
    off = off - 0.9 * own
    core = ramp(0.40, 0.30, off)
    small = ramp(0.060, 0.025, np.abs(off - 0.62)) * ramp(0.46, 0.26, beside)
    far = ramp(1.62, 1.78, off) * ramp(2.15, 1.90, off)
    wet = np.maximum(own - 0.015, 0.0)  # (what stands up out of the skin catches it)
    lit = 0.56 + 1.75 * sheen + 0.75 * np.maximum(core, 0.6 * small) + 0.24 * far
    p.L = np.minimum(p.L, 0.26 + 0.55 * own) * lit + wet * (1.0 + 1.6 * sheen)
    p.L = p.L * (1.0 - 0.9 * sheen * np.clip(-own * 6.0, 0.0, 0.6))  # (and its pits stay black in it)
    p.ab = p.ab * (1.0 - 0.80 * np.maximum(sheen, 0.5 * far))[..., None]  # (light on a wet thing is no colour of its own)
    p.dye(TAR, 0.85, ramp(0.75, 0.25, sheen) * (1.0 - 0.6 * far))  # (where it runs out the tar shows)


def _from(way, yaw, high):
    """How far round a dome, in radians, each place lies from the one `yaw` degrees round it and `high` up it."""
    yaw, high = np.radians((yaw, high))
    to = np.array([np.sin(yaw) * np.cos(high), np.sin(high), np.cos(yaw) * np.cos(high)], np.float32)
    return np.arccos(np.clip(way @ to, -1.0, 1.0))


def _chance(k, n):
    """A number of 0..1 of each tooth's own."""
    v = np.sin(k * 127.1 + n * 311.7) * 43758.5453
    return v - np.floor(v)


def _teeth(p, deep, turn, inside):
    """Rows of teeth that lie back along the gum, as a lamprey's do: “their gums without teeth at first and with too many later” (his sheet). The generator was
    told to leave them out; they are painted in here, as they always were."""
    for row in reversed(range(len(ROWS))):
        root, many, long = ROWS[row]
        u = turn * many + 0.37 * row + 0.22 * np.sin(turn * 40.0 + row)
        k = np.floor(u) + 100.0 * row
        size = 0.62 + 0.38 * _chance(k, 1.0)
        along = (deep - root) / (long * size)  # 0 where it stands out of the gum, 1 at its point
        across = (u - np.floor(u) - 0.5 - 0.22 * (_chance(k, 2.0) - 0.5) * np.clip(along, 0.0, 1.0)) / (0.40 + 0.08 * _chance(k, 3.0))
        wide = np.sqrt(np.clip(1.0 - np.clip(along, 0.0, 1.0), 0.0, 1.0)) * np.sqrt(np.clip(along * 9.0 + 1.0, 0.0, 1.0))
        there = inside * (_chance(k, 4.0) > 0.07)
        shade = there * ramp(1.75, 0.9, np.abs(across) / np.maximum(wide, 0.05)) * ramp(-0.25, 0.05, along) * ramp(1.45, 0.95, along)
        p.L = p.L * (1.0 - 0.55 * shade)
        tooth = there * ramp(1.0, 0.86, np.abs(across) / np.maximum(wide, 1e-3)) * ramp(-0.10, -0.02, along) * ramp(1.0, 0.95, along)
        round_ = np.clip(across / np.maximum(wide, 1e-3), -1.0, 1.0)
        light = (0.66 - 0.09 * row) * (0.80 + 0.20 * _chance(k, 5.0)) * (1.0 - 0.38 * round_ ** 2) * (0.62 + 0.38 * ramp(0.0, 0.30, along))
        light = light + 0.16 * np.exp(-((round_ + 0.28) / 0.16) ** 2) * ramp(0.15, 0.4, along) * (1.0 - 0.3 * row)
        stained = ramp(0.42, 0.0, along)
        p.L = p.L + (light - p.L) * tooth
        p.dye(IVORY, 0.92, tooth * (1.0 - stained))
        p.dye(STAIN, 0.92, tooth * stained)


def _mouth(p):
    """“who gnaws hungrily in inconceivable, unlighted chambers beyond time” (The Dream-Quest of Unknown Kadath). The gum came the pink of a living mouth: “the
    mouths’ insides a dead violet” (his sheet); and it goes down into nothing."""
    at, way = p.at
    across, up, out = -at[..., 2], at[..., 1] - 0.56, at[..., 0]  # (it was made looking along +x)
    ring = np.hypot(across / 0.175, up / 0.215)  # 1 at the lips' inner edge
    to = np.stack([np.full(ring.shape, 0.12, np.float32), -up, across], -1)
    faces = (way * to).sum(-1) / np.linalg.norm(to, axis=-1)  # (the inside looks to its middle, and out)
    inside = ramp(1.42, 1.16, ring) * ramp(0.0, 0.35, faces) * ramp(-0.20, -0.12, out)
    turn = np.arctan2(up / 0.215, across / 0.175)
    deep = 0.35 - 0.11 * np.sin(turn) - out  # in from the lips' edge, which slopes: the lower stands out
    _wet(p, 1.14, 0.42, 0.5)
    p.dye(GUM, 0.65, inside * ramp(0.010, 0.030, p.strength))
    _teeth(p, deep, turn / (2.0 * np.pi), inside * ramp(0.45, 0.55, inside))
    sunk = 0.35 - 0.11 * (up / 0.215) / np.maximum(ring, 1.0) - out  # (as `deep`, and even across the back of the throat)
    p.L = p.L * (1.0 - 0.94 * inside * ramp(0.20, 0.38, sunk))


MENDED = {'azathoth_mass': _mass, 'azathoth_dome': _dome, 'azathoth_mouth': _mouth, 'azathoth_rope': _rope}
