"""
The Deep One's close blows (docs/creature_models/deep_one.md; data/foeMovesLesser.ts), each on its move's frames, what strikes held
inside the game's hit sphere on every frame the simulation opens it (check.py). The tale gives "their long paws were webbed", "the bobbing
heads and flailing arms", "They hopped irregularly, sometimes on two legs and sometimes on four", "flopping, hopping", and "Them things
liked human sacrifices": the rake is one long paw raked across, claws first; the drag both paws seizing, then a hop back toward the water
with what they hold; the flail both arms flailed down, then (`deep_flail_2`) a hop in onto all four over the prey; the hop a long low
leap, the paws first. How each is staged is invented to fit those words (the sheet lists it).
"""

from __future__ import annotations

import numpy as np

import biped_gait as gaitkit
from biped_blow import centre, place, polar
from keykit import Clip

from deep_one_clips import GAME
from deep_one_poses import four, gills, raised, rest, way

MOVES = GAME['moves']


def _feet(r, up=0.0, ahead=0.0):
    """Both feet lifted `up` and carried `ahead` of where they stand (a hop: the game carries the body, the feet leave the ground)."""
    return {s: np.asarray(r[s], float) + [0.0, up, ahead] for s in ('footL', 'footR')}


def deep_rake(sk, mod):
    """The rake: drawn back to its right in the crouch (the tell, narrow and quick), the right paw raked across before it, claws first."""
    m, hit = MOVES['deep_rake'], MOVES['deep_rake']['hit']
    f, (h0, h1) = m['frames'], hit['window']
    b = mod.base(sk, hang=False)
    c = Clip('deep_rake', f, base=b)
    r = rest(b)
    c.key(0, **r)
    drawn = gills(dict(r, hips=(0.0, -0.05, -0.02), hips_rot=(4, -10, 0), chest=(2, -16, 2), head=(-4, 10, 0), jaw=(10, 0, 0), handR=np.array([-0.62, 1.2, -0.12]),
                       elbowR=(-0.8, 0.3, -0.6), curlR=(0.0,), thumbR=(0.0,), wristR=(0, 0, -20)), 10.0, 4.0)
    c.key(h0 - 6, ease='smooth', **drawn)
    prev = drawn
    for fr in range(h0, h1 + 1):  # the claws go round with the sphere
        p = (fr - h0) / max(1, h1 - h0)
        keys = gills(dict(r, hips=(0.0, -0.06, 0.05), hips_rot=(8, -8 + 30 * p, 0), spine=(4, 0, 0), chest=(6, -12 + 40 * p, -2), head=(-8, 8 - 16 * p, 0), jaw=(14, 0, 0),
                          elbowR=(-0.7, -0.2, -0.4), curlR=(0.0,), thumbR=(0.0,), wristR=prev['wristR']), 14.0, 4.0)
        prev = place(mod, sk, keys, 'R', 'clawR', centre(hit, fr), toward=polar(hit['arc'][0] + (hit['arc'][1] - hit['arc'][0]) * p - 40, 1.0, 0.0), bone='handR',
                     lean=0.15, within=0.2)
        c.key(fr, ease='in' if fr == h0 else 'linear', **prev)
    c.key(h1 + 7, ease='out', **dict(prev, handR=np.array([0.05, 0.78, 0.62]), elbowR=(-0.8, 0.0, -0.4)))  # brought down and back low, under the head
    c.key(h1 + 14, ease='smooth', **dict(r, handR=np.array([-0.38, 0.82, 0.36])))
    c.key(f, ease='smooth', **r)
    gaitkit.stepped(c, mod, m['motion']['window'], m['motion']['distance'], 'R', after=10)
    c.mark(hit0=h0, hit1=h1)
    return c


def deep_drag(sk, mod):
    """The drag: both paws raised wide (the tell), brought in together on the prey, and a hop back toward the water with what they hold."""
    m, hit = MOVES['deep_drag'], MOVES['deep_drag']['hit']
    f, (h0, h1), (g0, g1) = m['frames'], hit['window'], m['motion']['window']
    b = mod.base(sk, hang=False)
    c = Clip('deep_drag', f, base=b)
    r = rest(b)
    c.key(0, **r)
    wide = gills(dict(r, hips=(0.0, -0.02, -0.04), hips_rot=(-4, 0, 0), chest=(-8, 0, 0), neck=(-2, 0, 0), head=(-6, 0, 0), jaw=(18, 0, 0),
                      handL=np.array([0.72, 1.42, 0.2]), handR=np.array([-0.72, 1.42, 0.2]), elbowL=(0.6, -0.6, -0.4), elbowR=(-0.6, -0.6, -0.4),
                      curlL=(0.0,), curlR=(0.0,), thumbL=(0.0,), thumbR=(0.0,)), 22.0, 10.0)
    c.key(16, ease='smooth', **wide)
    c.key(h0 - 5, ease='smooth', **dict(wide, handL=np.array([0.76, 1.46, 0.16]), handR=np.array([-0.76, 1.46, 0.16])))  # held wide: the tell
    for fr in range(h0, h1 + 1):  # the paws close on it from either side
        p = (fr - h0) / max(1, h1 - h0)
        a = hit['arc'][0] + (hit['arc'][1] - hit['arc'][0]) * p
        keys = gills(dict(r, hips=(0.0, -0.1, 0.1), hips_rot=(14, 0, 0), spine=(6, 0, 0), chest=(8, 0, 0), neck=(-12, 0, 0), head=(-14, 0, 0), jaw=(20, 0, 0),
                          elbowL=(0.9, 0.2, -0.4), elbowR=(-0.9, 0.2, -0.4), curlL=(20.0 + 30 * p,), curlR=(20.0 + 30 * p,), thumbL=(10.0,), thumbR=(10.0,)), 16.0, 6.0)
        keys = place(mod, sk, keys, 'R', 'palmR', polar(max(a, 10.0), hit['reach'], hit['height']), lean=0.12, within=0.25)
        keys = place(mod, sk, keys, 'L', 'palmL', polar(min(a, -10.0), hit['reach'], hit['height']), lean=0.12, within=0.25)
        c.key(fr, ease='in' if fr == h0 else 'linear', **keys)
        last = keys
    held = dict(last, handL=np.array([0.24, 1.0, 0.56]), handR=np.array([-0.24, 1.0, 0.56]), curlL=(60.0,), curlR=(60.0,))  # what they hold, drawn in
    c.key(g0 + 3, ease='smooth', **dict(held, hips=(0.0, -0.16, 0.04), hips_rot=(16, 0, 0)))  # down into the haunches
    c.key((g0 + g1) // 2 + 2, ease='out', **dict(held, hips=(0.0, 0.08, -0.04), hips_rot=(4, 0, 0), **_feet(r, 0.14, 0.04)))  # back off both feet
    c.key(g1, ease='in', **dict(held, hips=(0.0, -0.14, 0.02), hips_rot=(12, 0, 0)))  # and down
    c.key(g1 + 12, ease='smooth', **gills(dict(held, hips=(0.0, -0.08, 0.02), jaw=(10, 0, 0)), 10.0, 4.0))
    c.key(f, ease='smooth', **r)
    c.mark(hit0=h0, hit1=h1, leap=g0, land=g1)
    return c


def _flail_end(b):
    """Where the flail leaves it, the paws flung down before it and the haunches drawn under: what the hop onto the prey begins from."""
    r = rest(b)
    return gills(dict(r, hips=(0.0, -0.14, 0.06), hips_rot=(16, 0, 0), spine=(6, 0, 0), chest=(6, 0, 0), neck=(-12, 0, 0), head=(-14, 0, 0), jaw=(14, 0, 0),
                      handL=np.array([0.5, 0.8, 0.5]), handR=np.array([-0.5, 0.8, 0.5]), elbowL=(0.9, 0.2, -0.4), elbowR=(-0.9, 0.2, -0.4)), 14.0, 4.0)


def deep_flail(sk, mod):
    """The flail: both arms up (the tell), then flailed down before it, wide apart so that they sweep the arc between them without
    crossing ("the bobbing heads and flailing arms")."""
    m, hit = MOVES['deep_flail'], MOVES['deep_flail']['hit']
    f, (h0, h1) = m['frames'], hit['window']
    b = mod.base(sk, hang=False)
    c = Clip('deep_flail', f, base=b)
    r = rest(b)
    c.key(0, **r)
    up = gills(dict(r, hips=(0.0, 0.0, -0.03), hips_rot=(-4, 0, 0), chest=(-8, 0, 0), neck=(-2, 0, 0), head=(-8, 0, 0), jaw=(16, 0, 0),
                    handL=np.array([0.72, 1.76, 0.02]), handR=np.array([-0.72, 1.76, 0.02]), elbowL=(0.8, -0.3, -0.4), elbowR=(-0.8, -0.3, -0.4),
                    curlL=(0.0,), curlR=(0.0,)), 18.0, 6.0)
    c.key(h0 - 7, ease='smooth', **up)
    for fr in range(h0, h1 + 1):
        p = (fr - h0) / max(1, h1 - h0)
        a = hit['arc'][0] + (hit['arc'][1] - hit['arc'][0]) * p
        keys = gills(dict(r, hips=(0.0, -0.06, 0.16), hips_rot=(14, -6 + 12 * p, 0), spine=(8, 0, 0), chest=(6, -8 + 16 * p, 0), neck=(-22, 0, 0), head=(-24, 0, 0),
                          jaw=(18, 0, 0), elbowL=(0.9, -0.2, -0.4), elbowR=(-0.9, -0.2, -0.4), curlL=(6.0,), curlR=(6.0,)), 16.0, 4.0)  # (the head thrown up)
        keys = place(mod, sk, keys, 'R', 'palmR', polar(max(a, 30.0), hit['reach'], hit['height'] + 0.1 - 0.3 * p))  # (still coming down)
        keys = place(mod, sk, keys, 'L', 'palmL', polar(min(a, -30.0), hit['reach'], hit['height'] + 0.1 - 0.3 * p))
        c.key(fr, ease='in' if fr == h0 else 'linear', **keys)
    c.key(f, ease='out', **_flail_end(b))
    gaitkit.stepped(c, mod, m['motion']['window'], m['motion']['distance'], 'L', after=min(6, f - m['motion']['window'][1] - 1))
    c.mark(hit0=h0, hit1=h1)
    return c


def deep_flail_2(sk, mod):
    """From the flail it hops in and comes down on all four onto the prey, the paws first ("sometimes on two legs and sometimes on four")."""
    m, hit = MOVES['deep_flail_2'], MOVES['deep_flail_2']['hit']
    f, (h0, h1), (g0, g1) = m['frames'], hit['window'], m['motion']['window']
    b = mod.base(sk, hang=False)
    c = Clip('deep_flail_2', f, base=b)
    r = rest(b)
    start = _flail_end(b)
    c.key(0, **start)
    c.key(g0, ease='smooth', **dict(start, hips=(0.0, -0.22, 0.0), hips_rot=(20, 0, 0)))  # gathered
    air = gills(dict(start, hips=(0.0, 0.04, 0.12), hips_rot=(18, 0, 0), jaw=(20, 0, 0), handL=np.array([0.36, 0.9, 0.7]), handR=np.array([-0.36, 0.9, 0.7]),
                     **_feet(r, 0.14, 0.06)), 18.0, 4.0)
    c.key(g0 + 3, ease='out', **air)
    land = gills(dict(four(b, head=4.0), jaw=(22, 0, 0)), 20.0, 6.0)
    for fr in range(h0, h1 + 1):  # down on all four, the paws on it
        mid = centre(hit, fr)
        keys = place(mod, sk, land, 'L', 'palmL', mid + [0.24, -0.5, -0.05], lean=0.2, within=0.2)
        keys = place(mod, sk, keys, 'R', 'palmR', mid + [-0.24, -0.5, -0.05], lean=0.2, within=0.2)
        c.key(fr, ease='in' if fr == h0 else 'linear', **keys)
        last = keys
    c.key(h1 + 14, ease='smooth', **gills(dict(last, jaw=(10, 0, 0)), 10.0, 4.0))
    c.key(h1 + 26, ease='smooth', **way(four(b), r, 0.55))
    c.key(f, ease='smooth', **r)
    c.mark(hit0=h0, hit1=h1, leap=g0, land=h0)
    return c


def deep_hop(sk, mod):
    """The hop: down into its haunches (the tell), a long low leap off both feet where the game carries it, the paws thrust out first
    onto the prey, and down on all four; up again ("They hopped irregularly"; "flopping, hopping")."""
    m, hit = MOVES['deep_hop'], MOVES['deep_hop']['hit']
    f, (h0, h1), (g0, g1) = m['frames'], hit['window'], m['motion']['window']
    b = mod.base(sk, hang=False)
    c = Clip('deep_hop', f, base=b)
    r = rest(b)
    sat = gills(dict(r, hips=(0.0, -0.26, -0.06), hips_rot=(26, 0, 0), spine=(8, 0, 0), chest=(8, 0, 0), neck=(-14, 0, 0), head=(-16, 0, 0),
                     kneeL=(1.0, 0.0, 0.7), kneeR=(-1.0, 0.0, 0.7), handL=np.array([0.44, 0.5, 0.36]), handR=np.array([-0.44, 0.5, 0.36]),
                     elbowL=(1.0, 0.3, -0.5), elbowR=(-1.0, 0.3, -0.5), curlL=(10.0,), curlR=(10.0,)), 12.0, 10.0)
    c.key(0, **r)
    c.key(16, ease='smooth', **sat)  # down into the haunches, the paws toward the ground: the tell
    c.key(g0 - 1, ease='smooth', **dict(sat, hips=(0.0, -0.3, -0.08)))
    off = gills(dict(r, hips=(0.0, 0.02, 0.12), hips_rot=(22, 0, 0), spine=(4, 0, 0), chest=(2, 0, 0), neck=(-12, 0, 0), head=(-14, 0, 0), jaw=(18, 0, 0),
                     handL=np.array([0.38, 0.8, 0.6]), handR=np.array([-0.38, 0.8, 0.6]), elbowL=(1.0, 0.2, -0.5), elbowR=(-1.0, 0.2, -0.5),
                     curlL=(0.0,), curlR=(0.0,), toeL=(30.0,), toeR=(30.0,)), 20.0, 4.0)
    c.key(g0 + 2, ease='in', **off)  # off both feet
    air = dict(off, toeL=(0.0,), toeR=(0.0,), footL_rot=(-14, 0, 0), footR_rot=(-14, 0, 0), kneeL=(1.0, 0.0, 0.7), kneeR=(-1.0, 0.0, 0.7))
    c.key(h0 - 4, ease='out', **raised(dict(air, hips=(0.0, -0.06, 0.1), handL=np.array([0.3, 0.8, 0.8]), handR=np.array([-0.3, 0.8, 0.8])), 0.24))  # low through the air, the paws thrust out
    reach = gills(dict(air, hips=(0.0, -0.12, 0.14), hips_rot=(28, 0, 0), spine=(8, 0, 0), chest=(6, 0, 0), neck=(-18, 0, 0), head=(-20, 0, 0), jaw=(22, 0, 0),
                       wristL=(-20, 0, 0), wristR=(-20, 0, 0)), 22.0, 4.0)
    for fr in range(h0, h1 + 1):  # the paws first, on it, as it comes down
        p = (fr - h0) / max(1, h1 - h0)
        keys = raised(reach, 0.18 * (1.0 - p))
        mid = centre(hit, fr)
        keys = place(mod, sk, keys, 'L', 'palmL', mid + [0.2, -0.3 - 0.12 * p, -0.08], lean=0.15, within=0.2)
        keys = place(mod, sk, keys, 'R', 'palmR', mid + [-0.2, -0.3 - 0.12 * p, -0.08], lean=0.15, within=0.2)
        c.key(fr, ease='linear', **keys)
        last = keys
    c.key(h1 + 6, ease='out', **gills(dict(four(b, low=0.04), jaw=(16, 0, 0)), 20.0, 6.0))  # down on all four, the weight taken deep
    c.key(h1 + 18, ease='smooth', **gills(four(b), 10.0, 4.0))
    c.key(h1 + 28, ease='smooth', **way(four(b), r, 0.55))
    c.key(f, ease='smooth', **r)
    c.mark(hit0=h0, hit1=h1, leap=g0, land=h1)
    return c


def made():
    return (deep_rake, deep_drag, deep_flail, deep_flail_2, deep_hop)
