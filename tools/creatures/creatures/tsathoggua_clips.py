"""
Tsathoggua's clips (docs/creature_models/tsathoggua.md). The tales give a seated toad-idol and a slothful god; the sheet asks for one
wet, quick organ in a very slow body: at rest a breath fills one cheek before the other, followed by a late blink; the hind legs pull
the bulk forward in short surges; the turn is a pair of clumsy hand placements, both palms down before the belly settles. Its blows are
tsathoggua_blows.py, its stagger and its fall tsathoggua_fall.py. At half its health the forefeet part as the hall darkens (`phase`); at a
fifth it draws itself high on its haunches (`phase@2`: the act of its third phase, data/modelStages.ts); `arrive` is its cutscene's
waking. All of the staging is invented to fit, and listed in the sheet.

Channels are jointed.py's: `handL` and `handR` are the wrists, `footL` and `footR` the ankles; the carried pose is the module's base. The
cheeks, the throat and the belly swell (`scale_<bone>`); the lids close by their turn.
"""

from __future__ import annotations

import json
import os
from math import cos, pi, sin, tau

import numpy as np

from keykit import Clip
from rig import between, qmat, qrot

HERE = os.path.dirname(os.path.abspath(__file__))
GAME = json.load(open(os.path.join(os.path.dirname(HERE), 'build', 'game.json')))['tsathoggua']
CONTACTS = ('handL', 'handR', 'footL', 'footR')
TRUNK = ('hips', 'hips_rot', 'spine', 'chest', 'head', 'jaw', 'throat', 'belly', 'lidL', 'lidR', 'cheekL', 'cheekR')
SWELL = ('scale_cheekL', 'scale_cheekR', 'scale_throat', 'scale_belly')
SHUT = 34.0  # degrees: a lid closed over its eye


def hermite(s, p0, p1, m0, m1):
    s2, s3 = s * s, s * s * s
    return (2 * s3 - 3 * s2 + 1) * p0 + (s3 - 2 * s2 + s) * m0 + (-2 * s3 + 3 * s2) * p1 + (s3 - s2) * m1


def step(u, duty, half, lift):
    """A foot through one cycle at phase u: planted for `duty` of it, carried back `2 * half` by the ground, then swung forward: (along,
    up, how far through its swing)."""
    u %= 1.0
    if u < duty:
        return half - 2 * half * u / duty, 0.0, 0.0
    s = (u - duty) / (1 - duty)
    speed = max(-2 * half / duty * (1 - duty), -2 * half)
    return hermite(s, -half, half, speed, speed), lift * sin(pi * s) ** 1.2, s


def yxz(q):
    """A turn as the game's euler degrees (rig.euler's order)."""
    m = qmat(q)
    return (float(np.degrees(np.arcsin(np.clip(-m[1, 2], -1, 1)))), float(np.degrees(np.arctan2(m[0, 2], m[2, 2]))),
            float(np.degrees(np.arctan2(m[1, 0], m[1, 1]))))


def rest(b):
    """Every channel its clips key, as it is carried: a clip's first key and its last."""
    import tsathoggua_tongue as tongue
    out = {k: (0.0, 0.0, 0.0) for k in TRUNK}
    for limb in CONTACTS:
        out[limb] = b[limb]
        out[limb + '_rot'] = (0.0, 0.0, 0.0)
    for s in 'LR':
        out['scap' + s] = (0.0, 0.0, 0.0)
    for n in tongue.NAMES:
        out[n] = (0.0, 0.0, 0.0)
    out = {k: np.asarray(v, float) for k, v in out.items()}
    for k in SWELL:
        out[k] = np.array([1.0, 1.0, 1.0])
    return out


def tongue_out(sk, way, share=1.0, sweep=0.0):
    """The tongue's turns that lay it straight along `way` (in the jaw's frame), `share` of the way from its stowed spiral; `sweep`
    degrees of yaw on its root besides."""
    import tsathoggua_tongue as tongue
    j = tongue.joints()
    dirs = [(j[i + 1] - j[i]) / np.linalg.norm(j[i + 1] - j[i]) for i in range(tongue.N)]
    out = {}
    q = between(dirs[0], np.asarray(way, float))
    x, y, z = yxz(q)
    out[tongue.NAMES[0]] = np.array([x, y + sweep, z]) * share
    for i in range(1, tongue.N):
        h0, h1 = np.arctan2(dirs[i - 1][0], dirs[i - 1][2]), np.arctan2(dirs[i][0], dirs[i][2])
        turn = np.degrees((h0 - h1 + pi) % tau - pi)
        out[tongue.NAMES[i]] = np.array([0.0, turn, 0.0]) * share
    return out


def idle(sk, mod):
    """Seated and drowsing: a breath fills the left cheek, then the right, and lets them down; the throat pulses under the chin; once a
    loop a late, heavy blink, the right lid a beat behind the left; the belly rises and settles with each breath."""
    n = 240
    b = mod.base(sk)
    c = Clip('idle', n, loop=True, base=b)

    def life(f, ch):
        u = f / n
        a = tau * u
        breath = 0.5 - 0.5 * cos(a * 2)
        left = max(0.0, sin(pi * ((u * 2) % 1.0) / 0.55)) if (u * 2) % 1.0 < 0.55 else 0.0
        right = max(0.0, sin(pi * (((u * 2) % 1.0) - 0.15) / 0.55)) if 0.15 < (u * 2) % 1.0 < 0.7 else 0.0
        ch.add('hips', (0.0, 0.015 * breath, 0.0))
        ch.add('chest', (-1.0 * breath, 0.0, 0.0))
        ch.add('head', (-1.2 * breath + 0.8 * sin(a), 0.6 * sin(a), 0.0))
        ch['scale_cheekL'] = np.full(3, 1.0 + 0.22 * left)
        ch['scale_cheekR'] = np.full(3, 1.0 + 0.22 * right)
        ch['scale_throat'] = np.full(3, 1.0 + 0.05 * sin(tau * 6 * u) ** 2)
        ch['scale_belly'] = np.array([1.0 + 0.02 * breath, 1.0 + 0.03 * breath, 1.0 + 0.03 * breath])
        for s, lag in (('L', 0.0), ('R', 0.02)):
            v = (u - 0.72 - lag) / 0.07
            blink = sin(pi * v) if 0.0 < v < 1.0 else 0.0
            ch.add('lid' + s, (SHUT * blink, 0.0, 0.0))
    c.layer(life)
    for limb in CONTACTS:
        c.plant(limb, 0, n)
    return c


def gait(name, frames, stride, duty, phases, lifts, surge):
    """The forefeet step one and then the other; the hind legs push together and the bulk is pulled forward in a short surge after
    them (`surge` metres of it), the belly dragged."""
    def make(sk, mod):
        b = mod.base(sk)
        c = Clip(name, frames, loop=True, stride=stride, base=b)

        def limbs(f, ch):
            u = f / frames
            for limb, ph in phases.items():
                d = duty[limb[:4]]
                dz, dy, sw = step(u - ph, d, stride * d / 2, lifts[limb[:4]])
                ch[limb] = np.asarray(b[limb], float) + [0.0, dy, dz]
                ch[limb + '_rot'] = ((-30.0 if limb.startswith('hand') else 25.0) * sin(pi * sw), 0.0, 0.0)
            push = (u - phases['footL']) % 1.0
            pull = sin(pi * min(1.0, push / 0.4)) if push < 0.4 else 0.0
            ch.add('hips', (0.0, 0.04 * pull, surge * (pull - 0.5)))
            ch.add('hips_rot', (-3.0 * pull, 2.0 * sin(tau * u), 0.0))
            ch.add('chest', (2.0 * pull, -2.0 * sin(tau * u), 0.0))
            ch.add('head', (-2.0 * pull, 1.5 * sin(tau * u), 0.0))
            ch['scale_belly'] = np.array([1.0 + 0.04 * (1 - pull), 1.0 - 0.04 * (1 - pull), 1.0])
        c.layer(limbs)
        marks = {}
        for limb, ph in phases.items():
            start = ph * frames
            a, z = int(np.ceil(start)) + 1, int(np.floor(start + duty[limb[:4]] * frames)) - 1
            if z > a:
                c.plant(limb, a, z)
            marks[limb] = int(round(start)) % frames
        c.mark(**marks)
        return c
    return make


walk = gait('walk', 80, 1.1, {'hand': 0.7, 'foot': 0.62}, {'handL': 0.0, 'handR': 0.5, 'footL': 0.72, 'footR': 0.74},
            {'hand': 0.22, 'foot': 0.1}, 0.14)
run = gait('run', 44, 1.5, {'hand': 0.58, 'foot': 0.5}, {'handL': 0.0, 'handR': 0.3, 'footL': 0.62, 'footR': 0.64},
           {'hand': 0.3, 'foot': 0.14}, 0.22)


def turn(sk, mod):
    """Round on the spot to its left: the left palm set down round, then the right (both down before the belly settles), the hind legs
    shuffled after; a cycle turns it 0.36 rad; the game runs it backward for a turn to the right."""
    frames, angle = 72, 0.36
    b = mod.base(sk)
    c = Clip('turn', frames, loop=True, stride=angle, base=b)
    phases = {'handL': 0.0, 'handR': 0.22, 'footR': 0.5, 'footL': 0.62}
    duty = 0.68

    def limbs(f, ch):
        u = f / frames
        for limb, ph in phases.items():
            ang, dy, sw = step(u - ph, duty, angle * duty / 2, 1.0)
            p = np.asarray(b[limb], float)
            q = np.array([p[0] * cos(ang) + p[2] * sin(ang), p[1], -p[0] * sin(ang) + p[2] * cos(ang)])  # the ground turns under it
            lift = 0.2 if limb.startswith('hand') else 0.08
            ch[limb] = q + [0.0, lift * dy, 0.0]
            ch[limb + '_rot'] = ((-26.0 if limb.startswith('hand') else 20.0) * sin(pi * sw), np.degrees(ang), 0.0)
        a = tau * u
        settle = max(0.0, sin(pi * (u - 0.4) / 0.3)) if 0.4 < u < 0.7 else 0.0  # the belly settles once both palms are down
        ch.add('hips', (0.0, 0.03 * sin(a) - 0.03 * settle, 0.0))
        ch.add('hips_rot', (0.0, 2.0 * sin(a), -2.0 * sin(a)))
        ch.add('head', (0.0, 6.0, 0.0))  # it looks where it turns
        ch['scale_belly'] = np.array([1.0 + 0.05 * settle, 1.0 - 0.05 * settle, 1.0])
    c.layer(limbs)
    c.mark(**{limb: int(round(ph * frames)) % frames for limb, ph in phases.items()})
    return c


def _flinch(name, frames, peak, **at_peak):
    """A wound's flinch from one side: out of the carried pose to `at_peak` by frame `peak` and back, the feet kept where they stand,
    both lids squeezed shut."""
    at_peak = dict(at_peak, lidL=(SHUT, 0, 0), lidR=(SHUT, 0, 0))

    def make(sk, mod):
        c = Clip(name, frames, base=mod.base(sk))
        at = lambda k, share: np.asarray(c.base.get(k, 0.0), float) + share * np.asarray(at_peak[k], float)  # noqa: E731
        c.key(0, **{k: at(k, 0.0) for k in at_peak})
        c.key(peak, ease='out', **{k: at(k, 1.0) for k in at_peak})
        c.key(int(peak + (frames - peak) * 0.45), ease='smooth', **{k: at(k, -0.15) for k in at_peak})
        c.key(frames, ease='smooth', **{k: at(k, 0.0) for k in at_peak})
        for limb in CONTACTS:
            c.plant(limb, 0, frames)
        return c
    return make


hurt_front = _flinch('hurt_front', 30, 7, hips=(0.0, 0.0, -0.08), hips_rot=(-3, 0, 0), chest=(-4, 0, 0), head=(-10, 0, 2), jaw=(8, 0, 0))
hurt_back = _flinch('hurt_back', 30, 7, hips=(0.0, -0.03, 0.08), hips_rot=(3, 0, 0), chest=(3, 0, 0), head=(5, 0, 0), jaw=(5, 0, 0))
hurt_left = _flinch('hurt_left', 30, 7, hips=(-0.08, -0.02, 0.0), hips_rot=(0, -3, -3), chest=(0, -4, -2), head=(-4, -10, -4), jaw=(6, 0, 0))
hurt_right = _flinch('hurt_right', 30, 7, hips=(0.08, -0.02, 0.0), hips_rot=(0, 3, 3), chest=(0, 4, 2), head=(-4, 10, 4), jaw=(6, 0, 0))


def act(name, frames, poses, sk, mod):
    """An act of its own, out of the carried pose and back: `poses` [(frame, ease, {channel: value})], each over the carried pose."""
    b = mod.base(sk)
    r = rest(b)
    c = Clip(name, frames, base=b)
    c.key(0, **r)
    for f, ease, keys in poses:
        c.key(f, ease=ease, **dict(r, **keys))
    c.key(frames, ease='smooth', **r)
    return c


def phase(sk, mod):
    """Half its health gone: the forefeet part, one and then the other set wide on the ground as the hall darkens, the head sunk low
    between them and the mouth a crack open (the Spawn rise from the dark: the game's), then drawn in again."""
    r = rest(mod.base(sk))
    hl, hr = r['handL'], r['handR']
    wide = {'handL': hl + [0.35, 0.0, 0.15], 'handR': hr + [-0.35, 0.0, 0.15]}
    low = dict(hips=(0.0, -0.18, 0.08), hips_rot=(6, 0, 0), chest=(6, 0, 0), head=(4, 0, 0), jaw=(7, 0, 0), lidL=(14, 0, 0), lidR=(14, 0, 0),
               scale_belly=np.array([1.08, 0.94, 1.04]), **wide)
    up = lambda limb, h: {limb: r[limb] + [0.18 if limb == 'handL' else -0.18, h, 0.08]}  # noqa: E731
    c = act('phase', 110, [
        (14, 'smooth', dict(up('handL', 0.3), hips=(0.0, 0.03, 0.0), handL_rot=(-30, 0, 0))),
        (26, 'in', dict(handL=wide['handL'], hips=(0.0, -0.04, 0.0))),
        (38, 'smooth', dict(handL=wide['handL'], **up('handR', 0.3), handR_rot=(-30, 0, 0), hips=(0.0, 0.0, 0.0))),
        (50, 'in', dict(low, scale_belly=np.array([1.0, 1.0, 1.0]))),
        (70, 'smooth', low),
        (92, 'smooth', dict(low, hips=(0.0, -0.08, 0.04), jaw=(2, 0, 0), lidL=(8, 0, 0), lidR=(8, 0, 0))),
    ], sk, mod)
    c.plant('footL', 0, 110)
    c.plant('footR', 0, 110)
    c.plant('handL', 26, 92)
    c.plant('handR', 50, 92)
    return c


def phase_high(sk, mod):
    """A fifth of its health left: the haunches push and the whole bulk is drawn up high on them, the trunk reared back over the
    folded hind legs, the forefeet lifted off the ground and hanging, the head raised and both lids wide for once, the throat
    swelling; it holds there and lets itself down again onto its forefeet."""
    r = rest(mod.base(sk))
    hl, hr = r['handL'], r['handR']
    high = dict(hips=(0.0, 0.42, -0.12), hips_rot=(-14, 0, 0), spine=(-4, 0, 0), chest=(-2, 0, 0), head=(-4, 0, 0), jaw=(10, 0, 0),
                lidL=(-6, 0, 0), lidR=(-6, 0, 0), scale_throat=np.array([1.18, 1.18, 1.18]), scale_belly=np.array([0.96, 1.08, 0.96]),
                handL=hl + [0.04, 0.8, -0.34], handR=hr + [-0.04, 0.8, -0.34], handL_rot=(-40, 0, 0), handR_rot=(-40, 0, 0))
    rising = dict(high, hips=(0.0, 0.2, -0.06), hips_rot=(-7, 0, 0), jaw=(4, 0, 0), lidL=(2, 0, 0), lidR=(2, 0, 0),
                  handL=hl + [0.02, 0.36, -0.2], handR=hr + [-0.02, 0.36, -0.2], handL_rot=(-20, 0, 0), handR_rot=(-20, 0, 0))
    c = act('phase@2', 120, [
        (30, 'smooth', rising),
        (56, 'smooth', high),
        (84, 'smooth', dict(high, jaw=(16, 0, 0), scale_throat=np.array([1.26, 1.26, 1.26]))),
        (104, 'in', dict(hips=(0.0, 0.04, 0.0), hips_rot=(-2, 0, 0), lidL=(6, 0, 0), lidR=(6, 0, 0))),
    ], sk, mod)
    c.plant('footL', 0, 120)
    c.plant('footR', 0, 120)
    c.plant('handL', 105, 120)
    c.plant('handR', 105, 120)
    return c


def arrive(sk, mod):
    """Its waking (cutscenesBoss.ts `tsathoggua`, begun 0.2 s in): asleep in the dark, both lids down; the left lid rises as the
    picture clears, the right a long while after; the throat swells and gives on the groan (3.4 s in), the jaw slack; it settles."""
    asleep = dict(lidL=(SHUT, 0, 0), lidR=(SHUT, 0, 0), head=(4, 0, 0), hips=(0.0, -0.03, 0.0))
    c = act('arrive', 220, [
        (10, 'smooth', asleep),
        (40, 'smooth', asleep),
        (66, 'smooth', dict(asleep, lidL=(8, 0, 0), head=(1, 0, 0))),
        (110, 'smooth', dict(asleep, lidL=(6, 0, 0), head=(0, 0, 0))),
        (138, 'smooth', dict(lidL=(6, 0, 0), lidR=(10, 0, 0))),
        (180, 'smooth', dict(lidL=(6, 0, 0), lidR=(8, 0, 0), jaw=(4, 0, 0), scale_throat=np.array([1.22, 1.22, 1.22]))),
        (196, 'out', dict(lidL=(12, 0, 0), lidR=(14, 0, 0), jaw=(12, 0, 0), chest=(2, 0, 0), scale_throat=np.array([0.92, 0.92, 0.92]))),
    ], sk, mod)
    c.mark(cry=192)
    for limb in CONTACTS:
        c.plant(limb, 0, 220)
    return c


def speak(sk, mod):
    """Its words (speechBosses.ts `tsathoggua`), laid over what it plays: a loop of three slow words, each a swelling of the throat
    before the jaw drops on it and the cheeks fill and give, the head tipped up a little on each and the lids half down, sleepy even as
    it speaks. Nothing of it moves a foot."""
    n = 72
    c = Clip('speak', n, loop=True, base=mod.base(sk))

    def word(f):
        k = f / n
        return max(0.0, sin(tau * k * 3.0)) ** 0.8

    def mouth(f, ch):
        open_ = word(f)
        swell = word(f + 4)
        ch.add('jaw', (14.0 * open_, 0.0, 0.0))
        ch.add('head', (-4.0 * open_, 1.5 * sin(tau * f / n), 0.0))
        ch.add('chest', (-1.0 * open_, 0.0, 0.0))
        ch['scale_throat'] = np.full(3, 1.0 + 0.14 * swell)
        ch['scale_cheekL'] = np.full(3, 1.0 + 0.08 * open_)
        ch['scale_cheekR'] = np.full(3, 1.0 + 0.08 * open_)
        for s in 'LR':
            ch.add('lid' + s, (10.0 * open_, 0.0, 0.0))
    c.layer(mouth)
    for limb in CONTACTS:
        c.plant(limb, 0, n)
    return c


def clips(sk, mod):
    import tsathoggua_blows as blows
    import tsathoggua_fall as fall
    import tsathoggua_twitch as twitch
    carried = [idle(sk, mod), walk(sk, mod), run(sk, mod), turn(sk, mod)]
    carried += [make(sk, mod) for make in (hurt_front, hurt_back, hurt_left, hurt_right)]
    acts = [phase(sk, mod), phase_high(sk, mod), arrive(sk, mod), speak(sk, mod)]
    return twitch.twitched(carried + acts + [make(sk, mod) for make in (*fall.made(), *blows.made())])
