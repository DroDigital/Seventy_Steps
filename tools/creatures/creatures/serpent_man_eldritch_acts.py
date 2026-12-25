"""
What the eldritch serpent man does from afar (docs/creature_models/serpent_man.md, "Its eldritch form"; data/foeMovesLesser.ts), on the standing body's frames.
The drop: the chin lifted, a swallow going the wrong way up the plates of his throat, the jaw let wide over the forked tongue, then the head flung forward
and down as the venom leaves it. The fix: he rises and sways, one palm held out at the prey, and the swaying dies away to nothing as the eyes take hold;
then eyes and hand are thrust forward together, and drawn back. Invented to fit.
"""

from __future__ import annotations

from math import sin, tau

from serpent_man_eldritch_blows import begun
from serpent_man_eldritch_poses import added, alive, arm, arms, bump, flick, mixed


def valusia_drop(sk, mod):
    c, m, _, r = begun(sk, mod, 'valusia_drop')
    at = m['volley']['frame']
    lifted = added({**r, **arms('low')}, hips=(0, 0.05, -0.05), hips_rot=(-9, 2, 0), spine=(-9, 0, 0), chest=(-7, -2, 0), neck=(-9, 0, 0), nape=(-7, 0, 0), head=(-10, 0, 0), tip=(0.06, 0.10))
    c.key(at - 24, ease='smooth', **lifted)  # the chin lifted, the hands let down and open
    wide = added(lifted, hips=(0, 0.02, -0.03), chest=(-3, 0, 0), neck=(-8, 0, 0), nape=(-4, 0, 0), head=(-2, 0, 0), jaw=(33, 0, 0), clavL=(0, 0, 6), clavR=(0, 0, -6))
    c.key(at - 9, ease='smooth', **wide)  # the jaw wide over the tongue
    c.key(at - 4, ease='smooth', **added(wide, hips=(0, 0.01, -0.02), neck=(-4, 0, 0), jaw=(3, 0, 0)))
    flung = added({**r, **arms('swept', move=(0.03, 0.0, 0.05))}, hips=(0, -0.05, 0.13), hips_rot=(15, 0, 0), spine=(14, 0, 0), chest=(10, 0, 0), neck=(8, 0, 0), nape=(2, 0, 0), head=(-22, 0, 0), jaw=(35, 0, 0), flick=(0.03, 0, 0))
    c.key(at, ease='in', **flung)  # flung forward as it leaves him
    c.key(at + 4, ease='out', **added(flung, hips=(0, -0.01, 0.02), neck=(4, 0, 0), head=(6, 0, 0), jaw=(-8, 0, 0)))
    c.key(at + 15, ease='smooth', **added(mixed(flung, r, 0.55), head=(3, 8, 6), jaw=(-6, 0, 0)))  # the last of it shaken from his lips
    c.key(at + 23, ease='smooth', **added(mixed(flung, r, 0.85), head=(0, -8, -6), jaw=(-2, 0, 0)))
    c.key(m['frames'], ease='smooth', **r)

    def swallow(f, ch):  # what comes up his throat, from the breast to the jaw
        for k, name in enumerate(('spine', 'chest', 'neck', 'nape')):
            ch.add(name, (7.0 * bump(f, at - 26 + 4 * k, at - 20 + 4 * k, at - 13 + 4 * k), 0.0, 0.0))
    c.layer(swallow)
    c.mark(loose=at, cry=at - 10)
    return alive(flick(c, at + 24, long=14, dips=1), 2.0)


def valusia_fix(sk, mod):
    c, m, _, r = begun(sk, mod, 'valusia_fix')
    at = m['volley']['frame']
    held = added({**r, **arm('R', 'warding'), **arm('L', 'low', move=(-0.03, 0.06, 0.04))}, hips=(0, 0.06, 0.0), hips_rot=(-3, 0, 0), spine=(-2, 0, 0), chest=(2, 6, 0), neck=(4, -3, 0), nape=(4, -2, 0), head=(6, -1, 0))
    c.key(16, ease='smooth', **mixed(r, held, 0.9))
    c.key(28, ease='smooth', **held)
    c.key(at - 5, ease='smooth', **added(held, hips=(0, 0.01, -0.05), hips_rot=(-3, 0, 0), neck=(-4, 0, 0), head=(5, 0, 0), handR=(0.02, 0.0, -0.09), curlR=(12,)))  # drawn in, and dead still
    thrust = added(held, hips=(0, -0.05, 0.12), hips_rot=(12, 0, 0), spine=(9, 0, 0), chest=(4, -8, 0), neck=(6, 3, 0), nape=(3, 2, 0), head=(-16, 2, 0), jaw=(12, 0, 0), handR=(0.03, -0.02, 0.09), curlR=(-10,),
                   spreadR=(6,))
    c.key(at, ease='in', **thrust)  # the eyes and the palm thrust at him as it leaves them
    c.key(at + 5, ease='out', **added(thrust, hips=(0, 0.01, -0.02), head=(-3, 0, 0), jaw=(-4, 0, 0)))
    c.key(at + 17, ease='smooth', **added(mixed(thrust, r, 0.6), hips_rot=(-5, 0, 0), head=(6, 0, 4), jaw=(-4, 0, 0)))
    c.key(at + 29, ease='smooth', **added(r, hips=(0, 0.01, -0.03), hips_rot=(-3, 0, 0), head=(4, 0, -3)))
    c.key(m['frames'], ease='smooth', **r)

    def sway(f, ch):  # from side to side, less and less, and still before it leaves
        much = bump(f, 2, 14, at - 6)
        a, late = sin(tau * f / 17.0), sin(tau * (f - 3.0) / 17.0)
        ch.add('hips', (0.035 * much * a, 0.0, 0.0))
        ch.add('hips_rot', (0.0, 0.0, -5.0 * much * a))
        ch.add('spine', (0.0, 0.0, -4.0 * much * a))
        ch.add('chest', (0.0, 0.0, 5.0 * much * late))
        ch.add('neck', (0.0, 0.0, 5.0 * much * late))
        ch.add('head', (0.0, 0.0, -3.0 * much * late))
        ch.add('handR', (0.04 * much * late, 0.015 * much * a, 0.0))
    c.layer(sway)
    c.mark(loose=at, cry=28)
    return alive(c, 2.8, 0.8)


def made():
    return (valusia_drop, valusia_fix)
