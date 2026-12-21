"""
Yeb's blows (docs/creature_models/yeb.md; the Phase 15 review §49, what performs each and its shape). It floats: its four supports
touch down to hold it, and where a blow turns it far or flings it round they lift and come with it, set down again after.

- `yeb_tendrils`, the whirl: the supports drawn up behind one after another as the pod coils to its right, the right lash drawn back
  behind it; then it whirls round to its left, a whole turn and more, the right lash swept out low round it at four metres (the
  game's sphere goes once round in the strike) and sagging low under it, the left trailing high on the other side, the plates flung
  open and the upper pod lagging; it brakes, overshoots, swings back and sets its supports down where they were.
- `yeb_veil`: it rears with the cleft swelling and the right lash lifting; as the dark falls the plates snap shut over the eye;
  hunched, the left lash laid low across ahead, the right held up and out to feel, it runs on into `yeb_grope`.
- `yeb_grope`: in the dark, the pod turned to its right and the supports lifted, the left lash sweeps the ground across its front at
  arm's length (the game's half circle) as the pod turns with it to its left; the right lash lowers; it turns back and sets down.
- `yeb_ichor`: it draws in and rears, the plates parting high and the cleft swelling, and pitches forward as two gouts leave the lip;
  the plates snap shut from below, the hooks first.
- `yeb_embers`: risen, the plates spread wide and both lashes thrown out and braced on the ground wide before it, the cleft gaping; on
  a cough six embers leave the lip; it settles as the lashes are drawn in.
- `yeb_bog`: the right lash raised high and cocked as the pod leans to it, then driven down into the ground ahead, held there as the pod
  pulls against it, and torn out.
- `yeb_flames`: the supports stepped out one by one, it rises, then drops on them with the plates thrown wide, the lashes slapping the
  ground and the trunk touching down as the five lines open; it rises and steps them in again.

Channels as yeb_clips.py says. All of it invented to fit, and listed in the sheet.
"""

from __future__ import annotations

from math import atan2, cos, degrees, hypot, radians, sin

import numpy as np

from keykit import Clip
from rig import qrot, quat

from yeb_clips import CONTACTS, GAME, LIMB as SUPPORT, ONE, arched, carried, hermite, rest, smooth, spread


def cyl(bearing, d, y):
    """A point `d` metres out at `bearing` degrees (to its right, +) and `y` up, in the pod's own frame."""
    a = radians(bearing)
    return np.array([-sin(a) * d, y, cos(a) * d])


def polar(p):
    """A point's (bearing, distance, height) in the pod's frame."""
    p = np.asarray(p, float)
    return np.array([degrees(atan2(-p[0], p[2])), hypot(p[0], p[2]), p[1]])


def yawed(p, deg):
    """A point in the pod's frame as the pod stands turned `deg` degrees to its left (model space)."""
    a = radians(deg)
    p = np.asarray(p, float)
    return np.array([p[0] * cos(a) + p[2] * sin(a), p[1], -p[0] * sin(a) + p[2] * cos(a)])


def curve(keys, f):
    """Through keys [(frame, value, slope a frame or None)]: eased to a stop at each key unless a slope is given there."""
    if f <= keys[0][0]:
        return np.asarray(keys[0][1], float)
    for (f0, v0, m0), (f1, v1, m1) in zip(keys, keys[1:]):
        if f <= f1:
            span = f1 - f0
            m0 = np.zeros_like(np.asarray(v0, float)) if m0 is None else np.asarray(m0, float)
            m1 = np.zeros_like(np.asarray(v1, float)) if m1 is None else np.asarray(m1, float)
            return hermite((f - f0) / span, np.asarray(v0, float), np.asarray(v1, float), m0 * span, m1 * span)
    return np.asarray(keys[-1][1], float)


def swung(lash, claw, deg):
    """A lash's bow toward `claw` (the pod's frame) turned `deg` degrees about the way out to it: from over the line toward where it
    trails a swing to its left (positive), or leads it (negative), and on under it."""
    a = cyl(polar(claw)[0], 1.0, 0.0)
    return qrot(quat(a, deg), arched(lash, claw))


def centre(hit, f):
    """The game's hit sphere on frame f (combat.ts hitCentre: round its arc through the window), model space."""
    (w0, w1), (a0, a1) = hit['window'], hit['arc']
    b = radians(a0 + (a1 - a0) * min(1.0, max(0.0, (f - w0) / max(1, w1 - w0))))
    return np.array([-sin(b) * hit['reach'], hit['height'], cos(b) * hit['reach']])


class Swung:
    """A blow that turns the pod about its axis (`turn`, degrees by frame, keyed) with its limbs' claws keyed in the pod's own frame
    (bearing, out, up), so that they come round with it, and each support's claw lifted off its place and set down there again."""

    def __init__(self, clip, b, turn):
        self.c, self.b, self.turn = clip, b, turn
        self.paths, self.bows, self.lands, self.held = {}, {}, {}, {}

    def limb(self, k, keys, bow=None):
        self.paths[k] = keys
        if bow:
            self.bows[k] = bow

    def support(self, k, lift, land, keys):
        """Support `k` planted until `lift`, carried on `keys` (frames inside), and planted again from `land` where it stood."""
        home = polar(self.b[k])
        self.paths[k] = [(0, home, None), (lift, home, None)] + keys + [(land, home, None), (self.c.frames, home, None)]
        self.lands[k] = (lift, land)
        self.c.plant(k, 0, lift)
        self.c.plant(k, land, self.c.frames)

    def run(self, f, ch):
        th = float(curve(self.turn, f))
        ch.add('hips_rot', (0.0, th, 0.0))
        for k, keys in self.paths.items():
            p = curve(keys, f)
            at = yawed(cyl(*p), th)
            if k in self.lands:
                lift, land = self.lands[k]
                home = np.asarray(self.b[k], float)
                w = max(1.0 - smooth(lift, lift + 6, f), smooth(land - 8, land, f))  # (it leaves and takes its own place on the ground)
                at = at + (home - at) * w
            if k in self.held and self.held[k][0] <= f <= self.held[k][1]:
                at = self.held[k][2](f)
            ch[k] = at
            if k in self.bows:
                ch['bow_' + SUPPORT[k]] = self.bows[k](f, yawed(at, -th))


def _hit_marks(c, hit):
    c.mark(hit0=hit['window'][0], hit1=hit['window'][1])


def tendrils(sk, mod):
    move = GAME['moves']['yeb_tendrils']
    n, hit = move['frames'], move['hit']
    w0, w1 = hit['window']
    b = carried(sk, mod)
    r = rest(b)
    c = Clip('yeb_tendrils', n, base=b)
    c.key(0, **r)
    c.key(14, ease='smooth', **dict(r, hips=(0.0, -0.08, 0.0), hips_rot=(4, 0, 0), core=(2, 6, 0), crown=(2, 4, 0), **spread(-3.0, -2.0),
                                     scale_cleft=ONE * 0.92))  # gathered, the upper pod a beat behind the coil
    c.key(26, ease='out', **dict(r, hips=(0.0, -0.12, 0.02), hips_rot=(6, 0, -4), core=(3, 8, 2), crown=(4, 6, 0), **spread(-5.0, -3.0),
                                  crestL=(6, 0, 4), crestR=(6, 0, -4), scale_cleft=ONE * 0.88))  # coiled
    c.key(w0, ease='in', **dict(r, hips=(0.0, 0.05, 0.0), hips_rot=(-2, 0, 6), core=(-2, -10, -3), crown=(-3, -8, 0), **spread(14.0, 10.0),
                                 scale_cleft=ONE * 1.1))  # loosed: leaning out over the lash, the upper pod lagging
    c.key(42, ease='linear', **dict(r, hips=(0.0, 0.12, 0.0), hips_rot=(-3, 0, 8), core=(-2, -12, -4), crown=(-4, -10, 0), **spread(18.0, 14.0),
                                     crestL=(-8, 0, 6), crestR=(-8, 0, -6), scale_cleft=ONE * 1.15))
    c.key(w1, ease='smooth', **dict(r, hips=(0.0, 0.1, 0.0), hips_rot=(-2, 0, 6), core=(0, -8, -2), crown=(-2, -6, 0), **spread(16.0, 12.0),
                                     scale_cleft=ONE * 1.1))
    c.key(60, ease='smooth', **dict(r, hips=(0.0, 0.02, 0.0), hips_rot=(2, 0, -3), core=(2, 10, 2), crown=(3, 8, 0), **spread(6.0, 4.0)))  # braking: the upper pod runs on
    c.key(72, ease='smooth', **dict(r, hips=(0.0, -0.03, 0.0), core=(1, -4, 0), crown=(0, -3, 0), **spread(1.0, 0.5)))
    c.key(n, ease='smooth', **r)
    turn = [(0, 0.0, None), (24, -110.0, None), (w0, -70.0, 10.0), (w1, 190.0, 25.0), (66, 370.0, None), (76, 356.0, None), (n, 360.0, None)]
    s = Swung(c, b, turn)
    for k, lift, land, back, up in (('foreR', 4, 80, 118.0, 1.2), ('footR', 7, 77, 158.0, 0.4), ('foreL', 9, 74, -118.0, 1.2),
                                     ('footL', 12, 70, -158.0, 0.4)):
        home = polar(b[k])
        s.support(k, lift, land, [(lift + 6, (home[0] + 0.3 * (back - home[0]), home[1] + 0.3, 0.35), None), (lift + 14, (back, 2.6, up), None),
                                  (land - 16, (back, 2.6, up), None), (land - 7, (home[0] + 0.25 * (back - home[0]), home[1] + 0.3, 0.35), None)])
    th = lambda f: float(curve(turn, f))  # noqa: E731
    start, end = polar(yawed(centre(hit, w0), -th(w0))), polar(yawed(centre(hit, w1), -th(w1)))
    home_r, home_l = polar(r['lashR']), polar(r['lashL'])
    s.limb('lashR', [(0, home_r, None), (14, (60.0, 3.9, 0.5), None), (26, (125.0, 3.5, 1.5), None), (w0, start, (-20.0, 0.0, 0.0)),
                     (w1, end, (-5.0, 0.0, 0.0)), (58, (-12.0, 3.8, 0.8), None), (70, (8.0, 3.9, 0.4), None), (n, home_r, None)],
           bow=lambda f, claw: swung('lashR', claw, float(curve([(0, 0.0, None), (4, 0.0, None), (14, -120.0, None), (20, -150.0, None), (w0, -160.0, None),
                                                                  (w1, -135.0, None), (52, -50.0, None), (60, 0.0, None), (n, 0.0, None)], f))))
    s.held['lashR'] = (w0, w1, lambda f: centre(hit, f))  # (in the strike, where the game wounds)
    s.limb('lashL', [(0, home_l, None), (16, (-60.0, 3.9, 1.0), None), (30, (-95.0, 3.8, 1.6), None), (50, (-95.0, 3.8, 1.6), None),
                     (62, (-70.0, 3.9, 1.0), None), (76, (-30.0, 4.1, 0.4), None), (n, home_l, None)],
           bow=lambda f, claw: swung('lashL', claw, float(curve([(0, 0.0, None), (4, 0.0, None), (16, 90.0, None), (30, 120.0, None), (52, 120.0, None),
                                                                  (76, 0.0, None), (n, 0.0, None)], f))))
    c.layer(s.run)
    _hit_marks(c, hit)
    return c


def veil_end(r):
    """Where the veil leaves it and the grope takes it up: hunched under shut plates, the left lash laid low across ahead, the right
    raised to feel."""
    return dict(r, hips=(0.0, -0.06, 0.0), hips_rot=(6, 0, 0), crown=(4, 0, 0), **spread(-12.0, -6.0), scale_cleft=ONE * 0.85,
                crestL=(4, 0, 3), crestR=(4, 0, -3), lashL=(-0.3, 0.45, 3.95), lashR=(-1.9, 1.6, 4.3))


def veil(sk, mod):
    move = GAME['moves']['yeb_veil']
    n = move['frames']
    dark = move['effect']['window'][0]
    b = carried(sk, mod)
    r = rest(b)
    c = Clip('yeb_veil', n, base=b)
    c.key(0, **r)
    c.key(12, ease='smooth', **dict(r, hips=(0.0, 0.1, -0.05), hips_rot=(-6, 0, 0), crown=(-4, 0, 0), **spread(10.0, 6.0), scale_cleft=ONE * 1.15,
                                     lashR=(-1.5, 1.4, 4.4), lashL=(1.5, 1.0, 3.8)))  # rearing, the cleft swelling
    c.key(dark - 6, ease='in', **dict(r, hips=(0.0, 0.14, -0.06), hips_rot=(-8, 0, 0), crown=(-6, 0, 0), **spread(16.0, 10.0),
                                       scale_cleft=ONE * 1.35, crestL=(-8, 0, 6), crestR=(-8, 0, -6), lashR=(-1.4, 1.75, 4.6), lashL=(1.6, 1.4, 3.8)))
    c.key(dark, ease='out', **dict(r, hips=(0.0, -0.04, 0.04), hips_rot=(6, 0, 0), core=(3, 0, 0), crown=(5, 0, 0), **spread(-20.0, -11.0),
                                    scale_cleft=ONE * 0.8, crestL=(6, 0, 4), crestR=(6, 0, -4), lashR=(-1.45, 1.7, 4.55), lashL=(0.6, 0.9, 3.9)))  # the dark: the plates snap shut
    c.key(40, ease='smooth', **dict(r, hips=(0.0, -0.06, 0.02), hips_rot=(7, 0, 0), core=(2, 0, 0), crown=(5, 0, 0), **spread(-18.0, -10.0),
                                     scale_cleft=ONE * 0.8, crestL=(5, 0, 4), crestR=(5, 0, -4), lashR=(-1.85, 1.65, 4.35), lashL=(-0.1, 0.55, 3.95)))
    c.key(n, ease='smooth', **veil_end(r))
    for k in CONTACTS:
        c.plant(k, 0, n)
    return c


def grope(sk, mod):
    move = GAME['moves']['yeb_grope']
    n, hit = move['frames'], move['hit']
    w0, w1 = hit['window']
    b = carried(sk, mod)
    r = rest(b)
    start = veil_end(r)
    c = Clip('yeb_grope', n, base=b)
    c.key(0, **start)
    c.key(16, ease='smooth', **dict(start, hips=(0.0, 0.02, 0.0), hips_rot=(3, 0, -3), core=(0, 4, 0), crown=(2, 6, 0), **spread(-6.0, -3.0)))  # searching
    c.key(w0, ease='in', **dict(start, hips=(0.0, 0.04, 0.02), hips_rot=(2, 0, -4), core=(-1, -6, 0), crown=(0, -8, 0), **spread(4.0, 2.0),
                                 scale_cleft=ONE * 0.95))
    c.key(w1, ease='smooth', **dict(start, hips=(0.0, 0.04, 0.02), hips_rot=(2, 0, 4), core=(-1, 6, 0), crown=(0, 8, 0), **spread(6.0, 3.0),
                                     scale_cleft=ONE))
    c.key(62, ease='smooth', **dict(r, hips=(0.0, 0.0, 0.0), hips_rot=(2, 0, 1), core=(0, -4, 0), crown=(0, -4, 0), **spread(3.0, 1.5)))
    c.key(n, ease='smooth', **r)
    turn = [(0, 0.0, None), (27, -98.0, None), (w0, -86.0, 8.0), (w1, 70.0, 8.0), (59, 84.0, None), (n, 0.0, None)]  # (the pod turns
    # through most of the sweep, so that the left lash it carries stays in the gap before it and never reaches across to the right's root)
    s = Swung(c, b, turn)
    for k, lift, land in (('foreR', 6, 78), ('footR', 9, 80), ('foreL', 11, 82), ('footL', 14, 84)):
        home = polar(b[k])
        s.support(k, lift, land, [(lift + 8, (home[0], home[1] - 0.15, 0.55), None), (land - 10, (home[0], home[1] - 0.15, 0.55), None)])
    th = lambda f: float(curve(turn, f))  # noqa: E731
    first = polar(start['lashL'])
    a, z = polar(yawed(centre(hit, w0), -th(w0))), polar(yawed(centre(hit, w1), -th(w1)))
    home = polar(r['lashL'])
    s.limb('lashL', [(0, first, None), (22, (a[0] + 2.0, 4.4, 0.9), None), (w0, a, (-4.0, 0.0, 0.0)), (w1, z, (-7.0, 0.0, 0.0)),
                     (58, (-30.0, 4.4, 0.8), None), (70, (-25.0, 4.2, 0.4), None), (n, home, None)])
    s.held['lashL'] = (w0, w1, lambda f: centre(hit, f))
    s.limb('lashR', [(0, polar(start['lashR']), None), (12, (27.0, 3.2, 0.45), None), (w0, (28.0, 3.0, 0.3), None),
                     (w1, (24.0, 3.0, 0.3), None), (62, (18.0, 3.6, 0.45), None), (n, polar(r['lashR']), None)])  # (drawn in low and dragged round
    # under the front, out of the left's way as that one sweeps over it)
    c.layer(s.run)
    _hit_marks(c, hit)
    return c


def ichor(sk, mod):
    move = GAME['moves']['yeb_ichor']
    n, out = move['frames'], move['volley']['frame']
    b = carried(sk, mod)
    r = rest(b)
    c = Clip('yeb_ichor', n, base=b)
    c.key(0, **r)
    c.key(12, ease='smooth', **dict(r, hips=(0.0, -0.06, -0.05), hips_rot=(-5, 0, 0), core=(-3, 0, 0), crown=(-4, 0, 0), **spread(-4.0, -2.0),
                                     scale_cleft=ONE * 0.9, lashL=(1.8, 0.2, 3.6), lashR=(-1.8, 0.2, 3.6)))  # drawn in, braced on the lashes
    c.key(out - 8, ease='in', **dict(r, hips=(0.0, 0.06, -0.08), hips_rot=(-9, 0, 0), core=(-5, 0, 0), crown=(-6, 0, 0), **spread(14.0, 6.0),
                                      scale_cleft=ONE * 1.3, crestL=(-6, 0, 5), crestR=(-6, 0, -5), lashL=(1.8, 0.25, 3.6), lashR=(-1.8, 0.25, 3.6)))
    c.key(out, ease='out', **dict(r, hips=(0.0, 0.02, 0.1), hips_rot=(6, 0, 0), core=(6, 0, 0), crown=(5, 0, 0), **spread(18.0, 4.0),
                                   scale_cleft=ONE * 1.15, lashL=(1.7, 0.3, 3.7), lashR=(-1.7, 0.3, 3.7)))  # the gouts leave
    c.key(out + 6, ease='smooth', **dict(r, hips=(0.0, 0.0, 0.06), hips_rot=(3, 0, 0), core=(3, 0, 0), crown=(2, 0, 0), **spread(2.0, -8.0),
                                          scale_cleft=ONE * 0.85))  # the plates snap shut from below, the hooks first
    c.key(out + 14, ease='smooth', **dict(r, hips=(0.0, -0.02, 0.03), hips_rot=(1, 0, 0), **spread(-4.0, -4.0), scale_cleft=ONE * 0.9))
    c.key(60, ease='smooth', **dict(r, hips_rot=(-1, 0, 0), **spread(1.0, 0.5)))
    c.key(n, ease='smooth', **r)
    for k in CONTACTS:
        c.plant(k, 0, n)
    c.mark(loose=out)
    return c


def embers(sk, mod):
    move = GAME['moves']['yeb_embers']
    n, out = move['frames'], move['volley']['frame']
    b = carried(sk, mod)
    r = rest(b)
    c = Clip('yeb_embers', n, base=b)
    c.key(0, **r)
    c.key(14, ease='smooth', **dict(r, hips=(0.0, -0.08, 0.0), hips_rot=(3, 0, 0), **spread(-3.0, -2.0), scale_cleft=ONE * 0.9,
                                     lashL=(1.6, 0.4, 3.4), lashR=(-1.6, 0.4, 3.4)))
    c.key(30, ease='in', **dict(r, hips=(0.0, 0.15, -0.04), hips_rot=(-6, 0, 0), core=(-4, 0, 0), crown=(-6, 0, 0), **spread(14.0, 10.0),
                                 scale_cleft=ONE * 1.2, lashL=(2.1, 0.5, 3.7), lashR=(-2.1, 0.5, 3.7)))  # rising, the lashes thrown wide
    c.key(out - 4, ease='in', **dict(r, hips=(0.0, 0.22, -0.06), hips_rot=(-10, 0, 0), core=(-3, 0, 0), crown=(-8, 0, 0), **spread(22.0, 16.0),
                                      scale_cleft=ONE * 1.4, crestL=(-10, 0, 8), crestR=(-10, 0, -8), lashL=(2.5, 0.02, 3.5), lashR=(-2.5, 0.02, 3.5)))  # braced wide on the ground
    c.key(out, ease='out', **dict(r, hips=(0.0, 0.16, 0.04), hips_rot=(-4, 0, 0), core=(4, 0, 0), crown=(3, 0, 0), **spread(24.0, 18.0),
                                   scale_cleft=ONE * 1.2, crestL=(-6, 0, 6), crestR=(-6, 0, -6), lashL=(2.5, 0.02, 3.5), lashR=(-2.5, 0.02, 3.5)))  # the cough
    c.key(56, ease='smooth', **dict(r, hips=(0.0, 0.12, 0.0), hips_rot=(-5, 0, 0), crown=(-3, 0, 0), **spread(16.0, 10.0), scale_cleft=ONE * 1.15,
                                     lashL=(2.5, 0.02, 3.5), lashR=(-2.5, 0.02, 3.5)))
    c.key(72, ease='smooth', **dict(r, hips=(0.0, 0.04, 0.0), hips_rot=(-1, 0, 0), **spread(5.0, 3.0), lashL=(1.9, 0.5, 3.9), lashR=(-1.9, 0.5, 3.9)))
    c.key(n, ease='smooth', **r)
    for k in CONTACTS:
        c.plant(k, 0, n)
    c.plant('lashL', out - 4, 56)
    c.plant('lashR', out - 4, 56)
    c.mark(loose=out)
    return c


def bog(sk, mod):
    move = GAME['moves']['yeb_bog']
    n, down = move['frames'], move['pool']['frame']
    b = carried(sk, mod)
    r = rest(b)
    c = Clip('yeb_bog', n, base=b)
    stab = (-1.0, 0.02, 4.6)
    c.key(0, **r)
    c.key(10, ease='smooth', **dict(r, hips=(0.0, 0.04, -0.03), hips_rot=(-3, -4, 2), crown=(-1, -2, 0), lashR=(-1.5, 1.0, 4.4), lashL=(1.8, 0.3, 3.7)))
    c.key(16, ease='linear', **dict(r, hips=(0.0, 0.08, -0.05), hips_rot=(-5, -6, 3), crown=(-3, -3, 0), lashR=(-1.4, 3.2, 4.4), lashL=(2.0, 0.25, 3.8)))
    c.key(down - 7, ease='in', **dict(r, hips=(0.0, 0.12, -0.08), hips_rot=(-8, -8, 4), core=(-4, -4, 0), crown=(-5, -3, 0), **spread(8.0, 5.0),
                                       scale_cleft=ONE * 1.15, lashR=(-1.3, 3.7, 4.3), lashL=(2.15, 0.2, 4.0)))  # raised and cocked
    c.key(down, ease='out', **dict(r, hips=(0.0, -0.1, 0.12), hips_rot=(8, -6, -2), core=(6, -3, 0), crown=(5, 0, 0), **spread(-6.0, -4.0),
                                    scale_cleft=ONE * 0.9, lashR=stab, lashL=(2.1, 0.25, 4.0)))  # driven down into the ground
    c.key(46, ease='smooth', **dict(r, hips=(0.0, -0.06, 0.06), hips_rot=(5, -5, 0), core=(3, -2, 0), crown=(3, 0, 0), **spread(-3.0, -2.0),
                                     lashR=stab, lashL=(2.05, 0.25, 3.95)))  # held, the pod pulling on it
    c.key(52, ease='in', **dict(r, hips=(0.0, 0.04, 0.0), hips_rot=(-2, -2, 0), **spread(2.0, 1.0), lashR=(-1.3, 1.4, 4.3)))  # torn out
    c.key(62, ease='smooth', **dict(r, hips_rot=(1, 0, 0), lashR=(-1.45, 0.6, 3.95)))
    c.key(n, ease='smooth', **r)
    for k in CONTACTS:
        c.plant(k, 0, n)
    c.plant('lashR', down, 46)
    c.layer(lambda f, ch: ch.__setitem__('way_lashR', -1.0))  # (raised round its inner side, clear of the right plate's front)
    return c


def flames(sk, mod):
    move = GAME['moves']['yeb_flames']
    n, hit = move['frames'], move['marks']['frame']
    b = carried(sk, mod)
    r = rest(b)
    c = Clip('yeb_flames', n, base=b)
    out = {k: np.asarray(b[k], float) + np.append(np.asarray(b[k], float)[[0]], [0.0, np.asarray(b[k], float)[2]]) * 0.2 for k in CONTACTS}
    for k in CONTACTS:
        out[k][1] = float(b[k][1])
    steps = {'foreL': (4, 14, 78, 88), 'foreR': (8, 18, 74, 84), 'footL': (12, 22, 70, 80), 'footR': (16, 26, 66, 76)}

    def claw(k, f):
        home, wide = np.asarray(b[k], float), out[k]
        a0, a1, z0, z1 = steps[k]
        t = smooth(a0, a1, f) - smooth(z0, z1, f)
        lift = 0.35 * (np.sin(np.pi * smooth(a0, a1, f)) + np.sin(np.pi * smooth(z0, z1, f)))
        return home + (wide - home) * t + [0.0, lift, 0.0]
    c.key(0, **r)
    c.key(20, ease='smooth', **dict(r, hips=(0.0, 0.1, 0.0), hips_rot=(-4, 0, 0), **spread(4.0, 2.0), lashL=(1.8, 0.9, 3.6), lashR=(-1.8, 0.9, 3.6)))
    c.key(hit - 8, ease='in', **dict(r, hips=(0.0, 0.14, -0.03), hips_rot=(-7, 0, 0), crown=(-5, 0, 0), **spread(10.0, 6.0), scale_cleft=ONE * 1.2,
                                      lashL=(1.9, 1.7, 4.0), lashR=(-1.9, 1.7, 4.0)))  # risen over its stepped supports
    c.key(hit, ease='out', **dict(r, hips=(0.0, -0.45, 0.02), hips_rot=(5, 0, 0), core=(4, 0, 0), crown=(5, 0, 0), **spread(20.0, 16.0),
                                   scale_cleft=ONE * 1.4, crestL=(8, 0, 6), crestR=(8, 0, -6), lashL=(2.0, 0.03, 3.5), lashR=(-2.0, 0.03, 3.5)))  # dropped: the lines open
    c.key(50, ease='smooth', **dict(r, hips=(0.0, -0.4, 0.0), hips_rot=(3, 0, 0), core=(2, 0, 0), crown=(3, 0, 0), **spread(16.0, 12.0),
                                     scale_cleft=ONE * 1.25, lashL=(2.0, 0.03, 3.5), lashR=(-2.0, 0.03, 3.5)))
    c.key(64, ease='smooth', **dict(r, hips=(0.0, -0.25, 0.0), hips_rot=(1, 0, 0), **spread(8.0, 5.0), lashL=(1.8, 0.6, 3.7), lashR=(-1.8, 0.6, 3.7)))
    c.key(80, ease='smooth', **dict(r, hips=(0.0, -0.06, 0.0), **spread(2.0, 1.0)))
    c.key(n, ease='smooth', **r)

    def feet(f, ch):
        for k in CONTACTS:
            ch[k] = claw(k, f)
    c.layer(feet)
    for k, (a0, a1, z0, z1) in steps.items():
        c.plant(k, 0, a0)
        c.plant(k, a1, z0)
        c.plant(k, z1, n)
    c.plant('lashL', hit, 50)
    c.plant('lashR', hit, 50)
    return c


def made():
    return (tendrils, veil, grope, ichor, embers, bog, flames)
