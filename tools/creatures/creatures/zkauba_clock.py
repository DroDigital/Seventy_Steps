"""
Zkauba's clock (docs/creature_models/zkauba.md, Phase 19a): the "curious, coffin-shaped clock" with its "tall, hieroglyphed door", its "baffling
hieroglyphs" and "four hands" that "did not move in consonance with any time system known on this planet". Both his bodies step into it, and
the second dies into it, so both models have it, on bones of its own that stand where he does; it is drawn from nothing when a clip opens it
(SCALES), out of a slit no thicker than its door.

The case was generated whole (build/zkauba_clock): its front panel is cut out of the frame here as the door, dial and all, hung on his left
(+x), and what is behind the panel hollowed and left black. The one iron hand that was generated is laid four times on the dial.
"""

from __future__ import annotations

from functools import lru_cache

import numpy as np

import zkauba_pieces as made
from shelled import Shell

TALL = 1.80  # metres as it is made (a body's rest stays within its capsule); a clip draws it up to GROWN of that
GROWN = 1.31  # 2.36 m: he goes in under its lintel upright, hat and all
AT = np.array([0.0, 0.0, -1.10])  # where it stands at rest, behind him (its bone's joint, on the ground)
PANEL = ((0.070, 0.072), (0.148, 0.720), (0.066, 0.945))  # the front panel as generated: half its breadth and the height, from its sill up
BACK, FACE = -0.058, 0.040  # how deep it is hollowed, and how thick the door is
DIAL = np.array([-0.001, 0.8365, 0.088])  # the middle of the dial, proud of the door
RIM = 0.066  # and its radius
HANDS = (0.92, 0.78, 0.62, 0.46)  # how long each hand is, of the dial's radius
HINGE = np.array([0.150, 0.0, 0.052])  # what the door swings on
TRIS = {'case': 1000, 'door': 760, 'hand': 26}
BONES = ('clock', 'door', *(f'hand{k}' for k in range(4)))
VOXEL = 0.0075


def _panel(y, inset=0.0):
    """Half the panel's breadth at a height (as generated), drawn in by `inset`."""
    ys, xs = [p[1] for p in PANEL], [p[0] for p in PANEL]
    return np.interp(y, ys, xs) - inset


def place(q, n=None):
    """Points of the clock as generated where it stands."""
    p = AT + np.asarray(q, float) * TALL
    return p if n is None else (p, n)


def _prism(inset, back, front):
    """The panel's outline as a solid from `back` to `front`: points, triangles."""
    (a, lo), (b, mid), (c, hi) = PANEL
    ring = [(-a, lo + inset), (a, lo + inset), (b, mid), (c, hi - inset), (-c, hi - inset), (-b, mid)]
    ring = [(x - np.sign(x) * inset, y) for x, y in ring]
    P = np.array([(x, y, z) for z in (back, front) for x, y in ring])
    n = len(ring)
    T = [(0, i + 1, i) for i in range(1, n - 1)] + [(n, n + i, n + i + 1) for i in range(1, n - 1)]
    for i in range(n):
        j = (i + 1) % n
        T += [(i, j, n + i), (j, n + j, n + i)]
    return P, np.array(T)


def _cut(P, T, tool, how):
    """One solid cut by another (Blender's exact boolean): points, triangles."""
    from mesh_ops import _apply, _drop, _object, _read
    a, b = _object(P, T, 'a'), _object(*tool, 'b')
    m = a.modifiers.new('cut', 'BOOLEAN')
    m.operation, m.object, m.solver = how, b, 'EXACT'
    _apply(a, m)
    tri = a.modifiers.new('tri', 'TRIANGULATE')
    _apply(a, tri)
    out = _read(a)
    _drop(a)
    _drop(b)
    return out


def _planed(P):
    """The signs cut in its two long panels laid flat: they are on the page, and would spend the triangles."""
    P = P.copy()
    inside = (np.abs(P[:, 0]) < _panel(P[:, 1], 0.014)) & (P[:, 1] > PANEL[0][1] + 0.014) & (P[:, 1] < PANEL[2][1] - 0.014)
    ring = (np.abs(P[:, 1] - 0.645) < 0.045) & (np.abs(P[:, 0]) < 0.045)
    dial = np.hypot(P[:, 0] - DIAL[0], P[:, 1] - DIAL[1]) < 1.12 * RIM
    for sign in (1.0, -1.0):
        on = inside & ~ring & (sign * P[:, 2] > 0.05) & (sign * P[:, 2] < 0.074) & ~(dial if sign > 0 else np.zeros(len(P), bool))
        P[on, 2] = sign * 0.0625
    return P


def _parts():
    """The case hollowed, the door and a hand, each brought down, in the clock's own frame as generated."""
    def make():
        import mesh_ops
        import tripo_field
        P, T = made.piece('clock')[3:]
        P = _planed(P)
        P, T = mesh_ops.decimate(P, T, 16000)
        case = _cut(P, T, _prism(0.0, BACK, 0.12), 'DIFFERENCE')
        door = _cut(P, T, _prism(0.0025, FACE, 0.12), 'INTERSECT')
        out = {}
        for name, (p, t) in (('case', case), ('door', door)):
            p, t = tripo_field.largest(p, t)
            near = [(DIAL, 1.5, made.smooth(1.25 * RIM, 1.05 * RIM, np.hypot(*(p[:, :2] - DIAL[:2]).T)))] if name == 'door' else ()
            out[name + 'P'], out[name + 'T'] = made.brought(p, t, TRIS[name], near)
        p, t = made.piece('hand')[3:]
        out['handP'], out['handT'] = made.brought(p * [3.0, 1.0, 1.0], t, TRIS['hand'] * 2, first=4000)
        out['handP'] = out['handP'] / [3.0, 1.0, 1.0]
        return out
    d = made.kept('clock', (PANEL, BACK, FACE, tuple(TRIS.items()), 'v4'), make)
    return {k: (np.asarray(v, int) if k[-1] == 'T' else v) for k, v in d.items()}


def hand_place(k, q, n=None):
    """The iron hand as generated (upright, its ring at the foot) laid on the dial as the hand `k`, pointing up."""
    q = np.asarray(q, float)
    long_ = HANDS[k] * RIM / 0.90
    wide = 1.5  # (a hand no broader than it was made is lost at the game's size)
    at = DIAL + np.stack([q[:, 2] * long_ * wide, (q[:, 1] - 0.10) * long_, 0.0022 * k + 0.001 + q[:, 0] * long_ * 0.16], 1)
    p = place(at)
    if n is None:
        return p
    return p, made.unit(np.stack([n[:, 2], n[:, 1], n[:, 0]], 1))


@lru_cache(maxsize=1)
def shells():
    d = _parts()
    P, N, C = made.seen('clock')
    i = np.arange(len(P))
    ours = (np.abs(P[i, 0]) < _panel(P[i, 1])) & (P[i, 1] > PANEL[0][1]) & (P[i, 1] < PANEL[2][1]) & (P[i, 2] > FACE)
    out = []
    for name, on, bone in (('case', ~ours, 'clock'), ('door', ours, 'door')):
        raw, n, c = P[i][on], N[i][on], C[i][on]
        extra = d[name + 'P']  # (the cut's own walls, which were not generated: black)
        import mesh_ops
        out.append(Shell(name, place(d[name + 'P']), d[name + 'T'],
                         (place(np.concatenate([raw, extra])), np.concatenate([n, mesh_ops.normals(extra, d[name + 'T'])]),
                          np.concatenate([c, np.full((len(extra), 3), 0.1)]), np.concatenate([raw, extra])), {bone: 1.0}, far=(0.42, 0.16)))
    Q, M, C = made.seen('hand', 20000)
    for k in range(4):
        p, n = hand_place(k, Q, M)
        out.append(Shell(f'hand{k}', hand_place(k, d['handP']), d['handT'], (p, n, C, Q), {f'hand{k}': 1.0}, kin='hand', far=(0.5, 0.3)))
    return out


def bones(sk):
    """The clock's bones, hung from the root: they go where the clip stands it."""
    sk.bone('clock', 'root', AT, AT + [0.0, 1.0, 0.0])
    sk.bone('door', 'clock', place(HINGE), place(HINGE + [0.0, 0.5, 0.0]))
    for k in range(4):
        sk.bone(f'hand{k}', 'door', place(DIAL), place(DIAL + [0.0, RIM, 0.0]))


ANCHORS = {
    'clock': ('clock', tuple(float(v) for v in place(np.array([0.0, 0.55, 0.05])))),
    'handle': ('door', tuple(float(v) for v in place(np.array([0.0, 0.645, 0.075])))),
}


if __name__ == '__main__':
    for s in shells():
        print(s.name, len(s.T), s.P.min(0).round(2), s.P.max(0).round(2))
