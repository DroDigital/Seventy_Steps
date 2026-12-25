"""
The priest's close blows (docs/creature_models/dagon_priest.md; data/foeMovesLesser.ts), each on its move's frames, what strikes held
inside the game's hit sphere on every frame the simulation opens it (check.py), its feet stepping as the simulation carries it. The tale
gives it no blow of the body at all, only "the hunched shape", the hopping and "the tall tiara he wore": so every close blow is invented
to fit those (the sheet). The paw: one webbed paw swept out of its wide sleeve, short and light. The hop: crouched, it hops onto the prey,
the robes flung out and both paws coming down first. The sleeves: both robed arms raised high and flung down and apart before it; then the bow
(`order_bow`): bowed deep from the hips, it drives the tiara's peak down into what is before it.
"""

from __future__ import annotations

import numpy as np

import biped_gait as gaitkit
from biped_blow import centre, ease, held, place, polar
from keykit import Clip

from dagon_priest_clips import GAME

MOVES = GAME['moves']


def rest(b):
    return {k: np.asarray(v, float) for k, v in dict(held(b), charm=(0, 0, 0)).items()}


def order_paw(sk, mod):
    """The paw: the right sleeve drawn back to its right (the tell), then the paw swept across before it, claws first, right to left."""
    m, hit = MOVES['order_paw'], MOVES['order_paw']['hit']
    f, (h0, h1) = m['frames'], hit['window']
    b = mod.base(sk, hang=False)
    c = Clip('order_paw', f, base=b)
    r = rest(b)
    c.key(0, **r)
    drawn = dict(r, hips_rot=(0, -6, 0), chest=(-2, -14, 2), head=(-2, 10, 0), jaw=(8, 0, 0), handR=np.array([-0.62, 1.22, 0.05]), elbowR=(-0.8, 0.2, -0.6),
                 curlR=(6.0,), thumbR=(4.0,), wristR=(0, 0, -20), charm=(0, 0, -30))
    c.key(h0 - 6, ease='smooth', **drawn)
    prev = drawn
    for fr in range(h0, h1 + 1):  # the claws go round with the sphere
        p = (fr - h0) / max(1, h1 - h0)
        keys = dict(r, hips=(0.0, -0.02, 0.03), hips_rot=(2, -6 + 26 * p, 0), chest=(4, -14 + 44 * p, -2), head=(-6, 8 - 16 * p, 0), jaw=(12, 0, 0),
                    elbowR=(-0.7, -0.2, -0.4), curlR=(6.0,), thumbR=(4.0,), wristR=prev['wristR'], charm=(0, 0, -30 + 50 * p))
        prev = place(mod, sk, keys, 'R', 'clawR', centre(hit, fr), toward=polar(hit['arc'][0] + (hit['arc'][1] - hit['arc'][0]) * p - 40, 1.0, 0.0), bone='handR',
                     lean=0.1, within=0.2)
        c.key(fr, ease='in' if fr == h0 else 'linear', **prev)
    c.key(h1 + 8, ease='out', **dict(prev, handR=np.asarray(prev['handR']) + [0.08, -0.08, -0.05]))
    c.key(f, ease='smooth', **r)
    gaitkit.stepped(c, mod, m['motion']['window'], m['motion']['distance'], 'R', after=10)
    c.mark(hit0=h0, hit1=h1)
    return c


def order_hop(sk, mod):
    """The hop: down into a crouch, the paws drawn back (the tell); off both feet as the game carries it, the robes flung out, and down
    on the prey with both paws first; up again."""
    m, hit = MOVES['order_hop'], MOVES['order_hop']['hit']
    f, (h0, h1), (g0, g1) = m['frames'], hit['window'], m['motion']['window']
    b = mod.base(sk, hang=False)
    c = Clip('order_hop', f, base=b)
    r = rest(b)
    feet = dict(footL=b['footL'], footR=b['footR'], footL_rot=b['footL_rot'], footR_rot=b['footR_rot'], kneeL=b['kneeL'], kneeR=b['kneeR'])
    c.key(0, **r, **feet)
    sat = dict(r, hips=(0.0, -0.2, -0.06), hips_rot=(18, 0, 0), spine=(6, 0, 0), chest=(8, 0, 0), neck=(-10, 0, 0), head=(-10, 0, 0), jaw=(6, 0, 0),
               handL=np.array([0.42, 1.0, -0.05]), handR=np.array([-0.42, 1.0, -0.05]), elbowL=(0.8, 0.3, -0.6), elbowR=(-0.8, 0.3, -0.6), charm=(0, 0, 10))
    c.key(18, ease='smooth', **sat, **feet)
    c.key(g0 - 1, ease='smooth', **dict(sat, hips=(0.0, -0.24, -0.08)), **feet)
    up = {k: np.asarray(v, float) + [0.0, 0.16, 0.06] for k, v in (('footL', b['footL']), ('footR', b['footR']))}
    air = dict(r, hips=(0.0, 0.14, 0.12), hips_rot=(14, 0, 0), spine=(4, 0, 0), chest=(4, 0, 0), neck=(-10, 0, 0), head=(-12, 0, 0), jaw=(14, 0, 0),
               handL=np.array([0.38, 1.22, 0.42]), handR=np.array([-0.38, 1.22, 0.42]), elbowL=(0.8, 0.1, -0.6), elbowR=(-0.8, 0.1, -0.6), charm=(-8, 0, 6),
               footL=up['footL'], footR=up['footR'], footL_rot=(-10, -6, 0), footR_rot=(-10, 6, 0), kneeL=(0.1, 0.0, 1.0), kneeR=(-0.1, 0.0, 1.0))
    c.key(g0 + 3, ease='linear', **air)  # (the paws swung forward and up at an even pace as it rises, over the frames it leaves the ground: the charm on
    # its cord turns with the paw no faster than a cord swings)
    down = dict(r, hips=(0.0, -0.14, 0.14), hips_rot=(26, 0, 0), spine=(12, 0, 0), chest=(14, 0, 0), neck=(-18, 0, 0), head=(-18, 0, 0), jaw=(16, 0, 0),
                elbowL=(0.8, 0.2, -0.5), elbowR=(-0.8, 0.2, -0.5), charm=(6, 0, 6), wristL=(-20, 0, 0), wristR=(-20, 0, 0), curlL=(10.0,), curlR=(30.0,), **feet)
    first = centre(hit, h0)
    for fr, t in ((h0 - 2, 0.45), (h0 - 1, 0.8)):  # the paws reaching down for it as it comes down
        keys = dict(air)
        keys.update({k: np.asarray(air[k], float) + (np.asarray(down[k], float) - np.asarray(air[k], float)) * t for k in down if k in air and k not in ('handL', 'handR')})
        keys = place(mod, sk, keys, 'L', 'palmL', air['handL'] + (first + [0.18, 0.0, -0.25] - air['handL']) * t)
        keys = place(mod, sk, keys, 'R', 'palmR', air['handR'] + (first + [-0.18, 0.0, -0.25] - air['handR']) * t)
        c.key(fr, ease='linear', **keys)
    for fr in range(h0, h1 + 1):  # both paws come down on what is before it, a little apart
        mid = centre(hit, fr)
        keys = place(mod, sk, down, 'L', 'palmL', mid + [0.18, 0.0, -0.25])
        keys = place(mod, sk, keys, 'R', 'palmR', mid + [-0.18, 0.0, -0.25])
        c.key(fr, ease='in' if fr == h0 else 'linear', **keys)
        last = keys
    c.key(h1 + 12, ease='out', **dict(last, hips=(0.0, -0.16, 0.12)))
    c.key(f, ease='smooth', **r, **feet)
    c.mark(hit0=h0, hit1=h1, leap=g0, land=h0)
    return c


def _sleeves_end(b):
    """Where the sleeves leave it, bowed over its flung paws: what the bow begins from (seams.py)."""
    r = rest(b)
    return dict(r, hips=(0.0, -0.06, 0.08), hips_rot=(14, 4, 0), spine=(8, 0, 0), chest=(12, -4, 0), neck=(-12, 0, 0), head=(-12, 0, 0), jaw=(12, 0, 0),
                handL=np.array([0.42, 0.92, 0.58]), handR=np.array([-0.42, 0.92, 0.58]), elbowL=(0.9, 0.1, -0.3), elbowR=(-0.9, 0.1, -0.3), charm=(10, 0, 0))


def order_sleeves(sk, mod):
    """The sleeves: both robed arms raised high, the sleeves falling back from them (the tell), and flung down and apart before it."""
    m, hit = MOVES['order_sleeves'], MOVES['order_sleeves']['hit']
    f, (h0, h1) = m['frames'], hit['window']
    b = mod.base(sk, hang=False)
    c = Clip('order_sleeves', f, base=b)
    r = rest(b)
    c.key(0, **r)
    high = dict(r, hips=(0.0, 0.02, -0.03), hips_rot=(-4, 0, 0), chest=(-8, 0, 0), neck=(4, 0, 0), head=(-6, 0, 0), jaw=(14, 0, 0),
                handL=np.array([0.5, 1.74, 0.34]), handR=np.array([-0.5, 1.74, 0.34]), elbowL=(0.8, -0.4, -0.2), elbowR=(-0.8, -0.4, -0.2),
                curlL=(4.0,), curlR=(20.0,), charm=(-40, 0, 0))
    c.key(h0 - 5, ease='smooth', **high)
    for fr in range(h0, h1 + 1):  # flung down and apart: the right paw on the sphere while it is to the right, then the left
        p = (fr - h0) / max(1, h1 - h0)
        a = hit['arc'][0] + (hit['arc'][1] - hit['arc'][0]) * p
        keys = dict(r, hips=(0.0, -0.04, 0.05), hips_rot=(10, -4 + 8 * p, 0), spine=(6, 0, 0), chest=(10, -6 + 12 * p, 0), neck=(-6, 0, 0), head=(-6, 0, 0),
                    jaw=(16, 0, 0), elbowL=(0.9, 0.1, -0.3), elbowR=(-0.9, 0.1, -0.3), curlL=(8.0,), curlR=(24.0,), charm=(0, 0, 0))
        keys = place(mod, sk, keys, 'R', 'palmR', polar(max(a, 8.0), hit['reach'], hit['height']), lean=0.1, within=0.25)
        keys = place(mod, sk, keys, 'L', 'palmL', polar(min(a, -8.0), hit['reach'], hit['height']), lean=0.1, within=0.25)
        c.key(fr, ease='in' if fr == h0 else 'linear', **keys)
    end = _sleeves_end(b)
    c.key(h1 + 3, ease='out', **dict(end, handL=(keys['handL'] + end['handL']) / 2, handR=(keys['handR'] + end['handR']) / 2 + [0.0, 0.0, 0.1]))
    c.key(f, ease='smooth', **end)
    gaitkit.stepped(c, mod, m['motion']['window'], m['motion']['distance'], 'L', after=min(8, f - m['motion']['window'][1] - 1))
    c.mark(hit0=h0, hit1=h1)
    return c


def order_bow(sk, mod):
    """The bow: from the flung paws it draws itself up, the tiara high, and bows deep from the hips, driving the peak down into the prey."""
    m, hit = MOVES['order_bow'], MOVES['order_bow']['hit']
    f, (h0, h1) = m['frames'], hit['window']
    b = mod.base(sk, hang=False)
    c = Clip('order_bow', f, base=b)
    r = rest(b)
    c.key(0, **_sleeves_end(b))
    tall = dict(r, hips=(0.0, 0.02, -0.06), hips_rot=(-12, 0, 0), spine=(-6, 0, 0), chest=(-10, 0, 0), neck=(-4, 0, 0), head=(-10, 0, 0), jaw=(6, 0, 0),
                handL=np.array([0.45, 1.2, 0.36]), handR=np.array([-0.45, 1.2, 0.36]), charm=(-10, 0, 0))
    c.key(h0 - 8, ease='smooth', **tall)  # drawn up, the tiara high: the tell
    for fr in range(h0, h1 + 1):
        p = ease((fr - h0 + 1) / (h1 - h0 + 1))
        bow = dict(r, hips=(0.0, -0.1 - 0.04 * p, 0.12), hips_rot=(40 + 8 * p, 0, 0), spine=(14 + 4 * p, 0, 0), chest=(16 + 4 * p, 0, 0), neck=(4, 0, 0),
                   head=(8 + 6 * p, 0, 0), jaw=(10, 0, 0), handL=np.array([0.46, 0.8, 0.6]), handR=np.array([-0.46, 0.8, 0.6]),
                   elbowL=(0.9, 0.1, -0.3), elbowR=(-0.9, 0.1, -0.3), charm=(30, 0, 0))
        c.key(fr, ease='in' if fr == h0 else 'linear', **bow)
        last = bow
    c.key(h1 + 10, ease='out', **dict(last, hips_rot=(44, 0, 0)))
    c.key(f, ease='smooth', **r)
    gaitkit.stepped(c, mod, m['motion']['window'], m['motion']['distance'], 'R', after=10)
    c.mark(hit0=h0, hit1=h1)
    return c


def made():
    return (order_paw, order_hop, order_sleeves, order_bow)
