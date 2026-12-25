"""
The Whisperer in Akeley's Chair: its six blows (their numbers data/bossMovesMiddle.ts; decided 10, docs/CREATURE_REVIEWS.md §29),
each on its move's frames and each from a source of its own. The buzz (`gaze`): the head squared on the investigator, the glassy
stare, the scarf and the gown's breast shivering with it. The needle: the right hand rises from the lap and points stiffly ("the
tale's one gesture"), slowly through the wind-up, so the line is the tell; the pulse leaves the fingertip (`fingerR`). The summon:
the head lifts, the buzz rising to a second note. The scan: the lens machine on the table turns slowly to the side the sweep begins,
then sweeps the room from side to side; the chair and the head still. The cylinders: the speech machine speaks, the disc trembling,
three slow words leaving its sounding-board (`speech`). The odour: the vibration rises and the gown's skirt stirs as the haze seeps
from under it. Every pose and timing invented, fitting (the sheet), but the pointing hand and the instruments, which are the tale's.
"""

from __future__ import annotations

import numpy as np

from keykit import Channels, Clip
from rig import between, qinv, qmul

from whisperer_clips import GAME, HUM, carried, pose


def yxz(q):
    """A turn as the rig's euler degrees (rig.euler: yaw, then pitch, then roll)."""
    x, y, z, w = q
    m = np.array([[1 - 2 * (y * y + z * z), 2 * (x * y - w * z), 2 * (x * z + w * y)], [2 * (x * y + w * z), 1 - 2 * (x * x + z * z), 2 * (y * z - w * x)],
                  [2 * (x * z - w * y), 2 * (y * z + w * x), 1 - 2 * (x * x + y * y)]])
    p = np.arcsin(-np.clip(m[1, 2], -1.0, 1.0))
    return np.degrees([p, np.arctan2(m[0, 2], m[2, 2]), np.arctan2(m[1, 0], m[1, 1])])


def lay(sk, mod, keys, ways):
    """The turns (degrees) that lay each bone named in `ways` along its way (the model's frame), parents first, over the pose `keys`."""
    rot, pos, _ = mod.solve(sk, Channels({k: np.asarray(v, float) for k, v in keys.items()}))
    out = {}
    for n in sk.names:
        if n in ways:
            i = sk.index(n)
            wq, _ = sk.world(rot, pos)
            way = np.asarray(ways[n], float)
            kids = sk.children(i)
            tail = sk.tail.get(n, sk.head[kids[0]] if kids else sk.head[i])
            rot[n] = qmul(qinv(wq[sk.parent[i]]), between(tail - sk.head[i], way / np.linalg.norm(way)))
            out[n] = yxz(rot[n])
    return out


def buzz(sk, mod):
    m = GAME['moves']['whisperer_buzz']
    F = m['frames']
    a, e = m['effect']['window']
    b = carried(sk, mod)
    c = Clip('whisperer_buzz', F, base=b)
    c.key(0, **b)
    c.key(10, ease='smooth', **pose(b, head=(2, 0, 0), neck=(1, 0, 0)))
    squared = pose(b, head=(-4, 0, 0), neck=(-2, 0, 0), chest=(-1, 0, 0), morph_quiver=[HUM * 1.2])
    c.key(a - 2, ease='out', **squared)  # the head squared on the investigator, the stare
    for f in range(a, e + 1, 4):
        c.key(f, ease='smooth', **pose(squared, morph_quiver=[HUM * (2.0 + 0.5 * ((f // 4) % 2))], scarfL0=(1.5 * (1 - 2 * ((f // 4) % 2)), 0, 0)))
    c.key(e + 10, ease='smooth', **pose(b, head=(-1, 0, 0)))
    c.key(F, ease='smooth', **b)
    c.mark(cry=a)
    return c


POINT = {  # the right arm raised and pointing (the model's frame): forward at the breast's height, the fingers but the index curled
    'upperArmR': (-0.02, -0.42, 0.91), 'foreArmR': (0.0, -0.06, 1.0), 'handR': (0.0, -0.04, 1.0), 'indexR': (0.0, -0.03, 1.0),
    'fingersR': (0.0, -0.95, 0.3), 'thumbR': (0.25, -0.4, 0.88),
}


def needle(sk, mod):
    m = GAME['moves']['whisperer_needle']
    F = m['frames']
    at = m['volley']['frame']
    b = carried(sk, mod)
    c = Clip('whisperer_needle', F, base=b)
    c.key(0, **b)
    raised = dict(b, **lay(sk, mod, b, POINT))
    half = {k: np.asarray(b[k]) + 0.45 * (np.asarray(raised[k]) - np.asarray(b[k])) for k in POINT}
    c.key(14, ease='smooth', **pose(b, **{k: np.asarray(v) - np.asarray(b[k]) for k, v in half.items()}))  # it rises slowly from the lap
    c.key(at - 4, ease='smooth', **raised)  # and points, stiffly: the line is the tell
    c.key(at, **pose(raised, morph_quiver=[HUM * 1.5]))
    c.key(at + 3, ease='out', **pose(raised, foreArmR=(-3, 0, 0), handR=(-4, 0, 0), morph_quiver=[HUM * 2.2]))  # the pulse leaves the finger
    c.key(at + 18, ease='smooth', **raised)
    c.key(F, ease='smooth', **b)  # and back to the lap
    c.mark(cry=at - 4, loose=at)  # (the hum rising as it points)
    return c


def summon(sk, mod):
    m = GAME['moves']['summon']
    F = m['frames']
    a = m['effect']['window'][0]
    b = carried(sk, mod)
    c = Clip('summon', F, base=b)
    c.key(0, **b)
    lifted = pose(b, head=(-14, 0, 0), neck=(-5, 0, 0), chest=(-1, 0, 0), morph_quiver=[HUM * 1.6])
    c.key(a - 8, ease='smooth', **lifted)  # its head lifts
    c.key(a, **pose(lifted, morph_quiver=[HUM * 1.4]))  # the buzz rising to a second note
    c.key(a + 14, ease='smooth', **pose(lifted, morph_quiver=[HUM * 1.4]))
    c.key(F, ease='smooth', **b)
    c.mark(cry=a)
    return c


def scan(sk, mod):
    m = GAME['moves']['whisperer_scan']
    F = m['frames']
    a, e = m['sweep']['window']
    b = carried(sk, mod)
    c = Clip('whisperer_scan', F, base=b)
    c.key(0, **b)
    c.key(a, ease='smooth', **pose(b, lens=(0, 90, 0)))  # the lens machine turns slowly to the side the sweep begins (its left: the arc's +90)
    c.key(e, **pose(b, lens=(0, -90, 0)))  # then sweeps the room from side to side
    c.key(F, ease='smooth', **b)

    def straight(f, ch):  # (the sweep at an even rate through its window, as the beam's)
        if a <= f <= e:
            ch['lens'] = np.array([0.0, 90.0 - 180.0 * (f - a) / (e - a), 0.0])
    c.layer(straight)
    c.mark(cry=a)
    return c


def cylinders(sk, mod):
    m = GAME['moves']['whisperer_cylinders']
    F = m['frames']
    at = m['volley']['frame']
    b = carried(sk, mod)
    c = Clip('whisperer_cylinders', F, base=b)
    c.key(0, **b)
    c.key(F, **b)

    def speaks(f, ch):  # the disc trembles and turns, faster to the words; the hum with it
        t = np.clip((f - 10) / (at - 10), 0.0, 1.0) * np.clip((F - 8 - f) / 20.0, 0.0, 1.0)
        u = f / F
        ch['discTop'] = np.array([0.0, 720.0 * u * u * (3 - 2 * u), 3.0 * t * np.sin(f * 2.3)])  # (two whole turns: it ends where it began)
        ch['morph_quiver'] = np.array([HUM * (1.0 + 1.2 * t)])
    c.layer(speaks)
    c.mark(cry=10, loose=at)  # (the disc's hum beginning)
    return c


def odour(sk, mod):
    m = GAME['moves']['whisperer_odour']
    F = m['frames']
    at = m['cloud']['frame']
    b = carried(sk, mod)
    c = Clip('whisperer_odour', F, base=b)
    c.key(0, **b)
    stir = {f'gown{k}0': (-4 + 2 * (k % 2), 0, 3 - 2 * k) for k in range(4)}
    c.key(at - 6, ease='smooth', **pose(b, morph_quiver=[HUM * 1.8], **stir))  # the vibration rises, the skirt stirs
    c.key(at + 8, ease='smooth', **pose(b, morph_quiver=[HUM * 1.5], **{k: -0.5 * np.asarray(v) for k, v in stir.items()}))
    c.key(F, ease='smooth', **b)
    c.mark(cry=at)
    return c


def blows():
    return (buzz, needle, summon, scan, cylinders, odour)
