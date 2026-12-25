"""
The being of Ib's flesh: "weak, and soft as jelly to the touch of stones and spears and arrows" (The Doom That Came to Sarnath).
What its bones do its soft parts do again a moment later: the belly, the hanging breast, the haunches, the thighs and the jowl are
moved by morphs (morphs.py), driven by a damped ripple (`Jelly`) after every step, landing and hit. The first morph is named
`quiver`, which the game itself never lets rest (src/render/models/modelBatch.ts, SOFT_QUIVER). The same table holds the face's
morphs (the lips pushed out, the eyes swelling), the breath's, the slump of its death, and the platter's: put away into the belly
(`stowed`), its flames leaping (`flare`) or gone out (`flameout`). Its left is +x, it faces +z; metres; weights 0 to 1.
"""

from __future__ import annotations

from math import exp, sin, tau

import numpy as np

import being_of_ib_body as made_by
import being_of_ib_platter as plate

SOFT = (  # the soft places at rest: (middle, how far each reaches along x, y, z, how much of the wobble it takes)
    ((0.0, 1.27, 0.13), (0.20, 0.10, 0.13), 1.0),  # the breast, hung
    ((0.0, 1.09, 0.00), (0.18, 0.13, 0.13), 1.0),  # the belly
    ((0.10, 0.96, -0.38), (0.12, 0.14, 0.13), 0.8), ((-0.10, 0.96, -0.38), (0.12, 0.14, 0.13), 0.8),  # the haunches
    ((0.16, 0.75, -0.10), (0.12, 0.17, 0.14), 0.7), ((-0.16, 0.75, -0.10), (0.12, 0.17, 0.14), 0.7),  # the thighs
    ((0.31, 1.27, -0.10), (0.09, 0.12, 0.09), 0.6), ((-0.31, 1.27, -0.10), (0.09, 0.12, 0.09), 0.6),  # the upper arms' slack
    ((0.0, 1.27, 0.33), (0.08, 0.07, 0.08), 0.9),  # the jowl
)
FLAMES = tuple(plate.TONGUES)
MOST_LEAN = 78.0  # as far as a flame is ever drawn from upright, degrees
STOWED_AT = plate.AT  # where the platter's speck is, on its own bone (which is drawn into the belly with it)


def _on(bones, w, names):
    return (np.asarray(w) * np.isin(bones, names)).sum(1)


def _soft(p):
    """How soft each place is: 0 to 1."""
    out = np.zeros(len(p))
    for c, r, much in SOFT:
        d = np.linalg.norm((p - np.asarray(c)) / np.asarray(r), axis=1)
        out = np.maximum(out, much * np.clip(1.35 * np.exp(-0.9 * d ** 2) - 0.12, 0.0, 1.0))
    return out


def _flesh(p, bones, w):
    """The soft places, but for what is not flesh (the platter, its flames) and the paws' own bones."""
    return _soft(p) * np.clip(1.0 - _on(bones, w, ['platter', *FLAMES, 'handL', 'handR']), 0.0, 1.0)


def _quiver(p, n, bones, w):
    """The tremble that never stops (the game runs it): the soft places in and out."""
    return n * (0.017 * _flesh(p, bones, w))[:, None]


def _sag(p, n, bones, w):
    """The flesh gone down under itself: a step's landing."""
    f = _flesh(p, bones, w)
    return np.array([0.0, -0.042, 0.0]) * f[:, None] + n * (0.012 * f * np.clip(-n[:, 1] + 0.4, 0.0, 1.0))[:, None]


def _lift(p, n, bones, w):
    """The flesh thrown up after it."""
    f = _flesh(p, bones, w)
    return np.array([0.0, 0.034, 0.0]) * f[:, None] - n * (0.006 * f)[:, None]


def _sway(sign):
    def fn(p, n, bones, w):
        return np.array([sign * 0.036, 0.0, 0.0]) * _flesh(p, bones, w)[:, None]
    fn.__doc__ = 'The flesh swung aside.'
    return fn


def _breath(p):
    """What a breath fills: the breast, the ribs, the top of the belly."""
    d = np.linalg.norm((p - [0.0, 1.25, 0.02]) / [0.24, 0.19, 0.24], axis=1)
    return np.clip(1.4 * np.exp(-0.9 * d ** 2) - 0.15, 0.0, 1.0)


def _body(bones, w):
    return _on(bones, w, ['hips', 'spine', 'chest', 'scapL', 'scapR', 'neck'])


def _full(p, n, bones, w):
    """The breath taken to the full."""
    return n * (0.046 * _breath(p) * _body(bones, w))[:, None]


def _empty(p, n, bones, w):
    """The breath all gone: the breast fallen in."""
    return n * (-0.030 * _breath(p) * _body(bones, w))[:, None]


def _pout(p, n, bones, w):
    """The lips swollen out."""
    f = np.clip(made_by._lips(p) * 1.2, 0.0, 1.0) * _on(bones, w, ['head', 'jaw', 'lipU', 'lipD'])
    return (n * 0.013 + np.array([0.0, 0.0, 0.016])) * f[:, None]


def _bulge(p, n, bones, w):
    """The eyes swelling out of their lids."""
    out = np.zeros_like(p)
    for s, c in made_by.EYES.items():
        d = p - np.asarray(c)
        near = np.clip((made_by.EYE_R * 1.25 - np.linalg.norm(d, axis=1)) / (0.4 * made_by.EYE_R), 0.0, 1.0)
        out += (d * 0.20 + np.array([0.004 if s == 'L' else -0.004, 0.0, 0.010])) * near[:, None]
    return out


def _slump(p, n, bones, w):
    """The dead body gone soft and wide: its flanks, its haunches and its thighs spread to its sides and settled."""
    f = np.clip(_body(bones, w) + _on(bones, w, ['thighL', 'thighR']) * 0.6 + _on(bones, w, ['jaw']) * 0.3, 0.0, 1.0)  # (the head lies on its side: it does not spread)
    side = np.clip(np.abs(p[:, 0]) / 0.16, 0.0, 1.0) * np.sign(p[:, 0])
    out = np.stack([0.060 * side, -0.012 * np.ones(len(p)), 0.0 * side], 1) * f[:, None]
    return out + n * (0.020 * _flesh(p, bones, w))[:, None]


def _stowed(p, n, bones, w):
    """The platter and its flames drawn to a speck on the platter's bone (every point moved: the self-hit pass hides what moves)."""
    on = _on(bones, w, ['platter', *FLAMES]) > 0.5
    return ((STOWED_AT - p) * 0.985 + [0.0, 0.0005, 0.0]) * on[:, None]


def _flames(p, bones, w):
    for name in FLAMES:
        yield name, _on(bones, w, [name]) > 0.5


def _flameout(p, n, bones, w):
    """The flames gone out: each sunk into its foot, under the bowl's floor."""
    out = np.zeros_like(p)
    for name, on in _flames(p, bones, w):
        out += ((plate.foot(name) - [0.0, 0.004, 0.0] - p) * 0.97 + [0.0, 0.0005, 0.0]) * on[:, None]
    return out


def _flare(p, n, bones, w):
    """The flames leapt up: half as high again, and wider."""
    out = np.zeros_like(p)
    for name, on in _flames(p, bones, w):
        d = p - plate.foot(name)
        out += d * [0.30, 0.62, 0.30] * on[:, None]
    return out


MORPHS = {'quiver': _quiver, 'sag': _sag, 'lift': _lift, 'swayL': _sway(1.0), 'swayR': _sway(-1.0), 'full': _full, 'empty': _empty,
          'pout': _pout, 'bulge': _bulge, 'slump': _slump, 'stowed': _stowed, 'flameout': _flameout, 'flare': _flare}


class Jelly:
    """The ripple after each jolt of a clip: `down` how hard it comes down, `side` how hard it is swung to its left, each a beat that rises
    in RISE frames, swings at PERIOD and dies away in LIFE. A loop's jolts ring on round its end."""

    RISE, PERIOD, LIFE = 3.0, 15.0, 13.0

    def __init__(self, jolts, loop=0, amp=1.0):
        self.jolts, self.loop, self.amp = [(float(f), float(d), float(s)) for f, d, s in jolts], loop, amp

    def _ring(self, t, period, life, late=0.0):
        t -= late
        if t <= 0.0:
            return 0.0
        rise = min(1.0, t / self.RISE)
        return rise * rise * (3 - 2 * rise) * exp(-t / life) * sin(tau * (t / period + 0.16))

    def at(self, f):
        """(down, side, tremble) on frame f."""
        down = side = shake = 0.0
        turns = (0, 1, 2) if self.loop else (0,)
        for at, d, s in self.jolts:
            for k in turns:
                t = f - at + k * self.loop
                down += d * self._ring(t, self.PERIOD, self.LIFE)
                side += s * self._ring(t, self.PERIOD * 1.25, self.LIFE * 1.2, late=1.5)
                shake += (abs(d) + abs(s)) * self._ring(t, self.PERIOD * 0.52, self.LIFE * 0.9, late=1.0)
        return self.amp * down, self.amp * side, self.amp * shake

    def layer(self, frames=0, edge=5):
        """A clip's layer; given `frames` (a one-shot's length) it is still by the last of them."""
        def put(f, ch):
            down, side, shake = self.at(f)
            k = min(1.0, max(0.0, (frames - f) / edge)) if frames else 1.0
            ch.add('morph_sag', (k * max(0.0, down),))
            ch.add('morph_lift', (k * max(0.0, -down),))
            ch.add('morph_swayL', (k * max(0.0, side),))
            ch.add('morph_swayR', (k * max(0.0, -side),))
            ch.add('morph_quiver', (k * 0.5 * max(0.0, shake),))
        return put


def bound(f, ch):
    """The last layer of every clip: a flame put away or gone out neither leaps nor leans (it is a speck, or under the bowl's floor), and
    each morph's weight is kept from 0 to 1 (the file holds no other)."""
    stowed = float(np.clip(ch.v('morph_stowed', (0.0,))[0], 0.0, 1.0))
    out = float(np.clip(ch.v('morph_flameout', (0.0,))[0], 0.0, 1.0))
    ch['morph_flare'] = np.asarray(ch.v('morph_flare', (0.0,)), float) * (1.0 - out) * (1.0 - min(1.0, 2.0 * stowed))
    ch['morph_flameout'] = np.array([out * (1.0 - min(1.0, 2.0 * stowed))])
    for name in FLAMES:
        ch[name] = np.clip(np.asarray(ch.v(name), float), -MOST_LEAN, MOST_LEAN) * (1.0 - stowed) * (1.0 - 0.7 * out)
    for name in MORPHS:
        key = 'morph_' + name
        if key in ch:
            ch[key] = np.clip(np.asarray(ch[key], float), 0.0, 1.0)
