"""
The Dunwich Horror's legs, trunks and loose ropes as its clips pose them (docs/creature_models/dunwich_horror.md; where they lie at rest:
dunwich_horror_rig.py). A leg reaches its sole's place, its knee bent outward as a spider's, its foot plumb; it half shuts as it lifts (`shut`,
0..1): the fan folds in to near half its breadth and the foot draws up into the shin; reaching far it draws out as a telescope. A trunk is raised,
swung, curled and twisted from the way it is carried, writhes down its length and is drawn out as jelly (what keeps it out of the others and of the
body: dunwich_horror_clear.py).
"""

from __future__ import annotations

import numpy as np

from dunwich_horror_morphs import bulk, seated
from rig import between, qinv, qmul, qnorm, qrot, quat, two_bone

from dunwich_horror_rig import (  # noqa: F401 (the clips, the blows and the paint read them here)
    ALL_LEGS, ALL_ROPES, ALL_TRUNKS, DRAW, FEET, FORE, HEAD_AT, LEGS, MAWS, NLEGS, NROPES, NTRUNKS, OUTER, REACH, ROPE_BONES, ROPES, SHUT, SOLES, TAPER,
    TRUNK_BONES, TRUNKS, egg_r, leg_bones, leg_part, trunk_bones, trunk_joints)


# --- posed (the solver's) ---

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
        q_thigh = between(leg['knee'] - leg['hip'], knee - hip)
        q_shin = between(leg['ankle'] - leg['knee'], ankle - knee)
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
    much = bulk(ch)
    at = seated([trunk_joints(j)[0] for j in range(NTRUNKS)], [t['out'] for t in TRUNKS], much)
    for j in range(NTRUNKS):
        lift, swing, curl, roll = _v(ch, f'trunk{j}', 4)
        tw = _v(ch, f'tw{j}', 2 * TRUNK_BONES).reshape(TRUNK_BONES, 2)
        rot.update(trunk_turns(j, lift, swing, curl, roll, [tuple(w) for w in tw]))
        pos[trunk_bones(j)[0]] = at[j]
        st = float(np.asarray(ch.get(f'reach{j}', 1.0)).ravel()[0])
        if abs(st - 1.0) > 1e-6:
            pts = trunk_joints(j)
            names = trunk_bones(j)
            for k in range(1, TRUNK_BONES + 1):
                pos[names[k]] = (pts[k] - pts[k - 1]) * (st - 1.0)


def pose_ropes(ch, rot, pos):
    """Each loose rope writhing as its channel says (`rope<k>`: bend up, bend round, for each of its bones, degrees)."""
    at = seated([r['joints'][0] for r in ROPES], [r['out'] for r in ROPES], bulk(ch))
    for k, rope in enumerate(ROPES):
        tw = _v(ch, f'rope{k}', 2 * ROPE_BONES).reshape(ROPE_BONES, 2)
        side = np.cross([0.0, 1.0, 0.0], rope['out'])
        pos[rope['bones'][0]] = at[k]
        for b, (up, on) in zip(rope['bones'], tw):
            rot[b] = qmul(quat((0.0, 1.0, 0.0), on), quat(side, up))
