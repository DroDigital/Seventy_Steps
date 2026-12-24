"""
Pickman's blows from afar (docs/creature_models/pickman.md; data/allyMoves.ts).

  the javelin  he turns it over in his fingers as a man turns a pencil, so that its longer head goes first over his shoulder; sights along it at the
               length of his other arm, that thumb up, a little to one side and back; and throws, "always exact". His hand is empty then, and he takes
               the next from the ground behind him without looking
  the meep     "at a brisk meep from Pickman the whole shocking army rose": he straightens out of his slump, lets the javelin's butt down on the ground
               beside him like a staff, his head snaps up, and his left hand points out the one it is for

The staging is invented to fit.
"""

from __future__ import annotations

import numpy as np

import pickman_hold as hold

from pickman_pose import BODY, FLAT, KEEN, begun, but, ears, left, rolled, spear, step_to, tip_to, yaw_of

THUMB_UP = dict(curlL=(66,), thumbL=(-26,))


def out_at(sk, keys, way, palm):
    """His left arm held out along `way` in the world, whichever way his chest is turned, as a man holds a pencil out to measure by."""
    d = np.asarray(way, float) / np.linalg.norm(way)
    keys = dict(keys, elbowL=(0.6, -0.8, 0.0))
    return left(sk, keys, at=hold.shoulder(sk, keys, 'L') + 0.545 * d, palm=palm)


def pickman_javelin(sk, mod):
    c, m, r, f, _, _ = begun('pickman_javelin', sk, mod)
    at = m['volley']['frame']
    c.key(0, **but(r, *BODY))
    out = dict(r, slump=(0.6,), hips=(0.0, -0.03, -0.01), hips_rot=(0, -8, 0), chest=(-2, -10, 0), neck=(0, 4, 0), head=(2, -10, -8), elbowR=(-1.0, 0.1, -0.4))
    twirl = spear(sk, out, (-0.10, 0.12, 1.0), at=(-0.56, 1.16, 0.20))
    c.key(8, ease='smooth', **but(left(sk, twirl, offset=(0.12, -0.44, 0.18), palm=(-0.9, -0.3, 0.1)), *BODY))
    raised = dict(r, slump=(0.35,), hips=(0.0, -0.035, -0.02), hips_rot=(-2, -16, 0), spine=(-2, -3, 0), chest=(-3, -16, 0), neck=(-2, 14, 0), head=(4, 16, 0), elbowR=(-0.85, -0.55, -0.1), **KEEN)
    turned = spear(sk, raised, (-0.05, 0.25, 1.0), at=(-0.40, 1.56, 0.10), thumb=False, was=None)
    c.key(20, ease='smooth', **but(left(sk, dict(turned, curlL=(40,), thumbL=(0,)), offset=(0.30, -0.24, 0.30), palm=(-1.0, -0.1, 0.0)), *BODY))
    for k in range(1, 5):  # the fingers passing it from one to the next as it goes round
        c.key(8, ease='smooth', **{f'f{k}R': (0, 0, 0)})
        c.key(10.5 + 1.5 * k, ease='smooth', **{f'f{k}R': (-34, -38, 0)})
        c.key(15 + 1.5 * k, ease='smooth', **{f'f{k}R': (0, 0, 0)})
    sight = dict(raised, neck=(2, 15, -3), head=(6, 18, -11), jaw=(-4, 0, 0))
    for fr, x, y, roll in ((27, -0.300, 1.600, -9), (33, -0.292, 1.612, -13), (38, -0.300, 1.596, -7)):  # sighted along, a little this way and that
        keys = spear(sk, dict(sight, head=(6, 18, roll)), (0.02 + 0.6 * (x + 0.30), 0.02, 1.0), at=(x, y, 0.02), thumb=False, was=turned)
        c.key(fr, ease='smooth', **but(out_at(sk, dict(keys, **THUMB_UP), (-0.10, 0.06 + 2.0 * (y - 1.60), 1.0), (-1.0, 0.0, 0.0)), *BODY))
    back = dict(raised, slump=(0.25,), hips=(-0.01, -0.055, -0.060), hips_rot=(-5, -25, 0), spine=(-3, -7, 0), chest=(-6, -26, 0), neck=(0, 24, 0), head=(4, 26, -4), jaw=(6, 0, 0))
    back = spear(sk, back, (0.03, 0.10, 1.0), at=(-0.42, 1.62, -0.26), thumb=False, was=turned)
    c.key(at - 5, ease='smooth', **but(out_at(sk, dict(back, **THUMB_UP), (-0.04, 0.10, 1.0), (-1.0, 0.0, 0.0)), *BODY))
    over = dict(r, slump=(0.5,), hips=(0.0, -0.05, 0.04), hips_rot=(4, -4, 0), belly=(2, 0, 0), spine=(3, 0, 0), chest=(5, 2, 0), neck=(-2, 2, 0), head=(-4, 2, 0), jaw=(16, 0, 0), elbowR=(-0.9, 0.1, 0.0), **FLAT)
    over = spear(sk, over, (0.02, 0.04, 1.0), at=(-0.41, 1.72, 0.18), thumb=False, was=back)
    c.key(at - 2, ease='in', **but(left(sk, dict(over, curlL=(20,), thumbL=(0,)), offset=(0.22, -0.30, 0.30), palm=(-0.9, -0.4, 0.0)), *BODY))
    loose = dict(r, slump=(0.7,), hips=(0.0, -0.07, 0.10), hips_rot=(10, 11, 0), belly=(3, 2, 0), spine=(4, 5, 0), chest=(7, 14, 0), neck=(-6, -12, 0), head=(-8, -16, 0), jaw=(22, 0, 0),
                 elbowR=(-0.9, -0.1, -0.3), curlR=(26,), thumbR=(4,), **FLAT)
    loose = tip_to(sk, loose, 'spearTip', (-0.10, 1.60, 1.62), (0.10, -0.02, 1.0), (-0.27, 1.62, 0.60), over, thumb=False)
    loose = left(sk, dict(loose, curlL=(10,), thumbL=(0,)), offset=(0.22, -0.40, 0.02), palm=(-0.6, -0.2, 0.7))
    c.key(at, ease='linear', **but(dict(loose, scale_spear=(0.0,)), *BODY))
    c.key(at - 1, ease='linear', scale_spear=(1.0,))
    down = dict(loose, slump=(0.9,), hips=(0.0, -0.095, 0.12), hips_rot=(13, 17, 0), chest=(9, 20, 0), neck=(-9, -16, 0), head=(-12, -20, 0), jaw=(10, 0, 0), handR=np.array([0.20, 0.80, 0.58]),
                wristR=np.array([10.0, 0.0, 24.0]), curlR=(20,), scale_spear=(0.0,))
    c.key(at + 3, ease='linear', handR=np.array([0.02, 1.26, 0.80]), wristR=np.array([40.0, 12.0, 6.0]))
    c.key(at + 7, ease='out', **but(down, *BODY))
    # he watches it go; the empty hand is already behind him, feeling for the next
    feel = dict(r, slump=(1.0,), hips=(-0.02, -0.228, -0.02), hips_rot=(13, -10, 5), belly=(5, 0, 0), spine=(6, -4, 3), chest=(6, -10, 4), neck=(-8, 10, 0), head=(-10, 12, -6), jaw=(-4, 0, 0),
                kneeL=(0.5, 0.4, 1.0), kneeR=(-0.20, 0.4, 1.0), clavR=(0, 0, 10), elbowR=(-0.7, 0.4, -0.5), curlR=(6,), thumbR=(0,), scale_spear=(0.0,), **KEEN)
    lying = (0.05, 0.02, 1.0)
    grip = spear(sk, feel, lying, at=(-0.56, 0.26, 0.02))
    c.key(at + 13, ease='smooth', **but(left(sk, dict(grip, handR=np.array([-0.58, 0.62, 0.12]), curlR=(10,)), offset=(0.10, -0.38, 0.26), palm=(-0.9, -0.3, 0.1)), *BODY))
    grip = low_on(sk, feel, lying)
    c.key(at + 19, ease='smooth', **but(left(sk, grip, offset=(0.10, -0.36, 0.28), palm=(-0.9, -0.3, 0.1)), *BODY))
    c.key(at + 22, ease='smooth', curlR=hold.FIST[:1], thumbR=hold.FIST[1:], scale_spear=(0.0,), spin=grip['spin'], wristR=grip['wristR'], handR=grip['handR'])
    c.key(at + 25, ease='smooth', **{k: feel[k] for k in ('hips', 'hips_rot', 'belly', 'spine', 'chest', 'clavR', 'elbowR')})
    c.key(at + 24, ease='linear', scale_spear=(1.0,), spin=grip['spin'], wristR=grip['wristR'], handR=grip['handR'])
    risen = spear(sk, dict(r, hips=(-0.01, -0.07, -0.01), hips_rot=(4, -6, 0), chest=(2, -4, 0), head=(-2, 6, 0)), (0.05, 0.18, 1.0), offset=(0.18, -0.50, 0.06))
    c.key(at + 32, ease='smooth', **but(risen, *BODY, 'curlR', 'thumbR'))
    c.key(f, ease='smooth', **but(r, *BODY))
    y = yaw_of(r, 'L')
    c.key(0, **rolled('R', r['footR'], yaw_of(r, 'R')))
    c.key(at - 4, ease='smooth', **rolled('R', r['footR'], yaw_of(r, 'R')))
    c.key(at + 2, ease='smooth', **rolled('R', r['footR'], yaw_of(r, 'R'), 34.0))  # his heel comes up behind the throw
    c.key(at + 13, ease='smooth', **rolled('R', r['footR'], yaw_of(r, 'R'), 0.0))
    c.plant('footR', 0, at - 5)
    c.plant('footR', at + 14, f)
    on = r['footL'] + [0.02, 0.0, 0.15]
    step_to(c, 'L', at - 8, at, r['footL'], on, 0.08, (y, y - 3))
    step_to(c, 'L', f - 14, f - 4, on, r['footL'], 0.05, (y - 3, y))
    c.plant('footL', 0, at - 9)
    c.plant('footL', at + 1, f - 15)
    c.mark(loose=at, cry=at - 2)
    return c


def low_on(sk, keys, way):
    """His right hand let down until the shaft in it lies along the ground."""
    at = np.array([-0.55, 0.215, 0.03])
    for _ in range(4):
        out = spear(sk, keys, way, at=at)
        ends = [hold.at(sk, out, a)[1] for a in ('spearTip', 'spearButt', 'grip')]
        at = at + [0.0, 0.035 - min(ends), 0.0]
    return out


def pickman_meep(sk, mod):
    c, m, r, f, _, _ = begun('pickman_meep', sk, mod)
    at = m['marks']['frame']
    c.key(0, **but(r, *BODY))
    dip = dict(r, slump=(1.15,), hips=(0.0, -0.05, -0.01), chest=(4, 4, 0), neck=(6, 0, 0), head=(6, -4, 5), **ears(back=14))
    c.key(11, ease='smooth', **but(left(sk, spear(sk, dip, (0.05, 0.45, 1.0), offset=(0.14, -0.44, 0.22)), offset=(0.17, -0.46, 0.14), palm=(-1.0, 0.0, -0.2)), *BODY))
    tall = dict(r, slump=(-0.15,), hips=(-0.01, -0.036, 0.0), hips_rot=(-3, -4, 0), belly=(-2, 0, 0), spine=(-4, -2, 0), chest=(-5, -5, 0), clavL=(0, 0, 5), clavR=(0, 0, -5), elbowR=(-0.9, -0.5, -0.3), **KEEN)
    up = dict(tall, neck=(4, 6, 0), head=(10, 8, 0), jaw=(-4, 0, 0))
    up = left(sk, spear(sk, up, (-0.08, 1.0, 0.02), at=(-0.50, 1.20, 0.24)), offset=(0.21, -0.48, 0.08), palm=(-1.0, 0.0, -0.2))
    c.key(29, ease='smooth', **but(up, *BODY))
    ready = left(sk, spear(sk, dict(tall, neck=(8, 6, 0), head=(16, 6, 0), jaw=(-4, 0, 0)), (-0.08, 1.0, 0.0), at=(-0.47, 1.23, 0.25)), offset=(0.18, -0.36, 0.24), palm=(-0.9, -0.3, 0.1))
    c.key(at - 6, ease='smooth', **but(ready, *BODY))
    struck = spear(sk, dict(tall, neck=(-14, 4, 0), head=(-24, 4, 0), jaw=(30, 0, 0), slide=(-0.155,)), (-0.06, 1.0, 0.02), at=(-0.46, 1.02, 0.28), was=ready)
    butt = hold.at(sk, struck, 'spearButt')[1]
    struck['handR'] = np.asarray(struck['handR']) + [0.0, 0.012 - butt, 0.0]
    point = left(sk, dict(struck, curlL=(52,), thumbL=(18,), f1L=(-46, -50, 0)), offset=(0.00, -0.06, 0.56), palm=(-0.35, -1.0, 0.0))
    c.key(at - 1, ease='in', **but(struck, *BODY, 'neck', 'head', 'jaw', 'handL', 'wristL', 'curlL', 'thumbL', 'f1L'))
    c.key(at + 1, ease='out', neck=struck['neck'], head=struck['head'], jaw=struck['jaw'])  # the meep
    c.key(at + 4, ease='out', **{k: point[k] for k in ('handL', 'wristL', 'curlL', 'thumbL', 'f1L')})
    for fr, gape, lift in ((at + 5, 4, -18), (at + 8, 22, -23), (at + 11, 2, -14), (at + 14, 15, -18), (at + 18, -4, -6)):  # and shorter ones after it
        c.key(fr, ease='smooth', jaw=(gape, 0, 0), head=(lift, 4, 0))
    c.key(at + 9, ease='smooth', neck=(-9, 4, 0), handL=np.asarray(point['handL']) + [0.0, 0.035, 0.0], wristL=point['wristL'])
    c.key(at + 15, ease='smooth', **but(dict(struck, neck=(-4, 2, 0), chest=(-3, 0, 0), handR=np.asarray(struck['handR'])), *BODY, 'head', 'jaw', 'handL', 'wristL', 'curlL', 'thumbL', 'f1L'))
    c.key(at + 17, ease='smooth', handL=np.asarray(point['handL']) + [0.01, -0.07, 0.0], wristL=np.asarray(point['wristL']) + [0, 0, 22], curlL=(40,), thumbL=(14,), f1L=(-30, -30, 0))
    half = spear(sk, dict(r, slump=(0.55,), hips=(0.0, -0.01, 0.0), chest=(0, -4, 0), head=(-2, 6, 6)), (0.0, 0.75, 0.85), offset=(0.20, -0.42, 0.20))
    c.key(at + 27, ease='smooth', **but(left(sk, half, offset=(0.13, -0.42, 0.24), palm=(-0.9, -0.3, 0.0)), *BODY))
    c.key(f, ease='smooth', **but(r, *BODY))
    for s in 'LR':
        c.key(0, **rolled(s, r['foot' + s], yaw_of(r, s)))
        c.plant('foot' + s, 0, f)
    c.mark(cry=at, spill=at)
    return c


MAKES = {'pickman_javelin': pickman_javelin, 'pickman_meep': pickman_meep}
