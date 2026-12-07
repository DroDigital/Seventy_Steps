"""
Father Dagon's blows of the arms (their numbers data/bossMovesDream.ts; his table docs/CREATURE_REVIEWS.md §11, decided 2026-12-06): each
on its move's frames, what strikes inside the game's hit sphere on every frame the simulation opens it (check.py). The game's spheres
are a person's height off the ground and far out from him (a blow's reach is grown with his height), so each is struck low, over the
flood, the great trunk brought down to it. The arms ("it flung its gigantic scaly arms" about the monolith, "Dagon"): gathered at his
right, both flung round him, the right from behind his right to before him, the left on from there out behind his left. The monolith's
blow: both arms raised and brought down together, the trunk after them. The wake: down onto his left hand, and the right arm's webbed
hand swept flat through the flood from his right to his left, far out; what wounds is the water it drives. After each he is left
bowed over his hands (the stoop: `bowed`), and gets up.
"""

from __future__ import annotations

import numpy as np

from biped_blow import ease, held, place, polar, reachable
from keykit import Clip

from father_dagon_clips import FEET, GAME, U, bowed, forth, legs
from father_dagon_fall import about


def ending(c, sk, mod, b, f, after, low=0.0):
    """A blow's end: bowed over his hands by `after`, held, and up again into his carriage by the clip's last frame."""
    down = bowed(sk, mod, b, low)
    c.key(after, ease='smooth', **down)
    c.key(f - 18, ease='smooth', **down)
    c.key(f - 8, ease='in', **forth(sk, mod, b))  # up: the hands out from between his knees and before them
    c.key(f, ease='out', **held(b), **legs(b))
    for a in FEET:
        c.plant(a, 0, f)
    return c.layer(reachable(mod, sk))


def crouch(rest, turn, pitch=1.0, drop=0.2, ahead=0.04, side=0.0):
    """The trunk brought down and turned `turn` degrees to his left (the face kept to what is before him)."""
    return dict(rest, hips=(side * U, -drop * U, ahead * U), hips_rot=(22 * pitch, turn * 0.36, 0), spine=(10 * pitch, turn * 0.3, 0), chest=(14 * pitch, turn * 0.34, 0),
                neck=(0, -turn * 0.3, 0), head=(-8, -turn * 0.3, 0), jaw=(10, 0, 0), curlL=(4,), curlR=(4,), thumbL=(2,), thumbR=(2,),
                elbowL=(0.8, 0.5, -0.3), elbowR=(-0.8, 0.5, -0.3), wristL=(0, 0, 0), wristR=(0, 0, 0))


def dagon_arms(sk, mod):
    m = GAME['moves']['dagon_arms']
    f, hit = m['frames'], m['hit']
    h0, h1 = hit['window']
    mid = (h0 + h1) // 2
    b = mod.base(sk, hang=False)
    c = Clip('dagon_arms', f, base=b)
    rest = dict(held(b))
    c.key(0, **rest, **legs(b))
    out, high = hit['reach'] - 2.2, hit['height'] + 0.2  # the hands' path: within the sphere, on its near side

    def hands(keys, right, left, lean=1.6):
        keys = place(mod, sk, keys, 'R', 'palmR', polar(right[0], right[1], right[2]), lean=lean, within=0.3)
        return place(mod, sk, keys, 'L', 'palmL', polar(left[0], left[1], left[2]))
    c.key(9, ease='in', **forth(sk, mod, b))  # (the hands before his knees first)
    c.key(h0 - 14, ease='out', **hands(crouch(rest, -50, 0.8, 0.14, 0.0), (118, out - 1.2, 3.2), (36, out - 1.6, 2.6)))  # gathered at his right, both arms
    for fr in range(h0, h1 + 1):
        go = (fr - h0) / (h1 - h0)
        r = hit['arc'][0] + (10 - hit['arc'][0]) * ease(min(1.0, (fr - h0) / (mid - h0)))  # the right: from behind his right to before him
        le = 30 - 40 * min(1.0, (fr - h0) / (mid - h0)) if fr <= mid else -10 + (hit['arc'][1] + 10) * ease((fr - mid) / (h1 - mid))  # the left: on from there
        c.key(fr, ease='linear', **hands(crouch(rest, -50 + 110 * go, 1.0, 0.2, 0.05), (r, out, high), (le, out, high + (0.9 if fr <= mid else 0.0))))
    c.key(h1 + 6, ease='out', **hands(crouch(rest, 66, 1.0, 0.22, 0.05), (4, out - 0.6, 1.2), (hit['arc'][1] - 12, out - 0.4, 1.6)))  # carried on round
    c.key(h1 + 16, ease='smooth', **hands(crouch(rest, 20, 1.0, 0.2, 0.05), (8, out - 1.6, 1.4), (-44, out - 0.8, 1.8)))  # and both brought back before him
    c.mark(hit0=h0, hit1=h1, cry=h0 - 10)
    return ending(c, sk, mod, b, f, h1 + 26)


def dagon_monolith(sk, mod):
    m = GAME['moves']['dagon_monolith']
    f, hit = m['frames'], m['hit']
    h0, h1 = hit['window']
    b = mod.base(sk, hang=False)
    c = Clip('dagon_monolith', f, base=b)
    rest = dict(held(b))
    c.key(0, **rest, **legs(b))
    up = dict(rest, hips=(0.0, 0.07 * U, -0.05 * U), hips_rot=(-12, 0, 0), spine=(-7, 0, 0), chest=(-12, 0, 0), neck=(-2, 0, 0), head=(-4, 0, 0), jaw=(12, 0, 0),
              curlL=(2,), curlR=(2,), wristL=(-20, 0, 0), wristR=(-20, 0, 0), elbowL=(0.9, 0.0, -0.4), elbowR=(-0.9, 0.0, -0.4))
    c.key(h0 - 13, ease='smooth', **about(sk, mod, up, 0.36, 1.98, 0.02))  # both arms raised, the trunk drawn up and back to its height
    c.key(h0 - 9, ease='smooth', **about(sk, mod, dict(up, hips=(0.0, 0.08 * U, -0.06 * U), chest=(-14, 0, 0)), 0.36, 2.0, -0.04))
    down = dict(rest, hips=(0.0, -0.27 * U, 0.12 * U), hips_rot=(44, 0, 0), spine=(18, 0, 0), chest=(20, 0, 0), neck=(4, 0, 0), head=(2, 0, 0), jaw=(6, 0, 0),
                curlL=(0,), curlR=(0,), wristL=(-40, 0, 0), wristR=(-40, 0, 0), elbowL=(0.9, 0.4, -0.2), elbowR=(-0.9, 0.4, -0.2))
    z = (hit['reach'] - 1.9) / U
    down = place(mod, sk, down, 'L', 'palmL', [0.26 * U, 0.04 * U, z * U], lean=1.2, within=0.2)
    down = place(mod, sk, down, 'R', 'palmR', [-0.26 * U, 0.04 * U, z * U])
    c.key(h0, ease='in', **down)  # brought down together, his whole weight after them
    c.key(h1, ease='linear', **dict(down, hips=np.asarray(down['hips']) + [0.0, -0.02 * U, 0.0], neck=(10, 0, 0), head=(10, 0, 0)))  # the head bowing after them
    c.mark(hit0=h0, hit1=h1, cry=h0 - 12)
    return ending(c, sk, mod, b, f, h1 + 18)


def dagon_wake(sk, mod):
    m = GAME['moves']['dagon_wake']
    f, hit = m['frames'], m['hit']
    h0, h1 = hit['window']
    b = mod.base(sk, hang=False)
    c = Clip('dagon_wake', f, base=b)
    rest = dict(held(b))
    c.key(0, **rest, **legs(b))
    prop = [0.56 * U, 0.03 * U, 0.62 * U]  # where his left hand is set down to bear him
    out = hit['reach'] - hit['radius'] + 0.25  # the web's path: just within the sphere's near side, in the flood

    def low(turn, ahead, side=0.0, drop=0.38):
        return dict(rest, hips=(side * U, -drop * U, ahead * U), hips_rot=(52, turn * 0.3, 0), spine=(14, turn * 0.3, 0), chest=(14, turn * 0.4, 0), neck=(-8, 0, 0),
                    head=(-22, 0, 0), jaw=(8, 0, 0), curlL=(4,), curlR=(0,), thumbR=(0,), wristL=(-56, 0, 0), wristR=(0, 0, 0),
                    elbowL=(0.9, 0.4, -0.2), elbowR=(-0.5, -0.8, -0.3))

    def swept(keys, bearing, reach, height):
        keys = place(mod, sk, keys, 'R', 'webR', polar(bearing, reach, height))
        return place(mod, sk, keys, 'L', 'palmL', prop)
    c.key(h0 - 16, ease='smooth', **swept(dict(low(-34, 0.34, -0.1, 0.34), elbowR=(-0.9, 0.3, -0.3)), 74, out - 3.4, 1.6))  # down onto his left hand, the right arm drawn back wide
    for fr in range(h0, h1 + 1):
        go = (fr - h0) / (h1 - h0)
        lunge = 0.6 - 0.1 * (2 * go - 1) ** 2  # his whole length thrown after the hand, from his right across to his left
        c.key(fr, ease='linear', **swept(low(-34 + 96 * go, lunge, -0.24 + 0.6 * go), hit['arc'][0] + (hit['arc'][1] - hit['arc'][0]) * go, out, 0.6))  # swept through the flood
    c.key(h1 + 7, ease='out', **swept(low(62, 0.5, 0.36), hit['arc'][1] - 6, out - 0.3, 0.6))
    c.key(h1 + 15, ease='smooth', **swept(low(10, 0.4, 0.06, 0.36), 10, out - 1.6, 0.9))  # the arm brought back before him the way it went
    c.mark(hit0=h0, hit1=h1, cry=h0 - 8)
    return ending(c, sk, mod, b, f, h1 + 22)


def blows():
    return (dagon_arms, dagon_monolith, dagon_wake)
