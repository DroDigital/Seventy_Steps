"""
The Martense degenerate's close blows (docs/creature_models/martense_degenerate.md; data/foeMovesLesser.ts), each on its move's frames,
what strikes held inside the game's hit sphere on every frame the simulation opens it (check.py). The tale gives "sharp yellow fangs",
"only a claw. But what a claw!", "It had rested a heavy arm or fore leg on my chest", "the ravages of daemon teeth and talons", "horribly
mangled, chewed, and clawed", "a daemon, rat-like scurrying" and "a nameless thing had dropped from an overhanging tree": the fang is the
snout drawn back over the bared fangs, then thrust at the face; the claw one heavy forelimb reared high and raked across; the tear the
left talons, then the right (`martense_tear_2`), then the teeth, low, to worry (`martense_tear_3`); the drop down flat on all four and a
low spring, talons first. How each is staged is invented to fit those words (the sheet lists it).
"""

from __future__ import annotations

import numpy as np

import biped_gait as gaitkit
from biped_blow import centre, place
from keykit import Clip

from martense_degenerate_clips import GAME
from martense_degenerate_poses import bared, carried_to, four, raised, rest, way

MOVES = GAME['moves']


def _short(hit, fr, back):
    """The game's hit sphere's middle on frame `fr`, brought `back` metres toward it across the ground: where talons that need not reach
    its middle are sent, so the forelimb rakes through it still bent rather than snapping straight at the end of its reach."""
    at = centre(hit, fr)
    return at - at * [1.0, 0.0, 1.0] * (back / max(np.linalg.norm(at * [1.0, 0.0, 1.0]), 1e-6))


def _bite(mod, sk, keys, hit, fr, back=0.2):
    """`keys` carried so that its mouth is on the game's hit sphere on frame `fr`, `back` short of its middle (the fangs close in it), but
    never lifted to it."""
    from biped_blow import point
    at = _short(hit, fr, back)
    now = point(mod, sk, keys, 'mouth')
    at[1] = now[1] + min(0.0, at[1] - now[1])  # (carried across the ground and down to it, never lifted: the feet stay on the ground)
    return carried_to(mod, sk, keys, 'mouth', at, hands=False)


def martense_fang(sk, mod):
    """The fang: the snout drawn back and up, the yellow fangs bared (the tell, short), then the head and trunk thrown forward and down
    and the jaws snapped shut on the face; drawn back again, still bared."""
    m, hit = MOVES['martense_fang'], MOVES['martense_fang']['hit']
    f, (h0, h1) = m['frames'], hit['window']
    b = mod.base(sk, hang=False)
    c = Clip('martense_fang', f, base=b)
    r = rest(b)
    c.key(0, **r)
    drawn = bared(dict(r, hips=(0.0, -0.05, -0.05), hips_rot=(0, 0, 0), spine=(-3, 0, 0), chest=(-6, 0, 0), neck=(-8, 0, 0), head=(-14, 0, 0),
                       handL=r['handL'] + [0.03, 0.06, -0.06], handR=r['handR'] + [-0.03, 0.06, -0.06]), 26.0)
    c.key(h0 - 7, ease='smooth', **drawn)
    thrust = dict(r, hips_rot=(10, 0, 0), spine=(4, 0, 0), chest=(4, 0, 0), neck=(-20, 0, 0), head=(-22, 0, 0),
                  handL=r['handL'] + [0.04, 0.02, 0.1], handR=r['handR'] + [-0.04, 0.02, 0.1])
    for fr in range(h0, h1 + 1):  # the jaws open as the head comes and shut on it
        p = (fr - h0) / max(1, h1 - h0)
        keys = _bite(mod, sk, bared(thrust, 30.0 * (1.0 - p) + 2.0), hit, fr)
        c.key(fr, ease='in' if fr == h0 else 'linear', **keys)
        last = keys
    c.key(h1 + 8, ease='out', **bared(dict(last, hips=np.asarray(last['hips']) * [1.0, 1.0, 0.5], neck=(-10, 0, 0), head=(-8, 0, 0)), 10.0))
    c.key(f, ease='smooth', **r)
    gaitkit.stepped(c, mod, m['motion']['window'], m['motion']['distance'], 'R', after=10)
    c.mark(hit0=h0, hit1=h1)
    return c


def martense_claw(sk, mod):
    """The claw: reared up on the bowed legs, the right forelimb drawn high and wide behind it (the tell), then raked down and across
    before it, the talons first ("only a claw. But what a claw!")."""
    m, hit = MOVES['martense_claw'], MOVES['martense_claw']['hit']
    f, (h0, h1) = m['frames'], hit['window']
    b = mod.base(sk, hang=False)
    c = Clip('martense_claw', f, base=b)
    r = rest(b)
    c.key(0, **r)
    reared = bared(dict(r, hips=(0.0, 0.03, -0.04), hips_rot=(-6, -14, 0), spine=(-4, -6, 0), chest=(-8, -16, 4), neck=(-4, 8, 0), head=(-8, 12, 0),
                        handR=np.array([-0.62, 1.38, -0.2]), elbowR=(-0.7, 0.5, -0.6), curlR=(0.0,), thumbR=(0.0,), wristR=(-10, 0, -20),
                        handL=r['handL'] + [0.06, 0.08, 0.04]), 18.0)
    c.key(h0 - 8, ease='smooth', **reared)
    c.key(h0 - 2, ease='smooth', **dict(reared, handR=np.array([-0.66, 1.42, -0.24])))  # held high: the tell
    prev = reared
    for fr in range(h0, h1 + 1):  # the talons go round with the sphere
        p = (fr - h0) / max(1, h1 - h0)
        keys = bared(dict(r, hips=(0.0, -0.06, 0.06), hips_rot=(4, -10 + 34 * p, 0), spine=(2, 0, 0), chest=(4, -14 + 40 * p, -2), neck=(-10, 6 - 12 * p, 0),
                          head=(-10, 8 - 16 * p, 0), handL=r['handL'] + [0.26, 0.08, -0.14], elbowR=(-0.7, -0.2, -0.4), curlR=(0.0,), thumbR=(0.0,),
                          wristR=prev['wristR']), 16.0)
        prev = place(mod, sk, keys, 'R', 'palmR', _short(hit, fr, 0.3), lean=0.15, within=0.25)
        c.key(fr, ease='in' if fr == h0 else 'linear', **prev)
    c.key(h1 + 8, ease='out', **dict(prev, handR=np.array([0.12, 0.68, 0.66]), elbowR=(-0.8, 0.0, -0.4)))  # flung through, low across it
    c.key(h1 + 16, ease='smooth', **bared(dict(r, handR=np.array([-0.32, 0.56, 0.36]), hips_rot=(4, 0, 0)), 8.0))
    c.key(f, ease='smooth', **r)
    gaitkit.stepped(c, mod, m['motion']['window'], m['motion']['distance'], 'L', after=10)
    c.mark(hit0=h0, hit1=h1)
    return c


def _tear_end(b):
    """Where the left talons' tear leaves it: the left arm flung through across it, the right drawn back wide for its own."""
    r = rest(b)
    return bared(dict(r, hips=(0.0, -0.07, 0.05), hips_rot=(5, -14, 0), spine=(2, -6, 0), chest=(3, -14, 2), neck=(-10, 6, 0), head=(-10, 8, 0),
                      handL=np.array([-0.1, 0.55, 0.62]), elbowL=(0.8, 0.0, -0.4), handR=np.array([-0.66, 0.86, -0.1]), elbowR=(-0.8, 0.3, -0.6),
                      curlL=(10.0,), curlR=(0.0,), thumbR=(0.0,)), 14.0)


def _tear2_end(b):
    """Where the right talons' tear leaves it: the right arm through across it, the trunk low and turned, the head already coming."""
    r = rest(b)
    return bared(dict(r, hips=(0.0, -0.1, 0.06), hips_rot=(7, 12, 0), spine=(3, 6, 0), chest=(4, 14, -2), neck=(-14, -6, 0), head=(-14, -8, 0),
                      handR=np.array([0.24, 0.52, 0.6]), elbowR=(-0.8, 0.0, -0.4), handL=np.array([0.62, 0.72, 0.02]), elbowL=(0.8, 0.3, -0.6),
                      curlL=(16.0,), curlR=(10.0,)), 18.0)


def _tear(sk, mod, name, s, start, end, lead):
    """One of the two tears: the `s` forelimb drawn back low and wide (the tell: the shoulders low, one then the other), then raked
    across before it, the talons first, to `end`."""
    m, hit = MOVES[name], MOVES[name]['hit']
    f, (h0, h1) = m['frames'], hit['window']
    b = mod.base(sk, hang=False)
    c = Clip(name, f, base=b)
    sign = 1.0 if s == 'L' else -1.0
    c.key(0, **start)
    if np.asarray(start['hand' + s])[1] < 0.7:  # (from the carried pose: the hand brought out from before the knee first)
        c.key(max(2, h0 - 14), ease='smooth', **dict(start, **{'hand' + s: np.array([0.56 * sign, 0.62, 0.32]), 'elbow' + s: (1.0 * sign, 0.2, -0.4)}))
    drawn = bared(dict(start, hips=(0.0, -0.08, 0.0), hips_rot=(4, 12 * sign, 0), spine=(2, 6 * sign, 0), chest=(3, 16 * sign, 0),
                       neck=(-10, -6 * sign, 0), head=(-10, -8 * sign, 0), **{'hand' + s: np.array([0.66 * sign, 0.86, -0.1]),
                                                                           'elbow' + s: (0.8 * sign, 0.3, -0.6), 'curl' + s: (0.0,), 'thumb' + s: (0.0,)}), 16.0)
    if s == 'L':  # (the right hand drawn out to its side and back, out of the left forelimb's way across it)
        drawn.update(handR=np.asarray(start['handR'], float) + [-0.24, 0.08, -0.14])
    if s == 'R':  # (the left arm, flung across by the first tear, brought back out to its side and out of the right's way)
        drawn.update(handL=np.array([0.62, 0.7, 0.06]), elbowL=(0.8, 0.3, -0.6))
    c.key(h0 - 6, ease='smooth', **drawn)
    prev = drawn
    for fr in range(h0, h1 + 1):
        p = (fr - h0) / max(1, h1 - h0)
        keys = bared(dict(drawn, hips=(0.0, -0.08, 0.06), hips_rot=(4, (12 - 26 * p) * sign, 0), chest=(3, (16 - 30 * p) * sign, 0),
                          neck=(-10, (-6 + 12 * p) * sign, 0), head=(-10, (-8 + 16 * p) * sign, 0), **{'elbow' + s: (0.7 * sign, -0.2, -0.4),
                                                                                                    'wrist' + s: prev['wrist' + s]}), 16.0)
        prev = place(mod, sk, keys, s, 'palm' + s, _short(hit, fr, 0.3), lean=0.15, within=0.25)
        c.key(fr, ease='in' if fr == h0 else 'linear', **prev)
    c.key(f, ease='out', **end)
    gaitkit.stepped(c, mod, m['motion']['window'], m['motion']['distance'], lead, after=min(8, f - m['motion']['window'][1] - 1))
    c.mark(hit0=h0, hit1=h1)
    return c


def martense_tear(sk, mod):
    b = mod.base(sk, hang=False)
    return _tear(sk, mod, 'martense_tear', 'L', rest(b), _tear_end(b), 'L')


def martense_tear_2(sk, mod):
    b = mod.base(sk, hang=False)
    return _tear(sk, mod, 'martense_tear_2', 'R', _tear_end(b), _tear2_end(b), 'R')


def martense_tear_3(sk, mod):
    """From the second tear it comes in low with the teeth, a breath late, and worries what it bites, the head shaken from side to
    side ("chewed and gouged"), the forelimbs gripping either side; then it gathers itself up."""
    m, hit = MOVES['martense_tear_3'], MOVES['martense_tear_3']['hit']
    f, (h0, h1) = m['frames'], hit['window']
    b = mod.base(sk, hang=False)
    c = Clip('martense_tear_3', f, base=b)
    r = rest(b)
    start = _tear2_end(b)
    c.key(0, **start)
    low = bared(dict(r, hips=(0.0, -0.16, -0.04), hips_rot=(10, 0, 0), spine=(3, 0, 0), chest=(3, 0, 0), neck=(-14, 0, 0), head=(-18, 0, 0),
                     handL=np.array([0.58, 0.54, 0.46]), handR=np.array([-0.56, 0.5, 0.46]), elbowL=(1.0, 0.2, -0.4), elbowR=(-1.0, 0.2, -0.4)), 28.0)
    c.key(h0 - 10, ease='smooth', **low)
    c.key(h0 - 3, ease='smooth', **bared(dict(low, hips=(0.0, -0.18, -0.06)), 32.0))  # held, the jaws wide: late
    lunge = dict(r, hips=(0.0, -0.14, 0.0), hips_rot=(16, 0, 0), spine=(5, 0, 0), chest=(4, 0, 0), neck=(-26, 0, 0), head=(-26, 0, 0),
                 handL=np.array([0.36, 0.42, 0.66]), handR=np.array([-0.36, 0.42, 0.66]), elbowL=(0.9, 0.2, -0.4), elbowR=(-0.9, 0.2, -0.4),
                 curlL=(30.0,), curlR=(30.0,))
    for fr in range(h0, h1 + 1):  # the jaws on it, worried from side to side
        p = (fr - h0) / max(1, h1 - h0)
        shake = 12.0 * np.sin(np.pi * 2.0 * p)
        keys = _bite(mod, sk, bared(dict(lunge, head=(-26, shake, shake * 0.4)), 26.0 * (1.0 - p) + 4.0), hit, fr, back=0.25)
        c.key(fr, ease='in' if fr == h0 else 'linear', **keys)
        last = keys
    c.key(h1 + 6, ease='smooth', **bared(dict(last, head=(-22, -10, -4)), 6.0))
    c.key(h1 + 12, ease='smooth', **bared(dict(last, head=(-20, 8, 3)), 4.0))  # chewing
    c.key(h1 + 24, ease='smooth', **bared(way(last, r, 0.6), 8.0))
    c.key(f, ease='smooth', **r)
    gaitkit.stepped(c, mod, m['motion']['window'], m['motion']['distance'], 'R', after=12, roll=12.0)
    c.mark(hit0=h0, hit1=h1)
    return c


def martense_drop(sk, mod):
    """The drop: down flat on all four, the haunches gathered (the tell), a long low spring off the hind legs where the game carries it,
    the talons flung out first onto the prey, and down on all four on it; up again onto the bowed legs."""
    m, hit = MOVES['martense_drop'], MOVES['martense_drop']['hit']
    f, (h0, h1), (g0, g1) = m['frames'], hit['window'], m['motion']['window']
    b = mod.base(sk, hang=False)
    c = Clip('martense_drop', f, base=b)
    r = rest(b)
    c.key(0, **r)
    c.key(10, ease='smooth', **way(r, four(b), 0.6))
    flat = bared(four(b, low=0.08, head=6.0), 10.0)
    c.key(18, ease='smooth', **flat)  # flat on all four: the tell
    c.key(g0 - 1, ease='smooth', **bared(dict(flat, hips=np.asarray(flat['hips']) + [0.0, -0.04, -0.06]), 12.0))
    off = bared(dict(four(b, head=10.0), hips=(0.0, -0.06, 0.12), hips_rot=(14, 0, 0), handL=np.array([0.3, 0.6, 0.66]), handR=np.array([-0.3, 0.6, 0.66]),
                     wristL=(-10, 0, 0), wristR=(-10, 0, 0), curlL=(0.0,), curlR=(0.0,), thumbL=(0.0,), thumbR=(0.0,), toeL=(30.0,), toeR=(30.0,)), 24.0)
    c.key(g0 + 2, ease='in', **off)  # off the hind legs
    air = dict(off, toeL=(0.0,), toeR=(0.0,), footL_rot=(-16, 0, 0), footR_rot=(-16, 0, 0), kneeL=(0.8, 0.0, 0.7), kneeR=(-0.8, 0.0, 0.7))
    c.key(h0 - 4, ease='out', **raised(air, 0.2))  # low through the air, the talons first
    for fr in range(h0, h1 + 1):
        p = (fr - h0) / max(1, h1 - h0)
        keys = raised(air, 0.16 * (1.0 - p))
        mid = centre(hit, fr)
        keys = place(mod, sk, keys, 'L', 'clawL', mid + [0.28, -0.1 - 0.1 * p, -0.05], lean=0.15, within=0.2)
        keys = place(mod, sk, keys, 'R', 'clawR', mid + [-0.28, -0.1 - 0.1 * p, -0.05], lean=0.15, within=0.2)
        c.key(fr, ease='linear', **keys)
        last = keys
    c.key(h1 + 6, ease='out', **bared(four(b, low=0.06, head=8.0), 20.0))  # down on all four on it
    c.key(h1 + 16, ease='smooth', **bared(four(b, head=4.0), 10.0))
    c.key(h1 + 26, ease='smooth', **way(four(b), r, 0.55))
    c.key(f, ease='smooth', **r)
    c.mark(hit0=h0, hit1=h1, leap=g0, land=h1)
    return c


def made():
    return (martense_fang, martense_claw, martense_tear, martense_tear_2, martense_tear_3, martense_drop)
