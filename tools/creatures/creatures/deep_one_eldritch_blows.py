"""
The eldritch Deep One's close blows (docs/creature_models/deep_one.md, "Its eldritch form"): the Deep One's moves on the same frames (data/foeMovesLesser.ts),
struck as this body strikes, from a toad's squat. What strikes is held inside the game's hit sphere on every frame the simulation opens it (check.py). The
rake leans on one paw and sweeps the other flat across, its webs spread; the drag rears to its whole height with both paws wide and claps them on the prey,
then hops back with what it holds; the flail beats both paws down, and it falls after them on its belly; the hop is a toad's leap. Each paw faces the way it
goes: the palm before it across, down as it comes down, in as it seizes (the author, 2026-12-20). The staging is invented to fit the tale's words.
"""

from __future__ import annotations

from math import cos, pi, radians, sin

import numpy as np

import biped_gait as gaitkit
from biped_blow import centre, place, polar, rested
from hands_facing import facing
from keykit import Clip

from deep_one_eldritch_clips import GAME
from deep_one_eldritch_poses import CLUTCH, DOWN, OUT, added, drooped, gills, leapt, mixed, pair, raised, reared, rest, sunk

MOVES = GAME['moves']


def begun(sk, mod, name):
    """A blow's clip, its first key the squat: (the clip, the move, its hit or nothing, the squat's channels, the base pose)."""
    m = MOVES[name]
    b = mod.base(sk, hang=False)
    c = Clip(name, m['frames'], base=b)
    r = rest(b)
    c.key(0, **r)
    return c, m, m.get('hit'), r, b


def across(bearing, down=-0.15):
    """A paw sweeping from its right to its left, at `bearing`: the palm the way it goes, the claws outward from the body."""
    a = radians(bearing)
    return facing((cos(a), -0.1, sin(a)), (-sin(a), down, cos(a)))


def deep_rake(sk, mod):
    """Its weight goes over onto the left paw and the right is drawn back, open (the tell); then raked flat across before it, and slapped down."""
    c, m, hit, r, b = begun(sk, mod, 'deep_rake')
    h0, h1 = hit['window']
    drawn = gills(added(r, hips=(0.03, 0.07, 0.0), hips_rot=(-9, -9, 3), spine=(-2, -6, 0), chest=(-4, -15, 4), neck=(4, 8, 0), head=(6, 18, -4), jaw=(9, 0, 0)), 14.0, 8.0)
    drawn.update(handR=np.array([-0.98, 1.10, 0.02]), elbowR=np.array([-0.7, -0.5, -0.7]), faceR=facing((0.2, 0.1, 1.0), (-0.9, 0.55, -0.1)), curlR=np.array([-8.0]), thumbR=np.array([-10.0]))
    c.key(5, ease='smooth', **mixed(r, drawn, 0.35))
    c.key(h0 - 5, ease='smooth', **drawn)
    c.key(h0 - 3, ease='smooth', **added(drawn, hips=(0.0, 0.005, -0.01), handR=(-0.02, 0.03, -0.03), chest=(0, -2, 0)))
    for f in range(h0, h1 + 1):
        p = (f - h0) / (h1 - h0)
        a = hit['arc'][0] + (hit['arc'][1] - hit['arc'][0]) * p
        keys = gills(added(r, hips=(0.02 - 0.05 * p, 0.12, 0.05), hips_rot=(-3, -6 + 24 * p, -1), spine=(0, -4 + 9 * p, 0), chest=(2, -12 + 24 * p, -3), neck=(0, 6 - 14 * p, 0),
                           head=(2, 14 - 32 * p, 2), jaw=(15, 0, 0)), 22.0, 2.0)
        keys.update(elbowL=np.array(OUT), kneeL=np.array([1.0, 0.3, -0.5]), elbowR=np.array([-0.8, 0.1 - 0.4 * p, -0.5]), faceR=across(a), curlR=np.array([-14.0]), thumbR=np.array([-14.0]))
        keys = place(mod, sk, keys, 'R', 'palmR', centre(hit, f), lean=0.14, within=0.2)
        c.key(f, ease='in' if f == h0 else 'linear', **keys)
        last = keys
    through = dict(added(last, chest=(4, 4, 0), hips=(0.0, -0.01, 0.02), head=(-2, 4, 0)), handR=np.array([0.24, 0.62, 0.90]), faceR=facing((0.55, -0.8, 0.0), (0.35, -0.35, 0.9)), curlR=np.array([4.0]))
    c.key(h1 + 5, ease='out', **through)
    low = added(dict(r, elbowL=np.array(OUT)), hips=(0.0, -0.03, 0.03), hips_rot=(5, 3, 0), chest=(3, 6, 0), head=(0, -5, 0), handR=(0.10, 0.14, 0.12))
    c.key(h1 + 12, ease='smooth', **gills(dict(low, faceR=drooped(r['faceR'], low['handR'][1], 0.35)), 8.0, 8.0))
    c.key(h1 + 16, ease='smooth', **added(r, hips=(0.0, -0.02, 0.0), chest=(1.5, 0, 0)))
    c.key(m['frames'], ease='smooth', **r)
    _stepped(c, mod, m, 'R', after=9)
    c.mark(hit0=h0, hit1=h1)
    return c


def _stepped(c, mod, m, lead, after, lift=0.08):
    """The haunches step with the ground the game carries it over, and the left paw, which its weight is on, goes along with a short step of its own."""
    w0, w1 = m['motion']['window']
    gaitkit.stepped(c, mod, (w0, w1), m['motion']['distance'], lead, after=after, lift=lift)

    def layer(f, ch):
        p = (f - w0) / (w1 - w0)
        if 0.0 < p < 1.0:
            ch.add('handL', (0.0, 0.07 * sin(pi * p), 0.02 * sin(pi * p)))
    c.layer(layer)


def deep_drag(sk, mod):
    """It rears to its whole height, the white belly bare and both paws wide (the tell, long and plain), claps them on the prey, and hops back toward the water
    hugging what it holds."""
    c, m, hit, r, b = begun(sk, mod, 'deep_drag')
    (h0, h1), (g0, g1) = hit['window'], m['motion']['window']
    c.key(7, ease='smooth', **sunk(b, 0.04))  # down first, to rise
    wide = gills(dict(reared(b), jaw=np.array([20.0, 0, 0]), **pair('hand', (0.98, 1.40, 0.36)), **pair('face', facing((-0.35, -0.1, 1.0), (0.45, 1.0, 0.3)))), 30.0, 16.0)
    c.key(19, ease='smooth', **dict(wide, handR=np.array([-0.94, 1.30, 0.40])))
    c.key(h0 - 5, ease='smooth', **added(wide, hips=(0.0, 0.03, -0.03), chest=(-4, 0, 0), head=(-5, 0, 0), handL=(0.03, 0.05, -0.05), handR=(-0.03, 0.05, -0.05)))
    for f in range(h0, h1 + 1):  # the paws clap in on it from either side, the right a little before the left
        p = (f - h0) / (h1 - h0)
        keys = gills(added(reared(b, 0.7 - 0.5 * p), hips=(0.0, 0.0, 0.16), hips_rot=(12 + 6 * p, 0, 0), spine=(6, 0, 0), chest=(8, 3 - 6 * p, 0), neck=(-9, 0, 0), head=(-14, 0, 0),
                           jaw=(26, 0, 0)), 24.0, 4.0)
        keys.update(**pair('elbow', (0.95, 0.1, -0.35)), **pair('face', CLUTCH), **pair('curl', (0.0 + 30.0 * p,)), **pair('thumb', (0.0 + 20.0 * p,)))
        for s, x, late in (('R', 1.0, 0.0), ('L', -1.0, 0.18)):
            bearing = x * (40.0 - 27.0 * min(1.0, max(0.0, p * 1.25 - late)))
            keys = place(mod, sk, keys, s, 'palm' + s, polar(bearing, hit['reach'], hit['height'] + 0.04 * x), lean=0.12, within=0.22)
        c.key(f, ease='in' if f == h0 else 'linear', **keys)
        last = keys
    clasped = dict(mixed(last, sunk(b, 0.0), 0.75), **pair('hand', (0.33, 0.62, 0.62)), **pair('elbow', (1.0, 0.0, -0.3)), **pair('face', facing((-0.9, 0.1, -0.35), (-0.25, 0.2, 1.0))),
                   **pair('curl', (56.0,)), **pair('thumb', (36.0,)), jaw=np.array([12.0, 0, 0]))
    c.key(g0 + 3, ease='smooth', **clasped)  # drawn in under the jaw, down into the haunches
    back = {s: np.asarray(r[s], float) + [0.0, 0.22, 0.06] for s in ('footL', 'footR')}
    c.key((g0 + g1) // 2 + 1, ease='out', **dict(added(clasped, hips=(0.0, 0.27, -0.02), hips_rot=(-10, 0, 0), handL=(0, 0.2, 0), handR=(0, 0.2, 0)), **back, footL_rot=(14.0, 0, 0), footR_rot=(20.0, 0, 0)))
    c.key(g1, ease='in', **added(clasped, hips=(0.0, 0.0, 0.0), hips_rot=(3, 0, 0)))
    c.key(g1 + 5, ease='out', **gills(added(clasped, hips=(0.0, -0.035, 0.0), hips_rot=(6, 0, 0), head=(5, 0, 0)), 18.0, 6.0))
    c.key(g1 + 15, ease='smooth', **gills(added(clasped, hips_rot=(2, 0, 0), head=(-3, 7, 3), handL=(0.0, -0.03, 0.0)), 10.0, 10.0))
    c.key(g1 + 22, ease='smooth', **added(r, hips=(0.0, 0.03, 0.02), chest=(2, 0, 0), handL=(0.02, 0.12, 0.05), handR=(-0.02, 0.20, 0.05), curlR=(8.0,)))
    c.key(m['frames'], ease='smooth', **r)
    c.mark(hit0=h0, hit1=h1, leap=g0, land=g1)
    return c


def _flail_end(b):
    """Where the flail leaves it: over its paws, the weight thrown forward onto them. What the fall onto the prey begins from."""
    return gills(added(rest(b), hips=(0.0, 0.05, 0.10), hips_rot=(5, 0, 0), chest=(4, 0, 0), head=(-4, 0, 0), jaw=(12, 0, 0), handL=(-0.02, 0.02, 0.16), handR=(0.02, 0.02, 0.18)), 16.0, 4.0)


def deep_flail(sk, mod):
    """Both paws thrown up over its head, one after the other (the tell), and beaten down before it, the left close behind the right."""
    c, m, hit, r, b = begun(sk, mod, 'deep_flail')
    h0, h1 = hit['window']
    up = gills(dict(added(reared(b, 0.55), chest=(-4, 0, 0), head=(-4, 0, 0), jaw=(18, 0, 0)), handL=np.array([0.66, 1.58, 0.16]), handR=np.array([-0.72, 1.74, 0.10]),
                    **pair('elbow', (0.9, -0.2, -0.3)), **pair('face', facing((0.0, 0.15, 1.0), (0.15, 1.0, -0.2)))), 24.0, 6.0)
    c.key(9, ease='smooth', **dict(mixed(r, up, 0.72), handR=np.array([-0.80, 1.52, 0.20])))
    c.key(h0 - 6, ease='smooth', **up)
    c.key(h0 - 4, ease='smooth', **added(up, hips=(0.0, 0.02, -0.02), handL=(0.0, 0.10, -0.04), chest=(-2, 0, 0)))
    for f in range(h0, h1 + 1):
        p = (f - h0) / (h1 - h0)
        a = hit['arc'][0] + (hit['arc'][1] - hit['arc'][0]) * p
        keys = gills(added(reared(b, 0.45 - 0.3 * p), hips=(0.0, 0.0, 0.16), hips_rot=(14 + 6 * p, -5 + 10 * p, 0), spine=(6, 0, 0), chest=(6 + 4 * p, -7 + 14 * p, 0), neck=(-12, 0, 0),
                           head=(-16, 0, 0), jaw=(20, 0, 0)), 20.0, 4.0)
        keys.update(**pair('elbow', (0.95, -0.1, -0.35)), **pair('face', DOWN), **pair('curl', (-10.0,)), **pair('thumb', (-10.0,)))
        keys = place(mod, sk, keys, 'R', 'palmR', polar(max(a, 24.0), hit['reach'], hit['height'] + 0.08 - 0.36 * p))
        keys = place(mod, sk, keys, 'L', 'palmL', polar(min(a, -24.0), hit['reach'], hit['height'] + 0.24 - 0.40 * p))
        c.key(f, ease='in' if f == h0 else 'linear', **keys)
    c.key(m['frames'], ease='out', **_flail_end(b))
    _stepped(c, mod, m, 'L', after=min(6, m['frames'] - m['motion']['window'][1] - 1))
    c.mark(hit0=h0, hit1=h1)
    return c


def deep_flail_2(sk, mod):
    """From the flail it throws itself after its paws and comes down on the prey with its whole belly, and sits back up off it."""
    c, m, hit, r, b = begun(sk, mod, 'deep_flail_2')
    c.keys.clear()
    (h0, h1), (g0, g1) = hit['window'], m['motion']['window']
    start = _flail_end(b)
    c.key(0, **start)
    c.key(g0 - 8, ease='smooth', **gills(added(sunk(b, 0.05), jaw=(10, 0, 0)), 12.0, 14.0))  # gathered back on its haunches
    c.key(g0 - 2, ease='smooth', **gills(added(sunk(b, 0.07), jaw=(8, 0, 0)), 10.0, 18.0))
    c.key(g0 + 3, ease='in', **gills(added(leapt(b, 0.20), jaw=(24, 0, 0)), 26.0, 0.0))
    for f in range(h0, h1 + 1):  # down on it, the paws wide, the belly after them
        p = (f - h0) / (h1 - h0)
        keys = gills(added(raised(leapt(b, 0.0), 0.13 * (1.0 - p)), hips=(0.0, -0.22 * p, 0.05), hips_rot=(-4.0 * p, 0, 0), jaw=(26, 0, 0), footL=(0.05 * p, -0.10 * p, 0.10 * p),
                           footR=(-0.05 * p, -0.10 * p, 0.10 * p), footL_rot=(-20 * p, 8 * p, 0), footR_rot=(-20 * p, -8 * p, 0)), 26.0, 0.0)
        mid = centre(hit, f)
        for s, x in (('L', 1.0), ('R', -1.0)):
            keys = place(mod, sk, keys, s, 'palm' + s, mid + [(0.36 + 0.06 * p) * x, -0.28 - 0.26 * p, -0.02], within=0.2)
        c.key(f, ease='linear', **keys)
        last = keys
    flat = dict(last, hips=np.array([0.0, -0.86, 0.04]), hips_rot=np.array([27.0, 0, 0]), spine=np.array([-2.0, 0, 0]), chest=np.array([0.0, 0, 0]), neck=np.array([-12.0, 0, 0]),
                head=np.array([-16.0, 0, 0]), **pair('hand', (0.66, 0.13, 0.64)), **pair('elbow', OUT), **pair('face', mod.FLAT['L']), **pair('curl', (-36.0,)),
                **pair('thumb', (-12.0,)), footL=r['footL'] + [0.18, 0.08, -0.34], footR=r['footR'] + [-0.18, 0.08, -0.34], footL_rot=np.array([12.0, 16, 0]), footR_rot=np.array([12.0, -16, 0]),
                **pair('knee', (1.0, 0.3, -0.5)))
    flat = rested(mod, sk, b, flat)
    c.key(h1 + 5, ease='out', **gills(added(flat, jaw=(-8, 0, 0)), 30.0, 14.0))  # flat on its belly, everything spread by the weight
    c.key(h1 + 13, ease='smooth', **gills(added(flat, hips=(0.0, 0.02, -0.02), head=(-4, 6, 2), jaw=(-14, 0, 0)), 16.0, 6.0))
    c.key(h1 + 24, ease='smooth', **gills(added(dict(mixed(flat, r, 0.6), **pair('elbow', OUT)), hips=(0.0, 0.08, 0.0), jaw=(-10, 0, 0), handL=(0.0, 0.05, 0.0)), 8.0, 10.0))
    c.key(m['frames'], ease='smooth', **r)
    c.mark(hit0=h0, hit1=h1, leap=g0, land=h0)
    return c


def deep_hop(sk, mod):
    """A toad's leap: down into its haunches with the pouch filling (the tell), thrown long and low off both feet where the game carries it, the paws first
    onto the prey, and down on all four with the weight run through it."""
    c, m, hit, r, b = begun(sk, mod, 'deep_hop')
    (h0, h1), (g0, g1) = hit['window'], m['motion']['window']
    low = gills(added(sunk(b, 0.06), head=(-3, 0, 0)), 10.0, 22.0)
    c.key(12, ease='smooth', **low)
    c.key(g0 - 3, ease='smooth', **gills(added(sunk(b, 0.08), hips=(0.0, 0.0, -0.03), head=(-5, 0, 0), handL=(0.0, 0.03, -0.02), handR=(0.0, 0.05, -0.02)), 6.0, 30.0))
    off = gills(added(mixed(r, leapt(b, 0.12), 0.7), hips_rot=(-24, 0, 0), jaw=(16, 0, 0)), 22.0, 6.0)
    off.update(footL=r['footL'] + [0.0, 0.26, -0.18], footR=r['footR'] + [0.0, 0.24, -0.16], footL_rot=np.array([38.0, 0, 0]), footR_rot=np.array([32.0, 0, 0]))
    c.key(g0 + 2, ease='in', **off)
    c.key(h0 - 1, ease='linear', **gills(added(leapt(b, 0.28), hips_rot=(-10, 0, 0), jaw=(24, 0, 0)), 30.0, 0.0))
    for f in range(h0, h1 + 1):
        p = (f - h0) / (h1 - h0)
        keys = gills(added(leapt(b, 0.28 * (1.0 - p) ** 1.2), hips_rot=(-8 + 14 * p, 0, 0), hips=(0.0, -0.08 * p, 0.0), jaw=(24, 0, 0)), 30.0 - 8.0 * p, 0.0)
        mid = centre(hit, f)
        for s, x in (('L', 1.0), ('R', -1.0)):
            keys = place(mod, sk, keys, s, 'palm' + s, mid + [0.30 * x, -0.16 - 0.34 * p, 0.02], within=0.2)
        c.key(f, ease='linear', **keys)
        last = keys
    down = gills(added(r, hips=(0.0, 0.02, 0.08), hips_rot=(16, 0, 0), spine=(4, 0, 0), chest=(6, 0, 0), neck=(-7, 0, 0), head=(-6, 0, 0), jaw=(14, 0, 0), handL=(0.06, 0.0, 0.24), handR=(-0.06, 0.0, 0.24),
                       footL=(0.02, 0.10, -0.06), footR=(-0.02, 0.13, -0.10), footL_rot=(14, 0, 0), footR_rot=(18, 0, 0)), 26.0, 12.0)
    c.key(h1 + 4, ease='out', **down)  # the paws take it, the rump still coming
    c.key(h1 + 10, ease='smooth', **gills(added(sunk(b, 0.06), hips=(0.0, 0.0, 0.08), handL=(0.05, 0.0, 0.16), handR=(-0.05, 0.0, 0.16)), 18.0, 16.0))
    c.key(h1 + 20, ease='smooth', **gills(added(r, hips=(0.0, 0.025, 0.02), chest=(-2, 0, 0), head=(-3, 0, 0), handL=(0.02, 0.06, 0.06), handR=(-0.03, 0.0, 0.10)), 8.0, 4.0))
    c.key(m['frames'], ease='smooth', **r)
    c.mark(hit0=h0, hit1=h1, leap=g0, land=h1)
    return c


def made():
    return (deep_rake, deep_drag, deep_flail, deep_flail_2, deep_hop)
