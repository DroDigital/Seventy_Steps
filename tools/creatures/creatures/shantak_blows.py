"""
The shantak's blows at arm's length (src/data/foeMovesGreater.ts; docs/creature_models/shantak.md, "Proposed §10 attacks"), each keyed to
the game's frames for it (build/game.json) so that what strikes is inside the hit sphere on every active frame (check.py), the sphere
reckoned in its own frame as the game draws it, `HOVER` up. It rears its neck back and its horse's jaws snap down, and tear
(`shantak_bite`); it rears and beats both wings down before it (`shantak_buffet`); it climbs on two hard beats and drops on him feet first
(`shantak_stoop`); it draws back, drops its head and rushes low, breast first, its wings whirring (`shantak_skim`); it tosses its head as a
horse does, one way, back, and then bites (`shantak_toss`, `_2`, `_3`). Its wings bear it all the while: every blow falls on a downbeat.
The scream and the shards are shantak_far.py's. Every pose and timing invented, fitting: the sheet.
"""

from __future__ import annotations

from math import sin, tau

import numpy as np

import shantak_kit as kit
from keykit import Clip
from shantak_kit import GAME, both, centre, more, paced, pose, wings

NECK_REACH = {  # what a reaching head turns (how freely each of pitch, yaw, roll; how far at the most)
    'neck1': ((1.0, 1.0, 0.0), 40.0), 'neck2': ((1.0, 1.0, 0.0), 34.0), 'neck3': ((0.9, 0.9, 0.0), 28.0), 'neck4': ((0.7, 0.7, 0.0), 22.0),
    'chest': ((0.5, 0.6, 0.0), 14.0), 'hips_rot': ((0.5, 0.5, 0.0), 18.0), 'root': ((2.0, 3.0, 3.0), 42.0)}
_KEPT = {}  # the keys found for each blow, found once (clips are made afresh by every step of the build)


def kept(name, make):
    if name not in _KEPT:
        _KEPT[name] = make()
    return _KEPT[name]


def lay(c, keys):
    """The keys [(frame, ease, pose)] laid on a clip, every channel any of them turns keyed in each."""
    names = sorted(set().union(*(p.keys() for _, _, p in keys)))
    b = kit.rest_of()
    for f, ease, p in keys:
        c.key(f, ease=ease, **{k: p.get(k, b.get(k, np.zeros(3))) for k in names})
    return c


def _blow(name):
    m = GAME['moves'][name]
    return m['frames'], m.get('hit'), Clip(name, m['frames'], base=kit.aloft())


# --- the bite ---------------------------------------------------------------------------------------------------------------------------

def bite(sk, mod):
    """The neck drawn up and back to its right, the jaws coming open, on the wings' rise; on their downbeat the head goes down and
    across him, the jaws shut on the way, and it worries what it holds and is carried up again."""
    n, hit, c = _blow('shantak_bite')
    w0, w1 = hit['window']

    def keys():
        coil = pose(root=(0.05, 0.12, -0.26), hips_rot=(8.0, -9.0, 5.0), chest=(-8.0, -5.0, 0.0), neck1=(-32.0, -7.0, 0.0), neck2=(-25.0, -8.0, 0.0),
                    neck3=(4.0, -7.0, 0.0), neck4=(18.0, -4.0, 0.0), head=(18.0, 6.0, -12.0), gape=(22.0,), **both('leer', 16.0), **both('ear', 34.0, -6.0, 0.0),
                    legL=(-44.0, 16.0, 6.0), legR=(-36.0, 12.0, 6.0))
        wide = more(coil, root=(0.0, 0.05, -0.05), neck1=(-3.0, -1.0, 0.0), neck2=(-3.0, -1.0, 0.0), neck4=(-3.0, 0.0, 0.0), gape=(18.0,), head=(-10.0, 0.0, -2.0))  # (the upper jaw lifted too)
        down = pose(root=(-0.04, -0.34, 0.12), hips_rot=(37.0, -8.0, 0.0), spine=(4.0, -3.0, 0.0), chest=(5.0, -5.0, 0.0), neck1=(12.0, -7.0, 0.0),
                    neck2=(15.0, -6.0, 0.0), neck3=(8.0, -5.0, 0.0), neck4=(-2.0, -3.0, 0.0), head=(-8.0, 2.0, -8.0), gape=(42.0,), **both('leer', 22.0),
                    **both('ear', 40.0, -8.0, 0.0), legL=(-20.0, 26.0, 14.0), legR=(-10.0, 22.0, 16.0), **both('toes', 44.0, -6.0))
        out = [(0, 'cr', kit.rest_of()), (10, 'smooth', coil), (15, 'smooth', wide)]
        at = down
        for f, gape in ((w0, 43.0), (w0 + 2, 26.0), (w0 + 3, 5.0), (w1, 2.0)):
            t = (f - w0) / (w1 - w0)
            turned = more(down, hips_rot=(0.0, 15.0 * t, 2.0 * t), chest=(0.0, 8.0 * t, 0.0), head=(8.0 * t, 5.0 * t, 14.0 * t))
            at = kit.reach(mod, sk, turned, {'mouth': centre(mod, hit, f) + [0.0, 0.10, -0.06]}, NECK_REACH)
            at['gape'] = np.array([gape])
            out.append((f, 'linear' if f > w0 else 'in', at))
        tear = more(at, root=(0.05, 0.10, -0.16), neck1=(-9.0, 5.0, 0.0), neck2=(-8.0, 4.0, 0.0), head=(8.0, 8.0, -24.0), gape=(1.0,))
        wrench = more(at, root=(-0.02, 0.24, -0.22), neck1=(-18.0, -9.0, 0.0), neck2=(-14.0, -8.0, 0.0), head=(12.0, -11.0, 17.0), gape=(3.0,))
        out += [(28, 'out', tear), (32, 'smooth', wrench), (n, 'smooth', kit.rest_of())]
        return out
    lay(c, kept('bite', keys))
    c.layer(kit.alive(n, paced((0, -0.24), (12, 0.02), (24, 0.5), (36, 1.0), (n, 1.45)), wings_=kit.shallow(21, 28, 0.22), body=0.8, still=((14, 27, 0.7),), seed=0.4))
    return c.mark(hit0=w0, hit1=w1)


# --- the buffet -------------------------------------------------------------------------------------------------------------------------

def buffet(sk, mod):
    """It rears up on its wings, spread high and wide behind it and shivering, its legs drawn up; then both are beaten down and forward
    before it together, webs bellied, the whole body thrown back and up off them; the tips go on under it, and it gathers them in."""
    n, hit, c = _blow('shantak_buffet')
    w0, w1 = hit['window']
    legs = dict(legL=(-56.0, 24.0, 8.0), legR=(-48.0, 20.0, 8.0), footL_rot=(34.0, 0.0, 0.0), footR_rot=(38.0, 0.0, 0.0), **both('toes', 4.0, 8.0))
    rear = pose(root=(0.0, 0.10, -0.10), hips_rot=(2.0, 0.0, 0.0), chest=(-7.0, 0.0, 0.0), neck1=(-22.0, 0.0, 0.0), neck2=(-12.0, 0.0, 0.0), neck3=(4.0, 0.0, 0.0),
                neck4=(18.0, 0.0, 0.0), head=(22.0, 0.0, 9.0), gape=(16.0,), **both('leer', 14.0), **both('ear', 30.0, 0.0, 0.0), **legs,
                **wings(arm=34.0, fore=8.0, hand=8.0, sweep=-10.0, twist=-8.0, fold=0.10, cup=-4.0, curl=-8.0))
    high = more(rear, root=(0.0, 0.14, -0.10), hips_rot=(-12.0, 0.0, 0.0), neck1=(-5.0, 0.0, 0.0), neck3=(4.0, 0.0, 0.0), gape=(12.0,),
                **both('flap', 18.0, 4.0, 6.0), **both('lie', -8.0, -2.0, 0.0), **both('fold', -0.12), **both('web', -4.0, -8.0, 6.0))
    def struck(t, **of):  # the wings beaten down and forward, through the window and past it
        return pose(root=(0.0, 0.10 + (0.70 * t ** 0.5 if t > 0 else 0.42 * t), -0.04 - 0.16 * t), hips_rot=(3.0 + 13.0 * t, 0.0, 0.0),
                    chest=(2.0 + 4.0 * t, 0.0, 0.0), neck1=(-20.0 + 8.0 * t, 0.0, 0.0),
                    neck2=(-8.0 + 8.0 * t, 0.0, 0.0), neck3=(6.0 + 2.0 * t, 0.0, 0.0), neck4=(14.0 - 5.0 * t, 0.0, 0.0), head=(12.0 - 11.0 * t, 0.0, 4.0 - 7.0 * t),
                    gape=(38.0 - 4.0 * t,), **both('leer', 18.0), **both('ear', 40.0, -6.0, 0.0),
                    **more(legs, legL=(6.0 + 18.0 * t, -8.0 - 10.0 * t, 0.0), legR=(6.0 + 18.0 * t, -8.0 - 10.0 * t, 0.0)), **wings(**of))
    lay(c, [
        (0, 'cr', kit.rest_of()), (12, 'smooth', rear), (22, 'smooth', high), (27, 'smooth', more(high, root=(0.0, 0.03, -0.03), **both('flap', 3.0, 2.0, 4.0))),
        (32, 'in', struck(-0.5, arm=-4.0, fore=8.0, hand=16.0, sweep=2.0, twist=14.0, turn=8.0, fold=0.04, cup=-14.0, curl=-18.0, fan=5.0)),
        (w0, 'linear', struck(0.0, arm=-74.0, fore=-4.0, hand=6.0, sweep=1.0, twist=18.0, turn=8.0, fold=0.16, cup=-10.0, curl=-14.0, fan=5.0)),
        (39, 'cr', struck(0.55, arm=-79.0, fore=-19.0, hand=-15.0, sweep=11.0, twist=16.0, turn=8.0, fold=0.42, cup=-2.0, curl=0.0, fan=3.0)),
        (w1, 'cr', struck(1.0, arm=-80.0, fore=-22.0, hand=-19.0, sweep=18.0, twist=14.0, turn=6.0, fold=0.46, cup=6.0, curl=10.0, fan=0.0)),
        (48, 'out', pose(root=(0.0, 0.74, -0.24), hips_rot=(24.0, 0.0, 0.0), chest=(5.0, 0.0, 0.0), neck1=(-13.0, 0.0, 0.0), neck2=(-4.0, 0.0, 0.0),
                         neck3=(5.0, 0.0, 0.0), neck4=(10.0, 0.0, 0.0), head=(6.0, 0.0, -5.0), gape=(16.0,), **both('leer', 10.0), **both('ear', 22.0, 0.0, 0.0),
                         legL=(-24.0, 0.0, 14.0), legR=(-14.0, -2.0, 14.0), **both('toes', 40.0, -6.0),
                         **wings(arm=-70.0, fore=-18.0, hand=-20.0, sweep=18.0, twist=8.0, turn=0.0, fold=0.56, cup=12.0, curl=18.0))),
        (59, 'smooth', pose(root=(0.0, 0.12, -0.12), hips_rot=(20.0, 0.0, 0.0), gape=(8.0,),
                            **wings(arm=-14.0, fore=-10.0, hand=-16.0, sweep=2.0, twist=-6.0, fold=0.46, cup=8.0, curl=12.0))),
        (n, 'smooth', kit.rest_of())])

    def shiver(f, ch):  # the webs shaken by the strain of holding them high
        k = kit.window(f, 14, 30, 8, 3)
        for s, late in (('L', 0.0), ('R', 0.9)):
            ch.add('web' + s, np.array([2.2 * sin(tau * f / 6.5 + late), 5.0 * sin(tau * f / 6.5 + late - 1.0), 0.0]) * k)
            ch.add('flap' + s, np.array([1.4 * sin(tau * f / 13.0 + late), 1.6 * sin(tau * f / 6.5 + late - 0.4), 2.4 * sin(tau * f / 6.5 + late - 0.8)]) * k)
    c.layer(shiver)
    c.layer(kit.alive(n, paced((0, -0.24), (12, 0.0), (30, 0.12), (42, 0.5), (60, 1.0), (n, 1.5)), body=0.7, quiet=((8, 58, 1.0),), still=((20, 52, 0.8),), seed=1.1))
    return c.mark(hit0=w0, hit1=w1)


# --- the stoop --------------------------------------------------------------------------------------------------------------------------

def stoop(sk, mod):
    """A hard beat throws it up above him, its feet drawn up under its breast and opened; it tips back and drops, both feet thrown out
    before it, talons spread, its wings streaming up behind; the toes clench on what they come down on; it flares and beats itself up
    off him."""
    n, hit, c = _blow('shantak_stoop')
    w0, w1 = hit['window']
    look = dict(neck1=(-4.0, 0.0, 0.0), neck2=(6.0, 0.0, 0.0), neck3=(12.0, 0.0, 0.0), neck4=(16.0, 0.0, 0.0), head=(16.0, 0.0, 6.0))
    top = pose(root=(0.0, 0.72, -0.16), hips_rot=(-2.0, 0.0, 0.0), chest=(-4.0, 0.0, 0.0), **look, gape=(14.0,), **both('leer', 12.0), **both('ear', 20.0, 0.0, 0.0),
               legL=(-66.0, 34.0, -4.0), legR=(-60.0, 30.0, -2.0), footL_rot=(8.0, 0.0, 0.0), footR_rot=(10.0, 0.0, 0.0), **both('toes', -8.0, 9.0),
               **wings(arm=44.0, fore=4.0, hand=6.0, sweep=-10.0, twist=-4.0, fold=0.36, cup=-4.0, curl=-6.0))

    def thrown(t):  # the feet out before it, through the window
        return pose(root=(0.0, 0.02 - 0.16 * t, 0.10), hips_rot=(-12.0 + 6.0 * t, 0.0, 0.0), spine=(-3.0, 0.0, 0.0), chest=(2.0, 0.0, 0.0),
                    neck1=(6.0, 0.0, 0.0), neck2=(10.0, 0.0, 0.0), neck3=(12.0, 0.0, 0.0), neck4=(14.0, 0.0, 0.0), head=(12.0 - 6.0 * t, 0.0, 4.0),
                    gape=(34.0 + 6.0 * t,), **both('leer', 20.0), **both('ear', 42.0, -8.0, 0.0),
                    legL=(-52.0 + 6.0 * t, -28.0 - 6.0 * t, 28.0), legR=(-45.0 + 6.0 * t, -33.0 - 6.0 * t, 28.0), **both('hip', 3.0, 7.0),
                    footL_rot=(-6.0, 0.0, 0.0), footR_rot=(-3.0, 0.0, 0.0), **both('toes', -20.0 + 14.0 * t * t, 13.0),
                    **wings(arm=45.0 + 9.0 * t, fore=6.0, hand=12.0, sweep=2.0 + 4.0 * t, twist=-14.0, fold=0.26 - 0.08 * t, cup=-8.0, curl=-14.0),
                    tail1=(-4.0, 0.0, 0.0), tail2=(0.0, 0.0, 0.0), tail3=(2.0, 0.0, 0.0))
    clench = more(thrown(1.0), root=(0.0, 0.10, -0.12), hips_rot=(4.0, 0.0, 0.0), legL=(-12.0, 26.0, 0.0), legR=(-12.0, 24.0, 0.0),
                  toesL=(64.0, -18.0), toesR=(66.0, -18.0), footL_rot=(34.0, 0.0, 0.0), footR_rot=(34.0, 0.0, 0.0))
    flare = pose(root=(0.0, 0.24, -0.20), hips_rot=(-8.0, 0.0, 0.0), chest=(-4.0, 0.0, 0.0), **look, gape=(18.0,), **both('leer', 12.0), **both('ear', 18.0, 0.0, 0.0),
                 legL=(-58.0, 26.0, 4.0), legR=(-50.0, 20.0, 6.0), footL_rot=(30.0, 0.0, 0.0), footR_rot=(32.0, 0.0, 0.0), **both('toes', 52.0, -8.0),
                 **wings(arm=24.0, fore=4.0, hand=8.0, sweep=8.0, twist=-22.0, turn=-8.0, fold=0.0, cup=-10.0, curl=-14.0, fan=5.0),
                 tail1=(8.0, 0.0, 0.0), tail2=(8.0, 0.0, 0.0), tail3=(6.0, 0.0, 0.0))
    lay(c, [(0, 'cr', kit.rest_of()),
            (9, 'smooth', pose(root=(0.0, -0.12, -0.04), hips_rot=(28.0, 0.0, 0.0), neck1=(-20.0, 0.0, 0.0), head=(4.0, 0.0, 8.0), legL=(-40.0, 14.0, 4.0), legR=(-32.0, 10.0, 4.0))),
            (17, 'smooth', pose(root=(0.0, 0.40, -0.10), hips_rot=(14.0, 0.0, 0.0), **look, gape=(10.0,), legL=(-48.0, 22.0, 0.0), legR=(-42.0, 18.0, 2.0), **both('toes', 14.0, 2.0))),
            (26, 'smooth', top), (30, 'smooth', more(top, root=(0.0, -0.02, 0.02), hips_rot=(-8.0, 0.0, 0.0), legL=(6.0, -22.0, 10.0), legR=(6.0, -22.0, 10.0), **both('toes', -8.0, 3.0))),
            (w0, 'in', thrown(0.0)), (39, 'linear', thrown(0.5)), (w1, 'linear', thrown(1.0)), (47, 'out', clench), (55, 'smooth', flare), (n, 'smooth', kit.rest_of())])
    c.layer(kit.alive(n, paced((0, -0.2), (7, 0.05), (14, 0.5), (22, 1.0), (28, 1.12), (46, 1.15), (56, 1.05 + 0.12), (66, 1.6), (n, 2.4)), wings_=1.05,
                      quiet=((20, 52, 1.0),), still=((20, 54, 0.9),), seed=2.0))

    def stream(f, ch):  # the webs flogged by the fall
        k = kit.window(f, 32, 46, 4, 6)
        for s, late in (('L', 0.0), ('R', 1.3)):
            ch.add('web' + s, np.array([3.0 * sin(tau * f / 5.0 + late), 8.0 * sin(tau * f / 5.0 + late - 1.1), 0.0]) * k)
    c.layer(stream)
    return c.mark(hit0=w0, hit1=w1)


# --- the skim ---------------------------------------------------------------------------------------------------------------------------

def skim(sk, mod):
    """It draws back and up on a beat, tips over, and goes low along the ground, breast first, its neck stretched out and its legs trailed,
    its wings whirring in short quick beats; past him it rears and brakes on spread wings."""
    n, hit, c = _blow('shantak_skim')
    w0, w1 = hit['window']
    low = pose(root=(0.0, -0.62, 0.10), hips_rot=(48.0, 0.0, 0.0), spine=(3.0, 0.0, 0.0), chest=(0.0, 0.0, 0.0), neck1=(2.0, 0.0, 0.0), neck2=(2.0, 0.0, 0.0),
               neck3=(-6.0, 0.0, 0.0), neck4=(-12.0, 0.0, 0.0), head=(-16.0, 0.0, 0.0), gape=(26.0,), **both('leer', 18.0), **both('ear', 46.0, -8.0, 0.0),
               legL=(26.0, 14.0, 26.0), legR=(32.0, 10.0, 28.0), footL_rot=(56.0, 0.0, 0.0), footR_rot=(60.0, 0.0, 0.0), **both('toes', 46.0, -8.0),
               tail1=(-26.0, 0.0, 0.0), tail2=(-10.0, 0.0, 0.0), tail3=(-4.0, 0.0, 0.0),
               **wings(arm=6.0, fore=0.0, hand=0.0, sweep=-6.0, twist=2.0, fold=0.16))
    brake = pose(root=(0.0, 0.12, -0.10), hips_rot=(-4.0, 0.0, 0.0), chest=(-4.0, 0.0, 0.0), neck1=(-18.0, 0.0, 0.0), neck2=(-4.0, 0.0, 0.0), neck3=(8.0, 0.0, 0.0),
                 neck4=(16.0, 0.0, 0.0), head=(20.0, 0.0, 6.0), gape=(14.0,), legL=(-56.0, 10.0, 2.0), legR=(-48.0, 6.0, 4.0), **both('toes', 4.0, 8.0),
                 tail1=(8.0, 0.0, 0.0), tail2=(8.0, 0.0, 0.0),
                 **wings(arm=22.0, fore=6.0, hand=8.0, sweep=12.0, twist=-22.0, turn=-8.0, fold=0.0, cup=-10.0, curl=-14.0, fan=5.0))
    lay(c, [(0, 'cr', kit.rest_of()),
            (13, 'smooth', pose(root=(0.0, 0.26, -0.34), hips_rot=(6.0, 0.0, 0.0), chest=(-6.0, 0.0, 0.0), neck1=(-26.0, 0.0, 0.0), neck2=(-18.0, 0.0, 0.0), neck3=(4.0, 0.0, 0.0),
                                neck4=(20.0, 0.0, 0.0), head=(22.0, 0.0, 8.0), gape=(16.0,), **both('ear', 26.0, 0.0, 0.0), legL=(-46.0, 14.0, 6.0), legR=(-38.0, 10.0, 6.0))),
            (22, 'smooth', pose(root=(0.0, -0.02, -0.16), hips_rot=(30.0, 0.0, 0.0), neck1=(-14.0, 0.0, 0.0), neck2=(-4.0, 0.0, 0.0), neck3=(2.0, 0.0, 0.0), neck4=(4.0, 0.0, 0.0),
                                head=(4.0, 0.0, 2.0), gape=(22.0,), **both('ear', 40.0, -6.0, 0.0), legL=(-6.0, 16.0, 16.0), legR=(2.0, 12.0, 18.0))),
            (29, 'smooth', low), (40, 'linear', more(low, root=(0.0, 0.05, 0.0), neck1=(-2.0, 0.0, 0.0), head=(3.0, 0.0, 3.0))), (w1, 'linear', more(low, root=(0.0, -0.02, 0.0))),
            (58, 'smooth', brake), (68, 'smooth', pose(root=(0.0, 0.08, -0.04), hips_rot=(16.0, 0.0, 0.0))), (n, 'smooth', kit.rest_of())])
    whirr = paced((0, -0.22), (11, 0.0), (20, 0.5), (26, 1.0), (52, 3.95), (59, 4.1), (69, 4.55), (n, 5.35))

    def size(f):
        return 1.0 - 0.42 * kit.window(f, 27, 50, 5, 5)
    c.layer(kit.alive(n, whirr, wings_=size, body=lambda f: 1.0 - 0.6 * kit.window(f, 27, 50, 5, 5), quiet=((55, 61, 0.7),), seed=3.0))
    return c.mark(hit0=w0, hit1=w1)


# --- the tosses -------------------------------------------------------------------------------------------------------------------------

def _seams():
    """The poses its head is carried through from one toss to the next: past its left shoulder, and past its right, the jaws opening."""
    left = pose(root=(0.06, -0.04, 0.02), hips_rot=(24.0, 12.0, -5.0), spine=(2.0, 4.0, 0.0), chest=(-2.0, 8.0, 0.0), neck1=(-14.0, 13.0, 0.0), neck2=(-8.0, 13.0, 0.0),
                neck3=(0.0, 11.0, 0.0), neck4=(6.0, 7.0, 0.0), head=(2.0, 6.0, -16.0), gape=(12.0,), **both('leer', 12.0), **both('ear', 32.0, -4.0, 0.0),
                legL=(-34.0, 10.0, 8.0), legR=(-16.0, 4.0, 12.0))
    right = pose(root=(-0.06, 0.05, -0.08), hips_rot=(18.0, -12.0, 5.0), spine=(1.0, -4.0, 0.0), chest=(-5.0, -8.0, 0.0), neck1=(-24.0, -12.0, 0.0), neck2=(-18.0, -12.0, 0.0),
                 neck3=(0.0, -9.0, 0.0), neck4=(14.0, -5.0, 0.0), head=(14.0, -3.0, 14.0), gape=(22.0,), **both('leer', 16.0), **both('ear', 36.0, -4.0, 0.0),
                 legL=(-26.0, 6.0, 12.0), legR=(-34.0, 12.0, 8.0))
    return left, right


def _across(mod, sk, hit, turned, frames, roll, lift=0.06):
    """The long head swept round its arc: the muzzle brought to the hit sphere's middle on each of `frames`, the trunk turning with it."""
    w0, w1 = hit['window']
    out = []
    for f in frames:
        t = (f - w0) / (w1 - w0)
        p = turned(t)
        got = kit.reach(mod, sk, p, {'muzzle': centre(mod, hit, f) * [0.93, 1.0, 1.0] + [0.0, lift, 0.0]}, NECK_REACH)
        got['head'] = got['head'] + np.array([0.0, 0.0, roll * (t - 0.5)])
        out.append((f, got))
    return out


def _low(side, **more_):
    """Its head let down and out to one side (1 its left, -1 its right), the trunk turned after it: what a toss sweeps from and to."""
    return pose(root=(0.10 * side, -0.36, 0.08), hips_rot=(38.0, 18.0 * side, 4.0 * side), spine=(4.0, 6.0 * side, 0.0), chest=(5.0, 11.0 * side, 0.0),
                neck1=(10.0, 13.0 * side, 0.0), neck2=(13.0, 11.0 * side, 0.0), neck3=(5.0, 8.0 * side, 0.0), neck4=(-6.0, 4.0 * side, 0.0), head=(-14.0, 2.0 * side, 0.0),
                gape=(14.0,), **both('leer', 14.0), **both('ear', 40.0, -6.0, 0.0), legL=(-14.0 - 6.0 * side, 24.0, 14.0), legR=(-14.0 + 6.0 * side, 24.0, 14.0), **more_)


def _swept(a, b):
    """A pose between two at t of the way."""
    return lambda t: {k: a[k] + (b[k] - a[k]) * t for k in a}


def toss(sk, mod):
    """As a horse tosses its head: let down and drawn back past its right, then flung round to its left and up."""
    n, hit, c = _blow('shantak_toss')
    w0, w1 = hit['window']

    def keys():
        left, _ = _seams()
        drawn = pose(root=(-0.06, 0.08, -0.22), hips_rot=(16.0, -14.0, 6.0), chest=(-4.0, -10.0, 0.0), neck1=(-20.0, -14.0, 0.0), neck2=(-10.0, -14.0, 0.0), neck3=(4.0, -12.0, 0.0),
                     neck4=(16.0, -8.0, 0.0), head=(18.0, -6.0, 12.0), gape=(10.0,), **both('ear', 34.0, -4.0, 0.0), legL=(-28.0, 8.0, 10.0), legR=(-38.0, 14.0, 8.0))
        swing = _across(mod, sk, hit, _swept(_low(-1.0), _low(1.0)), (w0, 25, w1), -30.0)
        return [(0, 'cr', kit.rest_of()), (12, 'smooth', drawn)] + [(f, 'in' if f == w0 else 'linear', p) for f, p in swing] + [(n, 'out', left)]
    lay(c, kept('toss', keys))
    c.layer(kit.alive(n, paced((0, -0.24), (13, 0.02), (26, 0.5), (n, 0.86)), wings_=kit.shallow(21, 29, 0.45), body=0.8, still=((18, 30, 0.6),), outs=0, seed=0.9))
    return c.mark(hit0=w0, hit1=w1)


def toss_2(sk, mod):
    """And back: let down on its left and flung round to its right, up, the jaws coming open."""
    n, hit, c = _blow('shantak_toss_2')
    w0, w1 = hit['window']

    def keys():
        left, right = _seams()
        swing = _across(mod, sk, hit, _swept(_low(1.0), _low(-1.0)), (w0, 19, w1), 30.0)
        gather = more(left, root=(0.03, 0.06, -0.12), hips_rot=(-3.0, 5.0, 0.0), neck1=(-3.0, 3.0, 0.0), neck3=(4.0, 3.0, 0.0), head=(10.0, 2.0, -4.0))
        return [(0, 'cr', left), (7, 'smooth', gather)] + [(f, 'in' if f == w0 else 'linear', p) for f, p in swing] + [(n, 'out', right)]
    lay(c, kept('toss_2', keys))
    c.layer(kit.alive(n, paced((0, 0.86), (8, 1.02), (20, 1.5), (n, 1.9)), wings_=kit.shallow(15, 23, 0.45), body=0.8, still=((12, 24, 0.6),), ins=0, outs=0, seed=1.7))
    return c.mark(hit0=w0, hit1=w1)


def toss_3(sk, mod):
    """And then the jaws: the neck drawn up from its right into a high bow over him, the jaws wide, and down."""
    n, hit, c = _blow('shantak_toss_3')
    w0, w1 = hit['window']

    def keys():
        _, right = _seams()
        bow = pose(root=(0.0, 0.24, -0.30), hips_rot=(4.0, 0.0, 0.0), chest=(-9.0, 0.0, 0.0), neck1=(-34.0, 0.0, 0.0), neck2=(-26.0, 0.0, 0.0), neck3=(6.0, 0.0, 0.0),
                   neck4=(17.0, 0.0, 0.0), head=(12.0, 0.0, -8.0), gape=(34.0,), **both('leer', 22.0), **both('ear', 38.0, -6.0, 0.0), legL=(-50.0, 20.0, 4.0), legR=(-42.0, 16.0, 4.0),
                   **both('toes', 12.0, 4.0))
        down = pose(root=(0.0, -0.36, 0.16), hips_rot=(38.0, 0.0, 0.0), spine=(4.0, 0.0, 0.0), chest=(5.0, 0.0, 0.0), neck1=(12.0, 0.0, 0.0), neck2=(15.0, 0.0, 0.0), neck3=(8.0, 0.0, 0.0),
                    neck4=(-2.0, 0.0, 0.0), head=(-8.0, 0.0, 6.0), gape=(44.0,), **both('leer', 22.0), **both('ear', 42.0, -8.0, 0.0), legL=(-20.0, 26.0, 14.0), legR=(-10.0, 22.0, 16.0),
                    **both('toes', 46.0, -6.0))
        mid = centre(mod, hit, w0)
        first = kit.reach(mod, sk, down, {'mouth': mid + [0.0, 0.34, -0.10]}, NECK_REACH)
        shut = kit.reach(mod, sk, down, {'mouth': mid + [0.0, 0.02, -0.06]}, NECK_REACH)
        shut['gape'] = np.array([2.0])
        held = more(shut, neck1=(2.0, 3.0, 0.0), head=(6.0, 3.0, -10.0))
        return [(0, 'cr', right), (13, 'smooth', bow), (25, 'smooth', more(bow, root=(0.0, 0.05, -0.05), neck1=(-3.0, 0.0, 0.0), neck2=(-3.0, 0.0, 0.0), head=(-7.0, 0.0, 0.0), gape=(8.0,))),
                (w0, 'in', first), (35, 'linear', shut), (w1, 'linear', held),
                (43, 'out', more(shut, root=(0.0, 0.12, -0.18), neck1=(-10.0, 7.0, 0.0), neck2=(-8.0, 6.0, 0.0), head=(8.0, 9.0, -26.0))),
                (48, 'smooth', more(shut, root=(0.0, 0.26, -0.26), neck1=(-18.0, -7.0, 0.0), neck2=(-15.0, -6.0, 0.0), head=(12.0, -9.0, 20.0), gape=(3.0,))),
                (57, 'smooth', pose(root=(0.0, 0.10, -0.12), neck1=(-22.0, 2.0, 0.0), neck2=(-14.0, 2.0, 0.0), head=(14.0, 3.0, 12.0), gape=(16.0,), **both('leer', 14.0))),
                (n, 'smooth', kit.rest_of())]
    lay(c, kept('toss_3', keys))
    c.layer(kit.alive(n, paced((0, 1.9), (10, 2.12), (24, 2.98), (36, 3.5), (50, 4.0), (n, 4.9)), wings_=kit.shallow(33, 41, 0.22), body=0.8, still=((26, 42, 0.7),), ins=0, seed=2.6))

    def titter(f, ch):  # what it thinks of him
        k = kit.window(f, 58, 68, 4, 6)
        ch.add('gape', (5.0 * k * sin(tau * f / 7.0),))
        ch.add('head', (1.4 * k * sin(tau * f / 7.0 - 1.0), 0.0, 0.0))
    c.layer(titter)
    return c.mark(hit0=w0, hit1=w1)


def clips():
    return [bite, buffet, stoop, skim, toss, toss_2, toss_3]
