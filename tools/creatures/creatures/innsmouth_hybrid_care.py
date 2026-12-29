"""
What the Innsmouth man does on the North Wharf at night (2026-12-29; docs/IN_YOUR_CARE.md 4.3; data/careFoes.ts), where he has not come to strike anybody:

    hybrid_take_hold   he looks at the sleeper, and at nobody else; tilts his head; bends, takes him by the ankle and lifts it; it is torn out of his hand
    hybrid_haul        backward, bent, a heel in both hands, a shambling step at a time (over the 60 frames 0.7 m, data/careNight.ts `hauled`)
    hybrid_heave       the same where he does not come away: his whole weight laid back, let go, and laid back again, the feet where they are
    hybrid_hat         he has had enough: the cap is on the planks before him; he looks at it, stoops for it, knocks it on his thigh, puts it on, sets it straight

No blow is in any of them. The places where he holds a heel are data/careMotion.ts's (CARE_TAKES, CARE_HEELS, CARE_HEAVE): the other body is posed on the same numbers
(render/careActs/zadok.ts), and tests/careActs.test.ts holds both to them. The cap comes off by a morph of the model's (`bare`); the one on the planks and in his hand is drawn by
render/careActs/hats.ts, which reads its way from where this file's hand is. Made with `python3 -I tools/creatures/reclip.py innsmouth_hybrid --clips ...`.
"""

from __future__ import annotations

from math import pi, sin, tau

import numpy as np

import biped_gait as gaitkit
from biped_blow import held, place
from keykit import Clip

TAKES = {60: (-0.13, 0.17, 0.62), 72: (-0.12, 0.1, 0.64), 86: (-0.15, 0.44, 0.45), 92: (-0.16, 0.52, 0.42)}  # data/careMotion.ts CARE_TAKES: frame, and where the ankle in his right hand is: to his left, up, ahead
HEELS = (0.62, 0.44)  # CARE_HEELS: up, ahead
HEAVE = (0.6, 0.28, 0.1)  # CARE_HEAVE: up, ahead, and how far he draws it to him
BOTH = 0.092  # each hand from the middle of a heel that he has in both


def rest(b):
    return {k: np.asarray(v, float) for k, v in dict(held(b), lantern=(0, 0, 0)).items()}


def hybrid_take_hold(sk, mod):
    f = 100
    b = mod.base(sk, hang=False)
    r = rest(b)
    c = Clip('hybrid_take_hold', f, base=b)
    c.key(0, **r)
    looks = dict(r, hips=(0.0, -0.02, 0.02), hips_rot=(6, 0, 0), spine=(4, 0, 0), chest=(8, -8, 0), neck=(8, -4, 0), head=(14, -4, 0), jaw=(4, 0, 0),
                 handL=np.array([0.3, 1.02, 0.42]), elbowL=(0.8, -0.3, -0.5), lantern=(-6, 0, 0))
    c.key(16, ease='smooth', head=(12, -2, 0), neck=(7, -2, 0))  # the head first, then the lantern over him
    c.key(26, ease='smooth', **looks)
    c.key(40, ease='smooth', **dict(looks, head=(15, -10, 9), neck=(8, -6, 4), jaw=(8, 0, 0), handL=np.array([0.29, 1.0, 0.45]), lantern=(4, 0, 2)))
    down = dict(r, hips=(0.0, -0.3, -0.14), hips_rot=(44, 0, 0), spine=(14, 0, 0), chest=(14, 6, 0), neck=(-6, 0, 0), head=(-10, -4, 4), jaw=(8, 0, 0),
                handL=np.array([0.42, 0.62, 0.36]), elbowL=(0.9, 0.0, -0.5), elbowR=(-0.8, 0.2, -0.5), curlR=(12.0,), thumbR=(0.0,), lantern=(8, 0, 0))
    before = place(mod, sk, down, 'R', 'palmR', TAKES[60], lean=0.25, within=0.02, rounds=8)
    c.key(60, ease='smooth', **before)
    grips = place(mod, sk, dict(down, hips=(0.0, -0.36, -0.12), hips_rot=(48, 0, 0)), 'R', 'palmR', TAKES[72], lean=0.25, within=0.02, rounds=8)
    c.key(70, ease='smooth', **dict(grips, curlR=(20.0,)))
    c.key(73, ease='linear', **dict(grips, curlR=(78.0,), thumbR=(34.0,)))
    up = dict(down, hips=(0.0, -0.12, -0.12), hips_rot=(24, 0, 0), spine=(8, 0, 0), chest=(8, 2, 0), neck=(2, 0, 0), head=(2, -6, -4), jaw=(14, 0, 0),
              handL=np.array([0.44, 0.8, 0.3]), lantern=(-10, 0, 0), curlR=(78.0,), thumbR=(34.0,))
    lifted = place(mod, sk, up, 'R', 'palmR', TAKES[86], lean=0.1, within=0.02, rounds=8)
    c.key(86, ease='smooth', **lifted)
    c.key(92, ease='smooth', **dict(place(mod, sk, dict(up, hips=(0.0, -0.08, -0.12), hips_rot=(18, 0, 0)), 'R', 'palmR', TAKES[92], lean=0.1, within=0.02, rounds=8), curlR=(60.0,)))  # it goes out of his hand
    c.key(f, ease='smooth', **r)
    for a in ('heelL', 'ballL', 'heelR', 'ballR'):
        c.plant(a, 0, f)
    c.mark(takes=72)
    return c


def _stoops(mod, sk, up, ahead, hips, bend):
    """Bent over whatever he has in both hands, one to either side of it."""
    r = rest(mod.base(sk, hang=False))
    keys = dict(r, hips=hips, hips_rot=(bend, 0, 0), spine=(8, 0, 0), chest=(10, 0, 0), neck=(-4, 0, 0), head=(-2, 0, 0), jaw=(10, 0, 0), elbowL=(0.9, -0.2, -0.4), elbowR=(-0.9, -0.2, -0.4),
                curlL=(62.0,), curlR=(74.0,), thumbL=(24.0,), thumbR=(30.0,), lantern=(0, 0, 0))
    for s, x in (('L', BOTH), ('R', -BOTH)):
        keys = place(mod, sk, keys, s, 'palm' + s, (x, up, ahead), rounds=9)
    return keys


def hybrid_haul(sk, mod):
    """Two steps back in the clip; the hands do not stir from the heels, and the body heaves over each foot that takes it."""
    f = 60
    keys = _stoops(mod, sk, HEELS[0], HEELS[1], (0.0, -0.15, -0.16), 26)
    b = mod.base(sk, hang=False)
    c = Clip('hybrid_haul', f, loop=True, stride=-0.7, base={**b, **keys})
    c.key(0, **keys)
    feet = {'L': gaitkit.Foot(0.0, 0.64, lift=0.06, strike=0, push=0, flat=0.16, rise=0.99, yaw=-14), 'R': gaitkit.Foot(0.5, 0.64, lift=0.07, strike=0, push=0, flat=0.16, rise=0.99, yaw=-12)}
    work = {s: gaitkit.Footwork(mod.J, s, np.asarray(b['foot' + s], float) + [0.0, 0.0, -0.14]) for s in feet}

    def steps(at, ch):
        u = at / f
        for s, foot in feet.items():
            ankle, rot, bend, _ = work[s].at(u, foot, -0.7)
            ch['foot' + s], ch['foot' + s + '_rot'], ch['toe' + s] = ankle, rot, (bend,)
        a = tau * u
        ch.add('hips', (0.02 * sin(a), 0.014 * sin(2 * a + 0.5), -0.02 * sin(2 * a)))
        ch.add('hips_rot', (3.0 * sin(2 * a + 0.7), 3.0 * sin(a), 3.0 * sin(a)))
        ch.add('chest', (2.0 * sin(2 * a + 0.2), -3.0 * sin(a), -2.0 * sin(a)))
        ch.add('head', (-3.0 * sin(2 * a), 7.0 * sin(a + 0.4), 2.0 * sin(a)))
        ch.add('jaw', (4.0 * sin(2 * a), 0, 0))
        ch.add('lantern', (9.0 * sin(2 * a + 0.8), 0.0, 6.0 * sin(a)))
    c.layer(steps)
    for s, foot in feet.items():
        start = foot.phase * f
        c.plant('heel' + s, int(start) + 2, int(start + foot.duty * f) - 2)
    c.mark(**{'foot' + s: int(round(foot.phase * f)) % f for s, foot in feet.items()})
    _hands_kept(c, mod, sk, lambda at: (HEELS[0], HEELS[1]))
    return c


def _hands_kept(c, mod, sk, where):
    """The hands where the heels are, whatever the body does above them: each frame's wrists moved by what the palms are off."""
    from biped_blow import point

    def layer(at, ch):
        up, ahead = where(at)
        for s, x in (('L', BOTH), ('R', -BOTH)):
            for _ in range(3):
                miss = np.array([x, up, ahead]) - point(mod, sk, dict(ch), 'palm' + s)
                ch['hand' + s] = np.asarray(ch['hand' + s], float) + miss
    c.layer(layer)


def hybrid_heave(sk, mod):
    """He does not come away: one foot set before the other, all his weight laid back on the heels in his hands, and let go again."""
    f = 102
    up, ahead, draws = HEAVE
    k = lambda at: 0.5 - 0.5 * np.cos(tau * (at % f / f) ** 0.8)  # sharply on, slowly off  # noqa: E731
    keys = _stoops(mod, sk, up, ahead, (0.0, -0.17, -0.22), 14)
    b = mod.base(sk, hang=False)
    keys['footL'], keys['footR'] = np.array([0.17, mod.J['ankle'][1], 0.08]), np.array([-0.17, mod.J['ankle'][1], -0.3])
    keys['footL_rot'], keys['footR_rot'] = (0.0, -12.0, 0.0), (0.0, 22.0, 0.0)
    c = Clip('hybrid_heave', f, loop=True, base={**b, **keys})
    c.key(0, **keys)

    def heaves(at, ch):
        p = k(at)
        late = k(at - 6)
        ch.add('hips', (0.012 * sin(tau * at / f), -0.07 * p, -0.08 * p))
        ch.add('hips_rot', (-13.0 * p, 3.0 * sin(tau * at / f), 0))
        ch.add('chest', (-7.0 * late, 0, 2.0 * sin(tau * at / f)))
        ch.add('neck', (-6.0 * late, 0, 0))
        ch.add('head', (-9.0 * late + 4.0 * p, 8.0 * sin(tau * at / f + 0.7), 5.0 * late))
        ch.add('jaw', (10.0 * late, 0, 0))
        ch.add('lantern', (-14.0 * sin(tau * at / f), 0, 5.0 * sin(2 * tau * at / f)))
    c.layer(heaves)
    _hands_kept(c, mod, sk, lambda at: (up, ahead - draws * k(at)))
    for a in ('heelL', 'ballL', 'heelR', 'ballR'):
        c.plant(a, 0, f)
    return c


CAP = (-0.2, 0.05, 0.56)  # data/careMotion.ts CARE_HATS.lies: where the cap lies on the planks
STRUCK = 14  # the frame it lies there


def hybrid_hat(sk, mod):
    f = 130
    b = mod.base(sk, hang=False)
    r = rest(b)
    c = Clip('hybrid_hat', f, base=b)
    c.key(0, **r)
    c.key(8, ease='out', head=(10, 14, 8), neck=(5, 6, 4), chest=(12, 6, 3), jaw=(14, 0, 0))  # it has gone from his head
    c.key(24, ease='smooth', **dict(r, head=(20, 8, 0), neck=(10, 4, 0), chest=(10, 4, 0), jaw=(5, 0, 0), handL=np.asarray(r['handL']) + [0.02, 0.06, 0.04]))
    c.key(32, ease='smooth', head=(21, 7, -3), neck=(10, 4, 0))
    down = dict(r, hips=(-0.02, -0.4, -0.12), hips_rot=(44, 0, 0), spine=(14, 0, 0), chest=(14, 8, 0), neck=(0, 0, 0), head=(2, 4, 0), handL=np.array([0.46, 0.66, 0.24]), elbowL=(0.9, 0.0, -0.5),
                elbowR=(-0.8, 0.2, -0.5), curlR=(10.0,), thumbR=(0.0,), lantern=(8, 0, 0))
    got = place(mod, sk, down, 'R', 'palmR', np.array(CAP) + [0.0, 0.05, 0.0], lean=0.2, within=0.02, rounds=8)
    c.key(52, ease='smooth', **got)
    c.key(57, ease='linear', **dict(got, curlR=(66.0,), thumbR=(30.0,)))
    turned = dict(r, hips=(0.0, -0.03, 0.0), hips_rot=(8, 0, 0), chest=(8, 2, 0), neck=(8, 2, 0), head=(12, -8, 0), curlR=(66.0,), thumbR=(30.0,), handR=np.array([-0.24, 1.0, 0.36]), elbowR=(-0.9, -0.3, -0.4))
    c.key(72, ease='smooth', **turned)
    for at, x in ((77, -0.06), (81, 0.05), (85, -0.06), (89, 0.0)):  # knocked against his thigh, twice: the planks are wet
        c.key(at, ease='smooth', handR=np.array([-0.29 - x, 0.86 + 0.6 * abs(x), 0.2 + 0.4 * x]), chest=(8 + 40 * x, 2, 0), head=(12, -8 + 30 * x, 0))
    on = dict(r, hips=(0.0, -0.01, 0.0), hips_rot=(2, 0, 0), chest=(2, 6, 2), neck=(14, 0, 0), head=(10, -6, -6), elbowR=(-0.9, 0.5, 0.1), curlR=(50.0,), thumbR=(24.0,))
    c.key(95, ease='smooth', handR=np.array([-0.46, 1.42, 0.4]), elbowR=(-0.9, 0.1, -0.1), chest=(4, 4, 1), neck=(11, 0, 0), head=(10, -6, -3))  # out and up, clear of the breast
    crown = place(mod, sk, on, 'R', 'palmR', (-0.055, 1.85, 0.25), rounds=8)
    c.key(103, ease='smooth', **crown)
    set_ = place(mod, sk, dict(on, head=(4, -4, -2), neck=(10, 0, 0)), 'R', 'palmR', (-0.066, 1.785, 0.33), rounds=8)
    c.key(109, ease='smooth', **set_)  # pulled down on it by the peak
    c.key(114, ease='smooth', **place(mod, sk, dict(on, head=(0, 2, 2), neck=(8, 0, 0)), 'R', 'palmR', (-0.15, 1.825, 0.335), rounds=8))
    c.key(120, ease='smooth', handR=np.array([-0.44, 1.36, 0.36]))
    c.key(f, ease='smooth', **r)
    c.key(1, morph_bare=(0.0,))
    c.key(2, ease='linear', morph_bare=(1.0,))
    c.key(105, ease='linear', morph_bare=(1.0,))
    c.key(106, ease='linear', morph_bare=(0.0,))
    for a in ('heelL', 'ballL', 'heelR', 'ballR'):
        c.plant(a, 0, f)
    c.mark(off=2, picks=57, on=106)
    return c


def made():
    return [hybrid_take_hold, hybrid_haul, hybrid_heave, hybrid_hat]
