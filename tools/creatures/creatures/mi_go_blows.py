"""
The Mi-Go's blows (docs/creature_models/mi_go.md; their numbers data/foeMovesGreater.ts), each on its move's frames, what strikes inside
the game's hit sphere on every frame the simulation opens it (check.py). The nipper: it cocks its right nipper-limb out to its side, then
shears it across its front from its right to its left, the under-body turning with it. The seize: it rears on its hindmost legs, the
nipper-limbs spread wide, and they close together on the prey ahead, then hoist it a little, as if to bear it off alive. The clatter: the
middle pair lift and rake out one after the other, from its right across to its left; then, its chain, both nipper-limbs spread and clap
in together ahead. The spore: its back heaves, the right nipper reaches up to the fungoid ridges by its wing's root and plucks a pod, then
flings it overhand from before it. The buzz: it rears a little, half spreads its wings and its ellipsoid trembles, the feelers shaking,
while the drone lasts.
"""

from __future__ import annotations

import numpy as np

from biped_blow import centre, ease, point
from keykit import Clip

from mi_go_kit import GAME, SIDES, base, carried, contact, quiver, reach_to, reachable, wings

STAND = ('ML', 'MR', 'HL', 'HR')  # what it stands on while the nipper-limbs strike
HIND = ('HL', 'HR')


def _yaw(arc, share=0.35):
    """The under-body turned toward a blow's place round its arc (degrees, + its right): yaw + turns it to its left."""
    return -arc * share


def _out(*sides, up=0.2, back=-0.3, side=1.0):
    """The knee poles of raised legs: out to their side and a little back, so a limb lifted high bends the same way all through."""
    out = {}
    for name in sides:
        m = side if name[1] == 'L' else -side
        v = np.array([m, up, back])
        out['knee' + name] = v / np.linalg.norm(v)
    return out


def _unit(*v):
    v = np.array(v, float)
    return v / np.linalg.norm(v)


def _plant(c, f, sides, a=0, e=None):
    for side in sides:
        c.plant(contact(side), a, f if e is None else e)


def migo_nipper(sk, mod):
    m = GAME['moves']['migo_nipper']
    f, hit = m['frames'], m['hit']
    h0, h1 = hit['window']
    b = base(sk, mod)
    c = Clip('migo_nipper', f, base=b)
    rest = carried(b, 'kneeNR')
    c.key(0, **rest)
    cocked = dict(rest, hips=(0.0, 0.03, -0.03), hips_rot=(-4, _yaw(hit['arc'][0], 0.2), 4), head=(-4, -8, 0), **wings(spread=4, fold=8), **_out('NR'))
    cocked = reach_to(mod, sk, cocked, 'NR', 'nipperR', np.array([-0.78, 0.8, 0.36]))  # the right nipper-limb cocked out to its side, ahead of the middle leg: its tell
    c.key(12, ease='smooth', **cocked)
    c.key(h0 - 3, ease='smooth', **dict(cocked, hips=(0.0, 0.03, 0.0)))
    prev = cocked
    for fr in range(h0 - 1, h1 + 1):  # sheared across its front, carried through the sphere a frame at a time
        go = ease((fr - h0 + 1) / (h1 - h0 + 1))
        arc = hit['arc'][0] + (hit['arc'][1] - hit['arc'][0]) * go
        keys = dict(prev, hips=(0.0, 0.02, 0.08 * np.sin(np.pi * go)), hips_rot=(4, _yaw(arc, 0.35), 4 - 8 * go), head=(0, _yaw(arc, 0.2), 0))
        prev = reach_to(mod, sk, keys, 'NR', 'nipperR', centre(hit, max(fr, h0)))
        c.key(fr, ease='linear', **prev)
    c.key(h1 + 8, ease='smooth', **dict(prev, hips=(0.0, 0.01, 0.02), hips_rot=(2, _yaw(hit['arc'][1], 0.25), -2)))
    c.key(f, ease='smooth', **rest)
    _plant(c, f, [s for s in SIDES if s != 'NR'])
    c.mark(hit0=h0, hit1=h1, cry=h0 - 4)
    return c.layer(reachable(mod, sk))


def migo_seize(sk, mod):
    m = GAME['moves']['migo_seize']
    f, hit = m['frames'], m['hit']
    h0, h1 = hit['window']
    b = base(sk, mod)
    c = Clip('migo_seize', f, base=b)
    rest = carried(b, 'kneeNL', 'kneeNR', 'kneeML', 'kneeMR')
    c.key(0, **rest)
    c.key(4, ease='smooth', **rest)
    reared = dict(rest, hips=(0.0, 0.14, -0.04), hips_rot=(-16, 0, 0), head=(6, 0, 0), abdomen=(14, 0, 0), **wings(spread=14, fold=-6),
                  **_out('NL', 'NR', 'ML', 'MR'))
    for side in ('ML', 'MR'):  # the middle pair drawn up under it: it stands on the hindmost alone
        reared['foot' + side] = np.asarray(b['foot' + side], float) + [0.0, 0.18, 0.06]
    wide = dict(reared)
    for side, x in (('NL', 0.72), ('NR', -0.72)):  # both nippers spread wide: its tell
        wide = reach_to(mod, sk, wide, side, 'nipper' + side[1], np.array([x, 1.0, 0.45]))
    c.key(10, ease='smooth', **reared)
    c.key(22, ease='smooth', **wide)
    c.key(h0 - 7, ease='smooth', **dict(wide, hips=(0.0, 0.16, 0.0)))
    prev = dict(wide, hips=(0.0, 0.16, 0.0))
    spread = {side: point(mod, sk, prev, 'nipper' + side[1]) for side in ('NL', 'NR')}
    for fr in range(h0 - 6, h1 + 1):  # they close together on what is ahead of it, meeting as the window ends (its sphere is wide)
        go = ease((fr - h0 + 7) / (h1 - h0 + 7))
        keys = dict(prev, hips=(0.0, 0.16 - 0.01 * go, 0.1 * go), hips_rot=(-16 + 8 * go, 0, 0))
        for side, s in (('NL', 1.0), ('NR', -1.0)):
            shut = np.array([s * 0.1, hit['height'] - 0.05, 0.78])
            keys = reach_to(mod, sk, keys, side, 'nipper' + side[1], spread[side] + (shut - spread[side]) * go)
        prev = keys
        c.key(fr, ease='linear', **prev)
    hoist = dict(prev, hips=(0.0, 0.18, 0.04), hips_rot=(-18, 0, 0))
    for side in ('NL', 'NR'):
        hoist['foot' + side] = np.asarray(prev['foot' + side], float) + [0.0, 0.12, -0.12]
    c.key(h1 + 12, ease='smooth', **hoist)  # hoisted, as if to bear it off alive
    c.key(h1 + 26, ease='smooth', **dict(reared, hips=(0.0, 0.08, -0.02)))
    c.key(f - 4, ease='smooth', **rest)
    c.key(f, ease='smooth', **rest)
    _plant(c, f, HIND)
    _plant(c, f, ('ML', 'MR', 'NL', 'NR'), 0, 4)
    _plant(c, f, ('ML', 'MR', 'NL', 'NR'), f - 4, f)
    c.mark(hit0=h0, hit1=h1, cry=20)
    return c.layer(reachable(mod, sk))


def migo_clatter(sk, mod):
    m = GAME['moves']['migo_clatter']
    f, hit = m['frames'], m['hit']
    h0, h1 = hit['window']
    b = base(sk, mod)
    c = Clip('migo_clatter', f, base=b)
    rest = carried(b, 'kneeML', 'kneeMR')
    c.key(0, **rest)
    c.key(3, ease='smooth', **rest)
    lifted = dict(rest, hips=(0.0, 0.06, -0.03), hips_rot=(-6, _yaw(hit['arc'][0], 0.15), 0), **wings(spread=6, fold=6), **_out('ML', 'MR', up=1.0, side=0.3))
    lifted = reach_to(mod, sk, lifted, 'MR', 'footR', np.array([-0.78, 0.62, 0.12]))  # the middle pair lifted high: its tell
    lifted = reach_to(mod, sk, lifted, 'ML', 'footL', np.array([0.72, 0.6, 0.1]))
    c.key(12, ease='smooth', **lifted)
    c.key(h0 - 3, ease='smooth', **dict(lifted, hips=(0.0, 0.06, 0.0)))
    prev = lifted
    mid = (h0 + h1) // 2
    start_l = np.asarray(lifted['footML'], float)
    for fr in range(h0 - 1, h1 + 1):  # raked out from its right across to its left, the right limb then the left, which comes in behind it
        go = ease((fr - h0 + 1) / (h1 - h0 + 1))
        arc = hit['arc'][0] + (hit['arc'][1] - hit['arc'][0]) * go
        keys = dict(prev, hips=(0.0, 0.05, 0.08 * np.sin(np.pi * go)), hips_rot=(-2, _yaw(arc, 0.3), 0))
        at = centre(hit, max(fr, h0))
        if fr <= mid:
            keys = reach_to(mod, sk, keys, 'MR', 'footR', at)
            k = (fr - h0 + 1) / (mid - h0 + 1)
            keys = reach_to(mod, sk, keys, 'ML', 'footL', start_l + (centre(hit, mid + 1) - start_l) * 0.8 * k)  # (the left drawn in toward its stroke)
            end_r = np.asarray(keys['footMR'], float)
        else:
            keys = reach_to(mod, sk, keys, 'ML', 'footL', at)
            k = (fr - mid) / (h1 - mid)
            keys['footMR'] = end_r + (np.asarray(lifted['footMR'], float) - end_r) * 0.4 * k  # (the right drawn back toward its side, on after)
        prev = keys
        c.key(fr, ease='linear', **prev)
    c.key(f - 2, ease='smooth', **dict(rest, **_out('ML', 'MR', up=1.0, side=0.3)))  # (down again, the knees turned back to rest as it lands)
    c.key(f, ease='smooth', **rest)
    _plant(c, f, ('NL', 'NR', 'HL', 'HR'))
    _plant(c, f, ('ML', 'MR'), 0, 3)
    c.mark(hit0=h0, hit1=h1, cry=h0 - 4)
    return c.layer(reachable(mod, sk))


def migo_clatter_2(sk, mod):
    m = GAME['moves']['migo_clatter_2']
    f, hit = m['frames'], m['hit']
    h0, h1 = hit['window']
    b = base(sk, mod)
    c = Clip('migo_clatter_2', f, base=b)
    rest = carried(b, 'kneeNL', 'kneeNR')
    c.key(0, **rest)
    wide = dict(rest, hips=(0.0, 0.06, -0.04), hips_rot=(-8, 0, 0), head=(4, 0, 0), **wings(spread=10, fold=-4), **_out('NL', 'NR'))
    for side, x in (('NL', 0.66), ('NR', -0.66)):  # both nippers spread wide, a breath late
        wide = reach_to(mod, sk, wide, side, 'nipper' + side[1], np.array([x, 0.86, 0.5]))
    c.key(18, ease='smooth', **wide)
    c.key(h0 - 3, ease='smooth', **dict(wide, hips=(0.0, 0.06, -0.02)))
    prev = wide
    for fr in range(h0 - 1, h1 + 1):  # clapped in together ahead of it
        go = ease((fr - h0 + 1) / (h1 - h0 + 1))
        keys = dict(prev, hips=(0.0, 0.05, 0.1 * go), hips_rot=(-4 + 8 * go, 0, 0))
        at = centre(hit, max(fr, h0))
        for side, s in (('NL', 1.0), ('NR', -1.0)):
            keys = reach_to(mod, sk, keys, side, 'nipper' + side[1], at + [s * 0.3 * (1 - go), 0.0, 0.0])
        prev = keys
        c.key(fr, ease='linear', **prev)
    c.key(h1 + 12, ease='smooth', **dict(prev, hips=(0.0, 0.03, 0.04), hips_rot=(2, 0, 0)))
    c.key(f, ease='smooth', **rest)
    _plant(c, f, STAND)
    c.mark(hit0=h0, hit1=h1, cry=h0 - 4)
    return c.layer(reachable(mod, sk))


def migo_spore(sk, mod):
    m = GAME['moves']['migo_spore']
    f, at = m['frames'], m['volley']['frame']
    b = base(sk, mod)
    c = Clip('migo_spore', f, base=b)
    rest = carried(b, 'kneeNR')
    c.key(0, **rest)
    pluck = np.array([-0.35, -0.4, -0.85])  # (the knee across the plane its pad rises through, out, down and back, while it plucks)
    hunch = dict(rest, hips=(0.0, -0.04, -0.04), hips_rot=(10, 0, 0), head=(10, 0, 0), abdomen=(-12, 0, 0), **wings(spread=10, sweep=12, fold=10),
                 kneeNR=pluck / np.linalg.norm(pluck))
    c.key(12, ease='smooth', **hunch)
    c.key(18, ease='smooth', **reach_to(mod, sk, dict(hunch), 'NR', 'nipperR', np.array([-0.36, 0.62, 0.42])))  # (lifted clear ahead of the middle leg)
    heave = dict(hunch, hips=(0.0, 0.0, -0.06), hips_rot=(2, 6, 0), head=(-4, 4, 0), abdomen=(8, 0, 0))
    heave = reach_to(mod, sk, heave, 'NR', 'nipperR', np.asarray(mod.ANCHORS['sporeSac'][1]) + [-0.1, 0.1, 0.1])  # the pod plucked from its back
    c.key(24, ease='smooth', **heave)
    c.key(30, ease='smooth', **dict(heave, hips_rot=(-2, 8, 0), head=(-6, 4, 0)))  # the heaving back, the nipper at it: its tell
    cocked = dict(heave, hips=(0.0, 0.08, -0.08), hips_rot=(-10, 10, -4), head=(-2, 6, 0), kneeNR=pluck / np.linalg.norm(pluck))  # (the knee kept down and back)
    cocked = reach_to(mod, sk, cocked, 'NR', 'nipperR', np.array([-0.62, 0.8, -0.06]))  # (cocked back at its side, the shin never upright)
    c.key(at - 8, ease='smooth', **cocked)
    aim = np.array([0.0, GAME['aim'], GAME['radius'] + 0.3])
    flung = dict(rest, hips=(0.0, 0.1, 0.22), hips_rot=(-8, -4, 2), head=(4, -4, 0), abdomen=(10, 0, 0), **wings(spread=8, sweep=-4),
                 kneeNR=_unit(-0.9, -0.4, 0.1))
    flung = reach_to(mod, sk, flung, 'NR', 'nipperR', aim)
    swing = dict(cocked, hips=(0.0, 0.1, 0.06), hips_rot=(-9, 4, 0), kneeNR=_unit(-0.6, -0.7, -0.2))
    swing = reach_to(mod, sk, swing, 'NR', 'nipperR', np.array([-0.58, 0.98, 0.42]))  # (swung round wide of its side, never folded in)
    c.key(at - 5, ease='in', **swing)
    c.key(at - 2, ease='linear', **dict(flung, hips=(0.0, 0.09, 0.16)))
    c.key(at, ease='linear', **flung)  # flung overhand from before it as the bolt leaves
    c.key(at + 10, ease='smooth', **dict(flung, hips=(0.0, 0.05, 0.12), hips_rot=(4, -6, 0)))
    c.key(f, ease='smooth', **rest)
    _plant(c, f, ('NL', 'ML', 'MR', 'HL', 'HR'))
    c.mark(loose=at, cry=26)
    return c.layer(reachable(mod, sk))


def migo_buzz(sk, mod):
    m = GAME['moves']['migo_buzz']
    f = m['frames']
    s0, s1 = m['sanity']['window']
    b = base(sk, mod)
    c = Clip('migo_buzz', f, base=b)
    rest = carried(b)
    c.key(0, **rest)
    raised = dict(rest, hips=(0.0, 0.08, -0.03), hips_rot=(-10, 0, 0), head=(-6, 0, 0), abdomen=(10, 0, 0), **wings(spread=20, fold=-10, sweep=-6))
    c.key(s0 - 14, ease='smooth', **raised)  # it rears, the wings half spread: its tell
    c.key(s0, ease='out', **dict(raised, head=(-10, 0, 0), **wings(spread=26, fold=-14, sweep=-8)))
    c.key((s0 + s1) // 2, ease='smooth', **dict(raised, head=(-8, 6, 0), **wings(spread=24, fold=-12, sweep=-8)))
    c.key(s1, ease='smooth', **dict(raised, head=(-8, -6, 0), **wings(spread=24, fold=-12, sweep=-8)))
    c.key(s1 + 16, ease='smooth', **raised)
    c.key(f, ease='smooth', **rest)

    def drone(fr, ch):
        if s0 - 6 <= fr <= s1 + 6:
            k = np.sin(np.pi * (fr - s0 + 6) / (s1 - s0 + 12))
            ch.add('head', (1.5 * k * np.sin(fr * 2.1), 2.0 * k * np.sin(fr * 2.9), 2.0 * k * np.sin(fr * 2.5)))  # the ellipsoid trembling
            for side in 'LR':
                ch.add('wingF2' + side, (0.0, 0.0, 2.0 * k * np.sin(fr * 3.1)))  # the webs thrumming
            quiver(ch, fr / 20.0, 22.0 * k, seed=0.9, cycles=3)
    c.layer(drone)
    _plant(c, f, ('ML', 'MR', 'HL', 'HR'))
    _plant(c, f, ('NL', 'NR'), 0, s0 - 26)
    _plant(c, f, ('NL', 'NR'), s1 + 22, f)
    c.mark(cry=s0)
    return c.layer(reachable(mod, sk))


def blows():
    return (migo_nipper, migo_seize, migo_clatter, migo_clatter_2, migo_spore, migo_buzz)
