"""
The Dunwich Horror's legs and trunks, made here on chains of their own (docs/creature_models/dunwich_horror.md; the author's message of
Phase 11b: "If legs or trunks cannot be cut free cleanly, make them in code"). Tripo made the egg with a few short clawed stubs under
it and no trunks at all; the tale gives "dozens o' legs like hogsheads that haff shut up when they step" and "ten or twenty maouths or
trunks a-stickin' aout all along the sides, big as stovepipes, an' all a-tossin' an' openin' an' shuttin'".

Legs: two dozen, sixteen in an outer ring under the egg's rim and eight in an inner ring under its middle, each four bones: the thigh
from inside the egg to the knee (bent outward, as a spider's), the shin to the ankle, the foot (the hogshead's lower end) down to the
sole, and the sole, a round fan pad "covered with lines spreadin' aout from one place, like as if big palm-leaf fans". Each is a barrel
of rings swelling between its joints and girdled at them. A leg half shuts as it lifts (`shut`, 0..1): the sole's fan folds in to near
half its breadth and the foot draws up into the shin (the sole's joint carried up, the foot's skin shrunk along it); it treads out wide.

Trunks: twelve, six along each flank in two staggered rows, each six bones out from the egg's side and a seventh, the maw, at its end:
a round sucking mouth whose lip rides the maw bone, so the mouth shuts as that bone shrinks (a scale track: docs/DECISIONS.md
2026-12-12) and opens as it swells; its throat, inside the lip, rides the last bone.

Its left is +x; it faces +z; metres. The egg's base rests at y 2.35 (dunwich_horror_body.py).
"""

from __future__ import annotations

from math import cos, pi, radians, sin

import numpy as np

from rig import between, qinv, qmul, qnorm, qrot, quat, two_bone

# --- legs ---
OUTER, INNER = 16, 8
_RINGS = (  # count, the first's angle from ahead (degrees, toward +x), hip (r, y), knee (r, y), ankle (r, y), the sole's middle (r)
    (OUTER, 0.0, (1.72, 2.62), (2.45, 2.05), (2.66, 0.62), 2.72),
    (INNER, 11.25, (0.80, 2.28), (1.22, 1.86), (1.24, 0.56), 1.28),
)
PAD = 0.17  # the sole's height: the fan pad from the foot's end to the ground
GIRTH = {'outer': (0.30, 0.34, 0.27, 0.36), 'inner': (0.27, 0.30, 0.25, 0.32)}  # thigh, shin, foot, the sole's breadth (m, radius)
SHUT = 0.52  # what a shut sole keeps of its breadth
DRAW = 0.38  # what a shut foot draws up of its length
REACH = 1.3  # metres a leg may draw out past its length, as a telescope (the thigh and the shin each by its share): the hogshead that half
# shuts as it lifts draws out as it reaches (invented, fitting: the tale's legs "haff shut up", and a jelly's do not stay one length)


def _legs():
    out = []
    for ring, (n, first, hip, knee, ankle, sole) in enumerate(_RINGS):
        for k in range(n):
            a = radians(first + 360.0 * k / n)
            d = np.array([sin(a), 0.0, cos(a)])
            at = lambda r, y: d * r + [0.0, y, 0.0]  # noqa: E731
            out.append({'ring': 'outer' if ring == 0 else 'inner', 'angle': a, 'out': d, 'hip': at(*hip), 'knee': at(*knee), 'ankle': at(*ankle),
                        'sole': at(sole, PAD), 'ground': at(sole, 0.0)})
    for i, leg in enumerate(out):
        leg['name'] = f'leg{i}'
        leg['side'] = 'L' if leg['ground'][0] > 1e-6 or (abs(leg['ground'][0]) <= 1e-6 and leg['ground'][2] > 0) else 'R'
    return out


LEGS = _legs()
NLEGS = len(LEGS)
FORE = (0, 1, OUTER - 1)  # the three foremost (the outer ring's ahead and either side of it): what treads


def leg_bones(i):
    return [f'thigh{i}', f'shin{i}', f'foot{i}', f'sole{i}']


ALL_LEGS = [b for i in range(NLEGS) for b in leg_bones(i)]


def leg_part(i):
    """Each leg its own part, named by its side and its place along that side from ahead (legL0 the foremost on the left)."""
    side = LEGS[i]['side']
    mine = sorted([j for j in range(NLEGS) if LEGS[j]['side'] == side], key=lambda j: -LEGS[j]['ground'][2])
    return f'leg{side}{mine.index(i)}'


# --- trunks ---
_TRUNK_AT = ((44.0, 5.55), (64.0, 4.55), (84.0, 5.75), (104.0, 4.6), (124.0, 5.6), (142.0, 4.75))  # each of a flank's: angle from ahead, height
TRUNK_BONES = 6
TRUNK_R = (0.29, 0.21)  # its girth at the root and before the maw
LIP = 0.30  # the maw's lip, open
THROAT = 0.42  # how far the throat goes back inside the lip
NTRUNKS = 2 * len(_TRUNK_AT)


_PROFILE = ((2.4, 3.0, 4.0, 5.0, 6.0, 7.0, 8.0, 8.6, 9.0), (2.04, 2.17, 2.9, 2.94, 2.45, 2.08, 1.55, 1.09, 0.0))


def _egg_r(y):
    """The egg's radius at height y, as grown (dunwich_horror_body, measured 2026-12-12: nine in ten of its points at that height lie
    within it; its eyes and its knotted ropes stand out past it)."""
    return np.interp(y, *_PROFILE)


def _trunks():
    out = []
    for side, m in (('L', 1.0), ('R', -1.0)):
        for k, (deg, y) in enumerate(_TRUNK_AT):
            a = radians(deg)
            d = np.array([m * sin(a), 0.0, cos(a)])
            r = float(_egg_r(y))
            root = d * (r - 0.45) + [0.0, y, 0.0]
            up = np.array([0.0, 1.0, 0.0])
            line = [root, root + d * 0.75 + up * 0.08, root + d * 1.45 + up * 0.02, root + d * 2.05 - up * 0.22, root + d * 2.55 - up * 0.62,
                    root + d * 2.85 - up * 1.12, root + d * 2.98 - up * 1.62]
            out.append({'name': f'trunk{side}{k}', 'side': side, 'out': d, 'line': np.array(line), 'k': k})
    return out


TRUNKS = _trunks()


def _resample(points, n):
    p = np.asarray(points, float)
    seg = np.linalg.norm(np.diff(p, axis=0), axis=1)
    at = np.concatenate([[0.0], np.cumsum(seg)])
    want = np.linspace(0.0, at[-1], n + 1)
    return np.array([np.interp(want, at, p[:, k]) for k in range(3)]).T


def trunk_joints(j):
    """A trunk's joints at rest: its root, each bone's end; the last is the maw's joint, the mouth's middle."""
    return _resample(TRUNKS[j]['line'], TRUNK_BONES)


def trunk_bones(j):
    name = TRUNKS[j]['name']
    return [f'{name}_{k}' for k in range(1, TRUNK_BONES + 1)] + [f'maw{TRUNKS[j]["side"]}{TRUNKS[j]["k"]}']


ALL_TRUNKS = [b for j in range(NTRUNKS) for b in trunk_bones(j)]
MAWS = [trunk_bones(j)[-1] for j in range(NTRUNKS)]
SOLES = [f'sole{i}' for i in range(NLEGS)]
FEET = [f'foot{i}' for i in range(NLEGS)]


def _carrier(y):
    """The egg's bone a trunk's root at height y hangs from."""
    return 'belly' if y < 4.9 else 'waist'


def add(sk):
    """The legs from the hips (the egg's base), the trunks from the bone of the egg at their roots."""
    for i, leg in enumerate(LEGS):
        names = leg_bones(i)
        sk.bone(names[0], 'hips', leg['hip'], leg['knee'], kin=('belly',))
        sk.bone(names[1], names[0], leg['knee'], leg['ankle'])
        sk.bone(names[2], names[1], leg['ankle'], leg['sole'])
        sk.bone(names[3], names[2], leg['sole'], leg['ground'])
    for j in range(NTRUNKS):
        pts = trunk_joints(j)
        names = trunk_bones(j)
        parent = _carrier(pts[0][1])
        for k in range(TRUNK_BONES):
            sk.bone(names[k], parent, pts[k], pts[k + 1], kin=('hips', 'belly', 'waist', 'chest') if k == 0 else ())
            parent = names[k]
        d = pts[-1] - pts[-2]
        sk.bone(names[-1], parent, pts[-1], pts[-1] + d / np.linalg.norm(d) * 0.2)


# --- posed (the solver's) ---

def _turn_to(rest_dir, now_dir):
    return between(rest_dir, now_dir)


def pose_legs(sk, ch, rot, pos, wq, wp, soles):
    """Each leg reaching its sole's place (`soles`, by leg: a point in the body's frame), the knee bent outward, the foot plumb and the
    sole flat on the ground whatever the egg does; `shut_<i>` draws the foot up into the shin."""
    h = sk.index('hips')
    hq, hp = wq[h], wp[h]
    said = []
    for i, leg in enumerate(LEGS):
        names = leg_bones(i)
        shut = float(np.clip(np.asarray(ch.get(f'shut{i}', 0.0)).ravel()[0], 0.0, 1.0))
        hip = hp + qrot(hq, leg['hip'] - sk.head[h])
        v = leg['ankle'] - leg['sole']
        sole = np.asarray(soles[i], float) + (leg['sole'] - leg['ground'])  # (the sole's joint, over the ground it is set on)
        ankle_at = sole + v - [0.0, v[1] * DRAW * shut, 0.0]
        l1 = float(np.linalg.norm(leg['knee'] - leg['hip']))
        l2 = float(np.linalg.norm(leg['ankle'] - leg['knee']))
        reach = float(np.linalg.norm(ankle_at - hip))
        out = max(0.0, reach - 0.985 * (l1 + l2))  # (drawn out as a telescope, past nearly straight)
        if out > REACH:
            said.append(f'{names[0]} is {out - REACH:.3f} m out of reach')
            out = REACH
        e1, e2 = out * l1 / (l1 + l2), out * l2 / (l1 + l2)
        pole = leg['out'] * 1.0 + np.array([0.0, 0.35, 0.0])
        knee, ankle = two_bone(hip, l1 + e1, l2 + e2, ankle_at, pole)
        if out > 0.0:
            pos[names[1]] = (leg['knee'] - leg['hip']) / l1 * e1
            pos[names[2]] = (leg['ankle'] - leg['knee']) / l2 * e2
        q_thigh = _turn_to(leg['knee'] - leg['hip'], knee - hip)
        q_shin = _turn_to(leg['ankle'] - leg['knee'], ankle - knee)
        rot[names[0]] = qmul(qinv(hq), q_thigh)
        rot[names[1]] = qmul(qinv(q_thigh), q_shin)
        rot[names[2]] = qinv(q_shin)  # (the foot plumb: no turn in the body's frame)
        rot[names[3]] = np.array([0.0, 0.0, 0.0, 1.0])
        pos[names[3]] = np.array([0.0, v[1] * DRAW * shut, 0.0])  # (the sole's joint drawn up the foot as it shuts)
    return said


def trunk_axes(j):
    d = TRUNKS[j]['out']
    side = np.cross([0.0, 1.0, 0.0], d)
    return d, side / np.linalg.norm(side)


def trunk_turns(j, lift, swing, curl, roll, wave=()):
    """A trunk's bones' turns (each its own, about the rest axes) for (lift, swing, curl, roll) in degrees: `lift` raises it at its root
    (- lowers it), `swing` carries it forward along the flank (- back), `curl` bends it down on itself toward its end (- straightens it
    up), `roll` twists it; `wave` (per bone: bend up, bend forward) adds its own writhing."""
    out_d, side = trunk_axes(j)
    m = 1.0 if TRUNKS[j]['side'] == 'L' else -1.0
    up = np.array([0.0, 1.0, 0.0])
    names = trunk_bones(j)
    q = {}
    for k in range(TRUNK_BONES):
        t = (k + 1) / TRUNK_BONES
        a = quat(side, -lift if k == 0 else 0.0)  # (lift: the root's)
        a = qmul(quat(up, m * swing if k == 0 else m * swing * 0.15), a)
        a = qmul(quat(side, curl * (0.08 + 0.32 * t)), a)
        a = qmul(quat(out_d, roll * (1.0 if k == 0 else 0.0)), a)
        if len(wave) > k:
            a = qmul(quat(side, wave[k][0]), a)
            a = qmul(quat(up, m * wave[k][1]), a)
        q[names[k]] = qnorm(a)
    return q


def _v(ch, name, n):
    v = ch.get(name)
    return np.zeros(n) if v is None else np.asarray(v, float).ravel()


def pose_trunks(sk, ch, rot, pos):
    """Each trunk as its channels say: `trunk<j>` (lift, swing, curl, roll, degrees: trunk_turns), `tw<j>` its own writhing (bend up, bend
    forward for each of its six bones, degrees), and `reach<j>` how far it is drawn out (1 at rest: every bone drawn out alike, as jelly)."""
    for j in range(NTRUNKS):
        lift, swing, curl, roll = _v(ch, f'trunk{j}', 4)
        tw = _v(ch, f'tw{j}', 2 * TRUNK_BONES).reshape(TRUNK_BONES, 2)
        rot.update(trunk_turns(j, lift, swing, curl, roll, [tuple(w) for w in tw]))
        st = float(np.asarray(ch.get(f'reach{j}', 1.0)).ravel()[0])
        if abs(st - 1.0) > 1e-6:
            pts = trunk_joints(j)
            names = trunk_bones(j)
            for k in range(1, TRUNK_BONES + 1):
                pos[names[k]] = (pts[k] - pts[k - 1]) * (st - 1.0)


CLEAR = 0.06  # metres a trunk is kept off the legs
CLEAR_EGG = 0.2  # and off the egg's profile (its eyes and knotted ropes stand out past it)


def _seg_near(p, a, b):
    d = b - a
    t = float(np.clip((p - a) @ d / max(float(d @ d), 1e-9), 0.0, 1.0))
    return a + d * t


def clear_trunks(sk, rot, pos, wq, wp, spread=0.0):
    """Each trunk turned at its root, as little as will do, so none of it passes into the egg (its profile, `_egg_r`, in the frame of the
    bone it hangs from) or into a leg (as the legs are posed: `wq`, `wp` after them): whatever a clip asks of it, a trunk is laid along
    the jelly, not through it. The turn grows from nothing as a trunk comes near, so it never leaps."""
    legs = []
    for i, leg in enumerate(LEGS):
        g = GIRTH[leg['ring']]
        idx = [sk.index(n) for n in leg_bones(i)]
        joints = [wp[k] for k in idx] + [wp[idx[3]] + qrot(wq[idx[3]], leg['ground'] - leg['sole'])]
        legs += [(joints[s], joints[s + 1], g[s] if s < 3 else g[3]) for s in range(4)]
    for j in range(NTRUNKS):
        names = trunk_bones(j)
        idx = [sk.index(n) for n in names]
        c = sk.parent[idx[0]]
        cq, cp, ch = wq[c], wp[c], sk.head[c]
        rest = trunk_joints(j)
        radii = [TRUNK_R[0] + (TRUNK_R[1] - TRUNK_R[0]) * k / TRUNK_BONES for k in range(TRUNK_BONES)] + [LIP * 1.25]  # (the mouth's lip, opened wide)
        for _ in range(10):
            q, p = cq, cp + qrot(cq, sk.head[idx[0]] - ch)
            root = p
            pts = [p]
            for k, n in enumerate(names[:-1]):
                q = qmul(q, rot[n])
                p = p + qrot(q, (rest[k + 1] - rest[k]) + np.asarray(pos.get(names[k + 1], np.zeros(3))))
                pts.append(p)
            worst, push, at = 0.0, None, None
            for k in range(2, len(pts)):
                for p in (pts[k], (pts[k] + pts[k - 1]) / 2):
                    r = radii[k] if p is pts[k] else (radii[k] + radii[k - 1]) / 2
                    local = qrot(qinv(cq), p - cp) + ch
                    flat = np.array([local[0], 0.0, local[2]])
                    out = float(np.linalg.norm(flat))
                    pen = float(_egg_r(local[1])) * (1.0 + 0.15 * spread) + r + CLEAR_EGG - out  # (spread: the egg widened by its morph)
                    if pen > worst:
                        worst, push, at = pen, qrot(cq, flat / max(out, 1e-6)), p
                    for a, b, g in legs:
                        n = _seg_near(p, a, b)
                        d = p - n
                        dist = float(np.linalg.norm(d))
                        pen = g + r + CLEAR - dist
                        if pen > worst:
                            worst, push, at = pen, d / max(dist, 1e-6), p
            if push is None:
                break
            turn = between(at - root, at + push * (worst + 0.01) - root)
            rot[names[0]] = qnorm(qmul(qmul(qinv(cq), qmul(turn, cq)), rot[names[0]]))


# --- the mesh ---

def _ring(c, d, r, sides, phase=0.0):
    d = d / np.linalg.norm(d)
    u = np.cross(d, [0.0, 0.0, 1.0]) if abs(d[2]) < 0.9 else np.cross(d, [1.0, 0.0, 0.0])
    u /= np.linalg.norm(u)
    v = np.cross(d, u)
    return np.array([c + r * (cos(2 * pi * a / sides + phase) * u + sin(2 * pi * a / sides + phase) * v) for a in range(sides)])


def _tube(rings, close_start=None, close_end=None):
    """Triangles joining rings of one count, with a fan to a point at either end if given (points, tris)."""
    sides = len(rings[0])
    pts = [p for r in rings for p in r]
    tris = []
    for q in range(len(rings) - 1):
        a0, b0 = q * sides, (q + 1) * sides
        for a in range(sides):
            a1 = (a + 1) % sides
            tris += [(a0 + a, b0 + a, b0 + a1), (a0 + a, b0 + a1, a0 + a1)]
    for cap, ring0, flip in ((close_start, 0, True), (close_end, len(rings) - 1, False)):
        if cap is None:
            continue
        c = len(pts)
        pts.append(cap)
        base = ring0 * sides
        for a in range(sides):
            t = (base + a, base + (a + 1) % sides, c)
            tris.append(t[::-1] if flip else t)
    return np.array(pts), np.array(tris)


LEG_SIDES = 8
TRUNK_SIDES = 8


def leg_piece(i):
    """One leg: two barrels (thigh, shin) girdled at the knee, the foot's barrel end, and the round fan pad under it. Its points' bones
    (one, or two that share it at a joint), and where along it each lies (`t`: the paint's)."""
    leg = LEGS[i]
    g = GIRTH[leg['ring']]
    names = leg_bones(i)
    root = leg['hip'] + (leg['hip'] - leg['knee']) * 0.35  # (buried in the egg)
    joints = [root, leg['knee'], leg['ankle'], leg['sole']]
    rings, owner, along = [], [], []
    for s, (a, b) in enumerate(zip(joints, joints[1:])):
        d = b - a
        for t in ((0.0, 0.2, 0.5, 0.8) if s < 2 else (0.0, 0.5)):
            bulge = sin(pi * t) * 0.12 if s < 2 else 0.0
            r = g[s] * (0.9 + bulge) if t > 0 else g[s] * 0.86
            rings.append(_ring(a + d * t, d, r, LEG_SIDES))
            owner.append(((names[s - 1], 0.5), (names[s], 0.5)) if (t == 0.0 and s > 0) else ((names[s], 1.0),))
            along.append(s + t)
    rings.append(_ring(leg['sole'] + [0.0, 0.02, 0.0], [0.0, -1.0, 0.0], g[3] * 0.92, LEG_SIDES))  # the pad's rim, swelling out
    owner.append(((names[3], 1.0),))
    along.append(3.0)
    rings.append(_ring(leg['ground'] + [0.0, 0.035, 0.0], [0.0, -1.0, 0.0], g[3], LEG_SIDES))
    owner.append(((names[3], 1.0),))
    along.append(3.5)
    pts, tris = _tube(rings, close_start=root, close_end=leg['ground'] + [0.0, 0.0, 0.0])
    bones = [o for o in owner for _ in range(LEG_SIDES)] + [((names[0], 1.0),), ((names[3], 1.0),)]
    t = np.array([a for a in along for _ in range(LEG_SIDES)] + [0.0, 4.0])
    tris = _outward(pts, tris, joints + [leg['ground']])
    under = (tris == len(pts) - 1).any(1)  # the pad's underside: facing the ground
    for q in np.nonzero(under)[0]:
        a, b, c = pts[tris[q]]
        if np.cross(b - a, c - a)[1] > 0.0:
            tris[q] = tris[q][::-1]
    return {'points': pts, 'tris': tris, 'bones': bones, 't': t, 'leg': i}


def trunk_piece(j):
    """One trunk: a ringed tube out from inside the egg, tapering, flared at its end into the round lip of its mouth (on the maw bone),
    then turned in on itself into the throat (on the last bone), closed deep inside."""
    pts_j = trunk_joints(j)
    names = trunk_bones(j)
    root = pts_j[0] - TRUNKS[j]['out'] * 0.35
    rings, owner, along = [], [], []
    line = np.concatenate([[root], pts_j])
    n = len(line) - 1
    for s in range(n):
        a, b = line[s], line[s + 1]
        d = b - a
        for t in ((0.0, 0.5) if s > 0 else (0.0, 0.6)):
            u = (s + t) / n
            r = TRUNK_R[0] + (TRUNK_R[1] - TRUNK_R[0]) * u
            bone = names[max(s - 1, 0)]
            rings.append(_ring(a + d * t, d, r, TRUNK_SIDES))
            if t == 0.0 and s > 1:
                owner.append(((names[s - 2], 0.5), (names[s - 1], 0.5)))
            else:
                owner.append(((bone, 1.0),))
            along.append(u)
    d = pts_j[-1] - pts_j[-2]
    d = d / np.linalg.norm(d)
    end = pts_j[-1]
    for c, r, bone, u in ((end - d * 0.12, TRUNK_R[1] * 1.08, names[-2], 0.97), (end, LIP, names[-1], 1.0), (end + d * 0.05, LIP * 0.86, names[-1], 1.01),
                          (end - d * 0.08, LIP * 0.55, names[-1], 1.02), (end - d * THROAT, TRUNK_R[1] * 0.6, names[-2], 1.03)):
        rings.append(_ring(c, d, r, TRUNK_SIDES))
        owner.append(((bone, 1.0),))
        along.append(u)
    pts, tris = _tube(rings, close_start=root, close_end=end - d * (THROAT + 0.08))
    bones = [o for o in owner for _ in range(TRUNK_SIDES)] + [((names[0], 1.0),), ((names[-2], 1.0),)]
    t = np.array([a for a in along for _ in range(TRUNK_SIDES)] + [0.0, 1.04])
    # each face turned outward: away from the line for the tube, toward the line inside the throat
    out = []
    centre_line = np.concatenate([line, [end - d * THROAT]])
    first_throat = (len(rings) - 3) * TRUNK_SIDES
    for tri in tris:
        c = pts[tri].mean(0)
        near = centre_line[np.argmin(np.linalg.norm(centre_line - c, axis=1))]
        nrm = np.cross(pts[tri[1]] - pts[tri[0]], pts[tri[2]] - pts[tri[0]])
        inside = min(tri) >= first_throat
        want = (c - near) if not inside else (near - c)
        out.append(tri if nrm @ want >= 0.0 else tri[::-1])
    return {'points': pts, 'tris': np.array(out), 'bones': bones, 't': t, 'trunk': j}


def _outward(pts, tris, line):
    line = np.asarray(line)
    out = []
    for tri in tris:
        c = pts[tri].mean(0)
        seg_near = line[np.argmin(np.linalg.norm(line - c, axis=1))]
        nrm = np.cross(pts[tri[1]] - pts[tri[0]], pts[tri[2]] - pts[tri[0]])
        out.append(tri if nrm @ (c - seg_near) >= 0.0 else tri[::-1])
    return np.array(out)


def pieces():
    return [leg_piece(i) for i in range(NLEGS)] + [trunk_piece(j) for j in range(NTRUNKS)]


def capsules():
    """A capsule about each limb bone, its girth there."""
    out = []
    for i, leg in enumerate(LEGS):
        g = GIRTH[leg['ring']]
        names = leg_bones(i)
        out += [(names[0], leg['hip'], leg['knee'], g[0]), (names[1], leg['knee'], leg['ankle'], g[1]), (names[2], leg['ankle'], leg['sole'], g[2]),
                (names[3], leg['sole'] + [0.0, 0.02, 0.0], leg['ground'] + [0.0, 0.08, 0.0], g[3] * 0.85)]
    for j in range(NTRUNKS):
        pts = trunk_joints(j)
        names = trunk_bones(j)
        for k in range(TRUNK_BONES):
            u = (k + 0.5) / TRUNK_BONES
            out.append((names[k], pts[k], pts[k + 1], TRUNK_R[0] + (TRUNK_R[1] - TRUNK_R[0]) * u))
        d = (pts[-1] - pts[-2]) / np.linalg.norm(pts[-1] - pts[-2])
        out.append((names[-1], pts[-1] - d * 0.05, pts[-1] + d * 0.02, LIP))
    return out
