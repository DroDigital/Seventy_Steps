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

from biped_blow import held, place, polar, reachable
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


def turned(v, yaw):
    """A direction turned `yaw` degrees to his left about the upright."""
    a = np.radians(yaw)
    return (v[0] * np.cos(a) + v[2] * np.sin(a), v[1], -v[0] * np.sin(a) + v[2] * np.cos(a))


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
    out, high = hit['reach'] - 1.6, hit['height'] + 0.2  # the hands' path: within the sphere, its near half

    def hands(keys, right, left, lean=1.6):
        keys = place(mod, sk, keys, 'R', 'palmR', polar(right[0], right[1], right[2]), lean=lean, within=0.3)
        return place(mod, sk, keys, 'L', 'palmL', polar(left[0], left[1], left[2]))
    c.key(9, ease='in', **forth(sk, mod, b))  # (the hands before his knees first)
    c.key(17, ease='smooth', **hands(crouch(rest, -25, 0.6, 0.1, 0.0), (64, out - 1.0, 5.6), (0, out - 2.6, 3.6)))  # (round wide of his knee)
    c.key(h0 - 14, ease='out', **hands(crouch(rest, -50, 0.8, 0.14, 0.0), (100, out - 0.6, 5.2), (36, out - 1.6, 3.4)))  # gathered at his right, both arms
    for fr in range(h0, h1 + 1):
        go = (fr - h0) / (h1 - h0)
        sphere = hit['arc'][0] + (hit['arc'][1] - hit['arc'][0]) * go  # (each hand goes round at the sphere's own pace)
        r = max(sphere, 10.0)  # the right: from behind his right to before him
        le = 30 - 60 * min(1.0, (fr - h0) / (mid - h0)) if fr <= mid else sphere  # the left: on from there
        c.key(fr, ease='linear', **hands(crouch(rest, -50 + 110 * go, 1.0, 0.2, 0.05), (r, out, high), (le, out, high + (0.9 if fr <= mid else 0.0))))
    c.key(h1 + 6, ease='out', **hands(crouch(rest, 66, 1.0, 0.22, 0.05), (4, out - 0.6, 1.2), (hit['arc'][1] + 10, out - 0.4, 5.0)))  # carried on round
    c.key(h1 + 16, ease='smooth', **hands(crouch(rest, 20, 1.0, 0.2, 0.05), (8, out - 1.6, 1.4), (-44, out - 0.8, 5.0)))  # and both brought back before him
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
    c.key(9, ease='in', **forth(sk, mod, b))  # (the clawed hands brought up before his knees first, clear of the shins)
    up = dict(rest, hips=(0.0, 0.07 * U, -0.05 * U), hips_rot=(-12, 0, 0), spine=(-7, 0, 0), chest=(-12, 0, 0), neck=(-2, 0, 0), head=(-4, 0, 0), jaw=(12, 0, 0),
              curlL=(2,), curlR=(2,), wristL=(0, 0, 0), wristR=(0, 0, 0), elbowL=(0.9, 0.0, -0.4), elbowR=(-0.9, 0.0, -0.4))
    c.key(h0 - 13, ease='smooth', **about(sk, mod, up, 0.5, 1.98, 0.02))  # both arms raised, the trunk drawn up and back to its height
    c.key(h0 - 9, ease='smooth', **about(sk, mod, dict(up, hips=(0.0, 0.08 * U, -0.06 * U), chest=(-14, 0, 0)), 0.5, 2.0, -0.04))
    down = dict(rest, hips=(0.0, -0.27 * U, 0.12 * U), hips_rot=(44, 0, 0), spine=(18, 0, 0), chest=(20, 0, 0), neck=(4, 0, 0), head=(2, 0, 0), jaw=(6, 0, 0),
                curlL=(0,), curlR=(0,), wristL=(-40, 0, 0), wristR=(-40, 0, 0), elbowL=(0.9, 0.4, -0.2), elbowR=(-0.9, 0.4, -0.2))
    z = (hit['reach'] - 1.9) / U
    down = place(mod, sk, down, 'L', 'palmL', [0.5 * U, 0.04 * U, z * U], lean=1.2, within=0.2)  # (wide: the clawed hands are long)
    down = place(mod, sk, down, 'R', 'palmR', [-0.5 * U, 0.04 * U, z * U])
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
    prop = [0.85 * U, 0.03 * U, 0.55 * U]  # where his left hand is set down to bear him: out at his left, clear of the sweep
    out = hit['reach'] - hit['radius'] + 0.7  # the web's path: within the sphere's near side, in the flood

    def low(turn, ahead, side=0.0, drop=0.3):
        return dict(rest, hips=(side * U, -drop * U, ahead * U), hips_rot=(30, turn * 0.3, 0), spine=(10, turn * 0.3, 0), chest=(8, turn * 0.4, 0), neck=(-10, 0, 0),
                    head=(-24, 0, 0), jaw=(8, 0, 0), curlL=(4,), curlR=(0,), thumbR=(0,), wristL=(-56, 0, 0), wristR=(0, 0, 0),
                    elbowL=(0.5, 0.8, 0.2), elbowR=turned((-0.9, 0.2, -0.4), turn))  # (the right elbow kept out from the trunk as it turns)

    def swept(keys, bearing, reach, height):
        keys = place(mod, sk, keys, 'R', 'webR', polar(bearing, reach, height))
        return place(mod, sk, keys, 'L', 'palmL', prop)
    c.key(h0 - 16, ease='smooth', **swept(dict(low(-34, 0.17, -0.05, 0.26), elbowR=(-0.9, 0.3, -0.3)), 74, out - 3.4, 1.6))  # down onto his left hand, the right arm drawn back wide
    lag = 12.0  # degrees the hand ends behind the water it drives (still within the sphere): its arm does not cross under his own head
    for fr in range(h0, h1 + 1):
        go = (fr - h0) / (h1 - h0)
        lunge = 0.42 - 0.06 * (2 * go - 1) ** 2  # his whole length thrown after the hand, from his right across to his left
        bearing = hit['arc'][0] + (hit['arc'][1] + lag - hit['arc'][0]) * go
        c.key(fr, ease='linear', **swept(low(-24 + 86 * go, lunge, -0.12 + 0.12 * go), bearing, out + 0.5 * go, 0.6))  # swept through the flood, the trunk turned after it
    c.key(h1 + 7, ease='out', **swept(dict(low(56, 0.3, 0.0), neck=(-14, 0, 0), head=(-32, 0, 0), elbowR=turned((-0.8, -0.6, 0.0), 56)), hit['arc'][1] + lag, out - 0.6, 0.5))  # carried on through the flood (the arm kept low: under his head, clear of the fin at its cheek)
    c.key(h1 + 15, ease='smooth', **swept(dict(low(16, 0.2, 0.03, 0.28), neck=(-12, 0, 0), head=(-30, 0, 0), elbowR=turned((-0.8, -0.6, 0.0), 16)), 12, out - 2.6, 1.0))  # and drawn back before him through the water, the way it went
    c.mark(hit0=h0, hit1=h1, cry=h0 - 8)
    return ending(c, sk, mod, b, f, h1 + 22)


def blows():
    return (dagon_arms, dagon_monolith, dagon_wake)
