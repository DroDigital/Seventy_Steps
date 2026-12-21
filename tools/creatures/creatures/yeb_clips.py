"""
Yeb's clips (docs/creature_models/yeb.md; its Reference synthesis). A black pod afloat over the ground, held up on four clawed supports
that reach down from its root, two long lashes beside them, a trunk and a skirt of whips hanging under it, two great plates on its
flanks over a red cleft with one eye. At rest it hangs and sways on its supports, the pod rising and settling on a slow uneven breath;
the plates part and close by a finger's breadth, the cleft swelling behind them, the crests twitching; one lash's claw searches the
ground ahead while the other is held. Walking, its supports step in two diagonal pairs (the left front with the right back, then the
others), each claw lifted, carried and set down while the pod glides on, leaning onto the pair that bears it; the turn plants the rear
pair and brings the front and the lashes round late. At half its health both plates fold down over the eye and the cleft (`phase`),
heard; `arrive` is its cutscene's (cutscenesDeep.ts `yeb`): lifted on the rumble at 0.1 s, the cleft opening on the bellow at 1.4 s, the
plates spread as the embers rise at 2.0 s. Its blows are yeb_blows.py, its stagger and death yeb_fall.py; its whips, its trunk and its
lashes' ripples move through every clip (yeb_writhe.py). All of the staging is invented to fit, and listed in the sheet.

Channels: `hips` and `hips_rot` the pod's place and turn; `core`, `crown`, `bulb`, `cleft`, the plates (`plateL`, `hookL`, ...) and the
crests by name; `foreL`, `foreR`, `footL`, `footR` the supports' claws, `lashL`, `lashR` the lashes' (model space, metres), and
`bow_<limb>` the way each bows. A plate opens by its yaw (out at its side: the left's +, the right's -); the cleft and the root swell
(`scale_<bone>`).
"""

from __future__ import annotations

import json
import os
from math import cos, pi, sin, tau

import numpy as np

from keykit import Clip

import yeb_limbs as limbs_of

HERE = os.path.dirname(os.path.abspath(__file__))
GAME = json.load(open(os.path.join(os.path.dirname(HERE), 'build', 'game.json')))['yeb']
CONTACTS = ('foreL', 'foreR', 'footL', 'footR')
LASHES = ('lashL', 'lashR')
OWN = ('hips', 'hips_rot', 'core', 'crown', 'bulb', 'cleft', 'plateL', 'hookL', 'plateR', 'hookR', 'crestL', 'crestTipL', 'crestR',
       'crestTipR')
SWELL = ('scale_cleft', 'scale_bulb')
ONE = np.array([1.0, 1.0, 1.0])
HELD = {'lashL': (1.5, 0.3, 3.9), 'lashR': (-1.5, 0.3, 3.9)}  # where each lash's claw is held at rest: laid out ahead, a little off the ground
LIMB = {'foreL': 'supFL', 'foreR': 'supFR', 'footL': 'supBL', 'footR': 'supBR', 'lashL': 'lashL', 'lashR': 'lashR'}


def hermite(s, p0, p1, m0, m1):
    s2, s3 = s * s, s * s * s
    return (2 * s3 - 3 * s2 + 1) * p0 + (s3 - 2 * s2 + s) * m0 + (-2 * s3 + 3 * s2) * p1 + (s3 - s2) * m1


def step(u, duty, half, lift):
    """A claw through one cycle at phase u: planted for `duty` of it, carried back `2 * half` by the ground, then swung forward: (along,
    up, how far through its swing)."""
    u %= 1.0
    if u < duty:
        return half - 2 * half * u / duty, 0.0, 0.0
    s = (u - duty) / (1 - duty)
    speed = max(-2 * half / duty * (1 - duty), -2 * half)
    return hermite(s, -half, half, speed, speed), lift * sin(pi * s) ** 1.2, s


def smooth(lo, hi, v):
    t = min(1.0, max(0.0, (v - lo) / (hi - lo))) if hi != lo else float(v >= hi)
    return t * t * (3 - 2 * t)


def bump(v, lo, hi):
    """Nought outside [lo, hi], up to one and down again inside it, eased."""
    return sin(pi * smooth(lo, hi, v)) if lo < v < hi else 0.0


OPEN = 6.0  # the most the pincers part, degrees: any wider and they swing back onto the front supports passing under them


def spread(high, low=None):
    """The plates' yaws: `high` degrees parted at the top (each plate out at its side), `low` at the pincers (the hooks against them),
    their opening eased off toward `OPEN`."""
    low = high * 0.5 if low is None else low
    low = OPEN * np.tanh(low / OPEN) if low > 0 else low
    return {'plateL': (0.0, high, 0.0), 'plateR': (0.0, -high, 0.0), 'hookL': (0.0, low - high, 0.0), 'hookR': (0.0, high - low, 0.0)}


def arched(lash, claw):
    """The way a lash bows toward `claw` (in the pod's own frame) as it is carried (yeb_limbs.lash_pole), from its rest root."""
    return limbs_of.lash_pole(lash, limbs_of.BY_NAME[lash]['joints'][0], claw)


def rest(b):
    """Every channel its clips key, as it is carried: a clip's first key and its last."""
    out = {k: (0.0, 0.0, 0.0) for k in OWN}
    for k in CONTACTS:
        out[k] = b[k]
    for k in LASHES:
        out[k] = HELD[k]
    out = {k: np.asarray(v, float) for k, v in out.items()}
    for k in SWELL:
        out[k] = ONE.copy()
    return out


def carried(sk, mod):
    """The carried pose as channels (the module's base with the lashes held)."""
    b = mod.base(sk)
    for k in LASHES:
        b[k] = np.asarray(HELD[k], float)
    return b


def _uneven(u):
    """The pod's breath at u through a loop: three pulses of their own sizes and lengths, each eased in and out (it loops)."""
    return 0.8 * bump(u, 0.02, 0.3) + 0.45 * bump(u, 0.37, 0.52) + 1.0 * bump(u, 0.6, 0.93)


def idle(sk, mod):
    """Afloat on its four supports: the pod rises and settles on three uneven breaths a loop, swaying over its claws, the root swinging
    under it a beat behind; the plates part by a finger's breadth on each breath, the cleft swelling after; the crests twitch; the left
    lash's claw searches the ground ahead (out, across and back), the right held, only stirring."""
    n = 300
    b = carried(sk, mod)
    c = Clip('idle', n, loop=True, base=b)

    def life(f, ch):
        u = f / n
        a = tau * u
        breath = _uneven(u)
        late = _uneven((u - 0.04) % 1.0)
        sway = sin(a)
        ch.add('hips', (0.05 * sway, 0.07 * breath - 0.02, 0.03 * sin(2 * a + 0.5)))
        ch.add('hips_rot', (-1.2 * breath, 2.0 * sin(a + 0.3), -1.5 * sway))
        ch.add('core', (0.8 * late, 1.2 * sin(a + 0.9), 1.0 * sway))
        ch.add('crown', (1.0 * sin(2 * a + 1.3), -1.5 * sin(a + 1.4), 0.0))
        ch.add('bulb', (2.5 * sin(a + 1.8), 0.0, -3.0 * sin(a + 2.0)))
        ch.update(spread(1.2 + 2.2 * late, 0.6 + 1.0 * late))
        ch['scale_cleft'] = np.array([1.0 + 0.08 * late, 1.0 + 0.02 * late, 1.0 + 0.06 * late])
        ch['scale_bulb'] = ONE * (1.0 + 0.04 * _uneven((u - 0.1) % 1.0))
        for s, sx, ph in (('L', 1.0, 0.0), ('R', -1.0, 1.7)):
            tw = bump((u + ph / tau) % 1.0, 0.55, 0.62) - 0.6 * bump((u + ph / tau) % 1.0, 0.62, 0.7)
            ch.add('crest' + s, (3.0 * tw, 0.0, sx * 2.0 * sin(a + ph)))
            ch.add('crestTip' + s, (2.0 * tw, 0.0, sx * 3.0 * sin(a + ph + 0.6)))
        search = (0.45 * sin(a) + 0.25 * sin(3 * a + 0.4), 0.18 + 0.12 * sin(2 * a + 1.0), 0.5 * sin(2 * a))  # the left claw searching
        ch['lashL'] = np.asarray(HELD['lashL'], float) + search
        ch['lashR'] = np.asarray(HELD['lashR'], float) + (0.08 * sin(a + 2.2), 0.05 * sin(2 * a + 0.3), 0.06 * sin(a + 1.1))
    c.layer(life)
    for k in CONTACTS:
        c.plant(k, 0, n)
    return c


def gait(name, frames, stride, duty, phases, lift, bob):
    """Each pair of supports (left front with right back, then right front with left back) lifted, carried forward and set down while
    the pod glides on over the other pair, leaning onto it and dipping as each claw takes it; the lashes swing with the step, the plates
    part on the effort."""
    def make(sk, mod):
        b = carried(sk, mod)
        c = Clip(name, frames, loop=True, stride=stride, base=b)

        def legs(f, ch):
            u = f / frames
            press = {}
            for k, ph in phases.items():
                dz, dy, sw = step(u - ph, duty, stride * duty / 2, lift)
                ch[k] = np.asarray(b[k], float) + [0.0, dy, dz]
                press[k] = bump((u - ph - (1 - duty)) % 1.0, 0.0, 0.3)  # (since it came down)
            left = press['foreL'] + press['footL'] - press['foreR'] - press['footR']
            sink = sum(press.values())
            a = tau * u
            ch.add('hips', (0.05 * left, -bob * sink + 0.03, 0.04 * sin(2 * a)))
            ch.add('hips_rot', (2.0 + 1.5 * sink, 2.0 * sin(a + 0.5), -2.5 * left))
            ch.add('core', (-1.0 * sink, -1.5 * sin(a + 0.9), 1.5 * left))
            ch.add('crown', (1.0 * sin(2 * a + 1.4), -1.2 * sin(a + 1.4), -1.0 * left))
            ch.add('bulb', (-5.0 + 3.0 * sin(2 * a + 1.9), 0.0, 4.0 * left))  # (the root trails the glide)
            ch.update(spread(2.0 + 1.5 * sink, 1.0 + 1.0 * sink))
            for s, sx, ph in (('L', 1.0, 0.0), ('R', -1.0, 0.5)):
                sw = sin(a + tau * ph)
                ch['lash' + s] = np.asarray(HELD['lash' + s], float) + [0.12 * sx * sw, 0.15 + 0.12 * sin(2 * a + tau * ph), -0.35 + 0.3 * sw]
        c.layer(legs)
        marks = {}
        for k, ph in phases.items():
            start = ph * frames
            a, z = int(np.ceil(start)) + 1, int(np.floor(start + duty * frames)) - 1
            if z > a:
                c.plant(k, a, z)
            marks[k] = int(round(start)) % frames
        c.mark(**marks)
        return c
    return make


walk = gait('walk', 96, 1.9, 0.66, {'foreL': 0.0, 'footR': 0.04, 'foreR': 0.5, 'footL': 0.54}, 0.42, 0.05)
run = gait('run', 60, 3.0, 0.56, {'foreL': 0.0, 'footR': 0.05, 'foreR': 0.5, 'footL': 0.55}, 0.45, 0.08)


def turn(sk, mod):
    """Round on the spot to its left: the rear pair planted while the front pair steps round first, then the rear pair one at a time,
    the lashes coming round late behind the front; the pod turns over them; a cycle turns it 0.36 rad; the game runs it backward for a
    turn to the right."""
    frames, angle = 108, 0.36
    b = carried(sk, mod)
    c = Clip('turn', frames, loop=True, stride=angle, base=b)
    phases = {'foreL': 0.0, 'foreR': 0.2, 'footR': 0.5, 'footL': 0.72}
    duty = 0.78

    def rotated(p, ang):
        p = np.asarray(p, float)
        return np.array([p[0] * cos(ang) + p[2] * sin(ang), p[1], -p[0] * sin(ang) + p[2] * cos(ang)])

    def legs(f, ch):
        u = f / frames
        lifted = {}
        for k, ph in phases.items():
            ang, dy, sw = step(u - ph, duty, angle * duty / 2, 1.0)
            ch[k] = rotated(b[k], ang) + [0.0, 0.38 * dy, 0.0]
            lifted[k] = bump((u - ph - duty) % 1.0, 0.0, 1 - duty)
        a = tau * u
        lean = (lifted['foreR'] - lifted['foreL']) * 0.06 + (lifted['footR'] - lifted['footL']) * 0.04
        ch.add('hips', (lean, 0.03 * sin(2 * a), 0.0))
        ch.add('hips_rot', (1.0 * (lifted['foreL'] + lifted['foreR']), 2.5 * sin(a), -3.0 * lean / 0.06))
        ch.add('core', (0.0, 3.0 * sin(a + 0.7), 1.5 * lean / 0.06))
        ch.add('crown', (1.0 * sin(2 * a), 5.0, 0.0))  # (it looks where it turns)
        ch.update(spread(1.5 + 1.5 * (lifted['foreL'] + lifted['foreR']), 1.0))
        for s, ph in (('L', 0.12), ('R', 0.32)):  # (each lash a beat behind the front support of its side)
            ang, dy, _ = step(u - ph, duty, angle * duty / 2, 1.0)
            ch['lash' + s] = rotated(HELD['lash' + s], ang) + [0.0, 0.25 * dy, 0.0]
    c.layer(legs)
    c.mark(**{k: int(round(ph * frames)) % frames for k, ph in phases.items()})
    return c


def _flinch(name, frames, peak, **at_peak):
    """A wound's flinch from one side: out of the carried pose to `at_peak` by frame `peak` and back past it a little, the claws kept
    where they stand, the plates clamped and the cleft drawn in, the lashes snatched in toward it."""
    at_peak = dict(at_peak, scale_cleft=ONE * 0.86)
    at_peak.update({k: v for k, v in spread(-2.5, -1.5).items() if k not in at_peak})

    def make(sk, mod):
        b = carried(sk, mod)
        c = Clip(name, frames, base=b)
        r = rest(b)
        at = lambda k, share: r.get(k, np.zeros(3)) + share * (np.asarray(at_peak[k], float) - (ONE if k.startswith('scale') else 0.0) - (r[k] if k in LASHES else 0.0))  # noqa: E731
        c.key(0, **{k: at(k, 0.0) for k in at_peak})
        c.key(peak, ease='out', **{k: at(k, 1.0) for k in at_peak})
        c.key(int(peak + (frames - peak) * 0.45), ease='smooth', **{k: at(k, -0.2) for k in at_peak})
        c.key(frames, ease='smooth', **{k: at(k, 0.0) for k in at_peak})
        for k in CONTACTS:
            c.plant(k, 0, frames)
        return c
    return make


hurt_front = _flinch('hurt_front', 34, 8, hips=(0.0, 0.04, -0.16), hips_rot=(-5, 0, 0), core=(-3, 0, 0), crown=(-5, 0, 2), bulb=(8, 0, 0),
                     lashL=(1.45, 0.8, 3.0), lashR=(-1.45, 0.8, 3.0))
hurt_back = _flinch('hurt_back', 34, 8, hips=(0.0, -0.03, 0.14), hips_rot=(5, 0, 0), core=(3, 0, 0), crown=(4, 0, 0), bulb=(-8, 0, 0),
                    lashL=(1.6, 0.45, 4.25), lashR=(-1.6, 0.45, 4.25))
hurt_left = _flinch('hurt_left', 34, 8, hips=(-0.14, 0.0, 0.0), hips_rot=(0, -3, -5), core=(0, -2, -3), crown=(-2, -5, -3), bulb=(0, 0, 8),
                    lashL=(1.25, 0.85, 3.1), lashR=(-1.8, 0.35, 3.85))
hurt_right = _flinch('hurt_right', 34, 8, hips=(0.14, 0.0, 0.0), hips_rot=(0, 3, 5), core=(0, 2, 3), crown=(-2, 5, 3), bulb=(0, 0, -8),
                     lashL=(1.8, 0.35, 3.85), lashR=(-1.25, 0.85, 3.1))


def act(name, frames, poses, sk, mod):
    """An act of its own, out of the carried pose and back: `poses` [(frame, ease, {channel: value})], each over the carried pose."""
    b = carried(sk, mod)
    r = rest(b)
    c = Clip(name, frames, base=b)
    c.key(0, **r)
    for f, ease, keys in poses:
        c.key(f, ease=ease, **dict(r, **keys))
    c.key(frames, ease='smooth', **r)
    return c


def phase(sk, mod):
    """Half its health gone: a shudder runs up the pod from the root, the supports' claws gripping; both plates fold down and in over the
    eye, the pincers crossing before the cleft, which shrinks behind them, the crests bowed; the lashes drawn in close; it holds folded,
    shuddering, then lifts and lets the plates part again only a little before the carried pose takes it back. Heard as it folds and as
    it opens (`snd_` markers: data/creatureFoley.ts). Nothing is wounded: no blood."""
    fold = dict(spread(-26.0, -14.0), cleft=(4, 0, 0), scale_cleft=ONE * 0.75, crestL=(8, 0, 6), crestR=(8, 0, -6),
                crestTipL=(6, 0, 4), crestTipR=(6, 0, -4), lashL=(1.35, 1.0, 2.9), lashR=(-1.35, 1.0, 2.9))
    c = act('phase', 130, [
        (10, 'smooth', dict(hips=(0.0, 0.08, 0.0), hips_rot=(-2, 0, 0), **spread(5.0, 3.0), scale_cleft=ONE * 1.12)),  # the breath before
        (24, 'in', dict(fold, hips=(0.0, -0.12, -0.05), hips_rot=(3, 0, 0), bulb=(6, 0, 0))),  # the root and the pod first...
        (32, 'out', dict(fold, hips=(0.0, -0.18, -0.06), hips_rot=(4, 2, 0), core=(4, -2, 0), crown=(5, 2, 0))),  # ...then the plates
        (60, 'smooth', dict(fold, hips=(0.0, -0.2, -0.06), core=(5, 2, 1), crown=(6, -2, 1))),
        (88, 'smooth', dict(fold, hips=(0.0, -0.16, -0.05), core=(4, -2, -1), crown=(5, 2, -1))),
        (106, 'smooth', dict(spread(-4.0, -2.0), hips=(0.0, -0.04, -0.02), scale_cleft=ONE * 0.94)),
    ], sk, mod)

    def shudder(f, ch):
        w = bump(f, 22, 100)
        ch.add('core', (1.2 * w * sin(tau * f / 7.0), 0.0, 0.8 * w * sin(tau * f / 9.0)))
        ch.add('crown', (0.0, 1.0 * w * sin(tau * f / 6.0), 0.0))
        ch.add('bulb', (2.0 * w * sin(tau * f / 5.0), 0.0, 1.5 * w * sin(tau * f / 8.0)))
    c.layer(shudder)
    for k in CONTACTS:
        c.plant(k, 0, 130)
    c.mark(snd_fold=22, snd_open=104)
    return c


def arrive(sk, mod):
    """Its arrival (cutscenesDeep.ts `yeb`, begun 0.1 s in): hung low over its gathered supports, the plates shut, the lashes curled in;
    on the rumble it lifts, the supports straightening under it; at 1.4 s the cleft opens on the bellow, the plates parting high; at
    2.0 s the plates spread wide as the embers rise, the lashes lifting; it settles."""
    low = dict(hips=(0.0, -0.45, 0.0), hips_rot=(5, 0, 0), core=(3, 0, 0), crown=(4, 0, 0), **spread(-4.0, -2.0), scale_cleft=ONE * 0.85,
               lashL=(1.4, 0.35, 3.5), lashR=(-1.4, 0.35, 3.5))
    c = act('arrive', 300, [
        (6, 'smooth', low),  # 0.1 s: the rumble
        (40, 'smooth', dict(low, hips=(0.0, -0.2, 0.0), hips_rot=(2, 0, 0))),
        (70, 'smooth', dict(low, hips=(0.0, 0.02, 0.0), hips_rot=(0, 0, 0), **spread(-1.0, -1.0))),
        (84, 'out', dict(hips=(0.0, 0.08, -0.04), hips_rot=(-4, 0, 0), core=(-3, 0, 0), crown=(-5, 0, 0), **spread(9.0, 3.0),
                         scale_cleft=ONE * 1.25, lashL=(1.5, 0.8, 3.3), lashR=(-1.5, 0.8, 3.3))),  # 1.4 s: the bellow
        (104, 'smooth', dict(hips=(0.0, 0.06, -0.03), hips_rot=(-3, 0, 0), crown=(-4, 0, 0), **spread(7.0, 3.0), scale_cleft=ONE * 1.18)),
        (120, 'out', dict(hips=(0.0, 0.12, 0.0), hips_rot=(-5, 0, 0), core=(-4, 0, 0), crown=(-6, 0, 0), **spread(16.0, 12.0),
                          scale_cleft=ONE * 1.2, lashL=(2.0, 1.9, 4.1), lashR=(-2.0, 1.9, 4.1))),  # 2.0 s: the embers rise
        (170, 'smooth', dict(hips=(0.0, 0.08, 0.0), hips_rot=(-3, 0, 0), **spread(10.0, 6.0), scale_cleft=ONE * 1.1,
                             lashL=(1.9, 1.0, 3.6), lashR=(-1.9, 1.0, 3.6))),
        (240, 'smooth', dict(hips=(0.0, 0.02, 0.0), **spread(3.0, 1.5))),
    ], sk, mod)
    c.mark(cry=84, snd_lift=6)
    for k in CONTACTS:
        c.plant(k, 0, 300)
    return c


def clips(sk, mod):
    import yeb_blows as blows
    import yeb_fall as fall
    import yeb_writhe as writhe
    out = [idle(sk, mod), walk(sk, mod), run(sk, mod), turn(sk, mod)]
    out += [make(sk, mod) for make in (hurt_front, hurt_back, hurt_left, hurt_right)]
    out += [phase(sk, mod), arrive(sk, mod)]
    return writhe.writhed(sk, out + [make(sk, mod) for make in (*fall.made(), *blows.made())])
