"""What his body does as the limbs on him are let go (2027-01-02; docs/OUTSIDENESS.md 7.3; src/data/limbBlows.ts has the frames they land on): `lash`, the one in his left sleeve thrown across
everything before him; `beckon`, the same one lifted and crooked; `raise`, what comes out of the dark over there, called up and let fall; `score`, all of them, to the beat. Each made for every weapon.

He does not throw them: they go, and he is what they go from. So each begins with the shoulder let down, as if somebody had laid a weight on it; then his arm is pulled out of him by the sleeve, the
ribs after the arm and the hips under the ribs to hold him up; and his head goes the other way. His right hand keeps the weapon where it was, as near as a man so used can."""
import numpy as np
from clipkit import timing
from clips import blow, stance
from clips.items import WEAPONS, turned
from motion import maths as M
from motion.take import Played, Take, stride

DOWN = (-0.9, 0.1, 0.42)  # which way his thumb is: the back of the hand up...
UP = (0.9, 0.1, 0.35)  # ...and the palm
SIDE = (0.0, 0.95, 0.3)


def palm(k, at, fingers, thumb=DOWN, pole=(0.75, -0.6, -0.2)):
    """His empty left hand on the pose `k`: the wrist `at`, the fingers and the thumb as said, the elbow out the way of `pole`."""
    f, u = M.unit(np.array(fingers, float)), np.array(thumb, float)
    k.hand['L'] = M.T(k.C) @ M.look(f[None], M.unit(u - f * (u @ f))[None])
    k.pole['L'] = np.einsum('nji,nj->ni', k.C, M.unit(np.array([pole], float)))
    return k.put_wrist('L', np.asarray(at, float)[None]).elbowed('L')


def kept(k, r, share=0.6, off=(0.0, 0.0, 0.0)):
    """The right hand on the pose `k` as it was on the pose `r` by so much, `off` metres from there, whichever way the ribs have been pulled: he forgets his arm, and what he has in it hangs behind."""
    was = r.wrist_at('R') + k.hips - r.hips + np.asarray(off, float)
    at = k.wrist_at('R') * (1 - share) + was * share
    turn = M.between(k.C @ k.hand['R'], r.C @ r.hand['R'], share)
    k.hand['R'] = M.T(k.C) @ turn
    return k.put_wrist('R', at).easy('R')


def made(m, w, keys, feet, lag):
    """The clip through `keys`, from his guard and back to it; the axe's haft let go of by the left hand, and taken again."""
    n = m.frames
    f = np.arange(n + 1)
    r = stance.ready(w)
    far = stride(m)[-1]
    t = Take.keyed(n, [(0, r), *keys, (n, r.copy().slide(far))], lag=lag)
    t.calm('L')
    blow.walked(t, r, r, feet, far[2])
    t.settle('R', quick=1.8, pin=(0, n)).elbowed('L', wrist=0.5, quick=2.0, pin=(0, n))
    t = Take.mix(t, t.copy().limber('L', flex=(-35.0, 27.0), lean=(-9.0, 18.0)), M.bump(f, 0, 4, n - 4, n), legs=0.0)  # (what hauls his hand about hauls it to the end of what a wrist does, and no further)
    if w == 'axe':
        k = t.copy().both(-0.235, pole=(0.5, -0.8, 0.1), pin=(0, n)).clasped(-0.235, pin=(0, n))
        t = Take.mix(t, k, np.maximum(M.ramp(f, 3, 0), M.ramp(f, n - 6, n)), legs=0.0)
    return Played(m, f'{w}.{m.move}', t, marks={})


def sides(w):
    """Which boot is before him, and how far round he stands."""
    return ('L', 'R', 0.0) if w != 'rapier' else ('R', 'L', 24.0)


def lash(w):
    m = timing(w, 'lash')
    n, hit = m.frames, m.d['limb']
    lead, rear, sq = sides(w)
    r = stance.ready(w)
    K = lambda yaw, lean, tilt, hips, H, share=(0.45, 0.75), off=(-0.04, 0.02, -0.06): kept(turned(r, yaw + sq, lean, tilt, hips=hips, H=H, share=share), r, 0.75, off)
    sunk = palm(K(14, 5, -13, (0.03, -0.05, -0.02), (7, -9, -5)), (0.47, 0.88, 0.02), (0.18, -0.96, -0.20), (-0.2, -0.1, 0.97), pole=(0.75, -0.45, -0.5))
    drawn = palm(K(30, 2, -11, (0.04, -0.06, 0.02), (4, -22, -6), (0.75, 0.6)), (0.56, 1.00, 0.0), (0.72, -0.60, 0.34), (-0.3, 0.2, 0.93), pole=(0.5, -0.2, -0.85))
    goes = palm(K(8, 11, -3, (0.01, -0.07, 0.34), (2, 6, 2), (0.9, 0.5), (-0.10, 0.02, -0.14)), (0.46, 1.33, 0.78), (0.42, 0.10, 0.90), DOWN, pole=(0.85, -0.5, 0.0))
    over = palm(K(-34, 18, 6, (-0.03, -0.09, 0.47), (-2, 26, 8), (0.8, 0.6), (-0.16, 0.06, -0.20)), (-0.06, 1.25, 1.06), (-0.42, -0.05, 0.90), DOWN, pole=(0.8, -0.6, 0.1))
    spent = palm(K(-44, 20, 8, (-0.03, -0.10, 0.48), (4, 24, 9), (0.8, 0.65), (-0.16, 0.04, -0.20)), (-0.20, 1.03, 0.93), (-0.66, -0.56, 0.50), DOWN, pole=(0.7, -0.7, 0.0))
    home = palm(K(-2, 7, -8, (0.01, -0.05, 0.46), (5, 4, -2)), (0.40, 0.96, 0.66), (0.30, -0.93, 0.20), DOWN, pole=(0.8, -0.6, -0.15))
    a, b = (r.boots()[lead][1], r.boots()[rear][1])
    far = m.motion[2]
    return made(m, w, [(5, sunk), (hit - 8, drawn), (hit, goes), (hit + 6, over), (hit + 11, spent), (hit + 21, home)], {
        lead: dict(steps=[(hit - 11, hit, a[0] + (0.02 if lead == 'L' else 0.0), a[1] + far + 0.16, a[2], .07), (n - 10, n - 3, 'home')], out=.15),
        rear: dict(heel=[(0, 5), (hit - 7, 0), (hit, 30), (hit + 8, 44), (n - 23, 30), (n - 20, 8), (n, 5)], pivot=[(0, 0), (hit - 7, -8), (hit + 7, 18), (n - 19, 0), (n, 0)], steps=[(n - 19, n - 11, 'home')], out=.2),
    }, {'hips': -1.5, 'B': -1.0, 'T': 0.0, 'C': 0.8, 'H': 1.5, 'L': -0.6, 'R': 1.6, 'hand': 2.0})


def beckon(w):
    """The palm up and the fingers loose, held out to it; and drawn in, twice, and neither time by him."""
    m = timing(w, 'beckon')
    n, hit = m.frames, m.d['limb']
    lead, rear, sq = sides(w)
    r = stance.ready(w)
    K = lambda yaw, lean, tilt, hips, H: kept(turned(r, yaw + sq * 0.6, lean, tilt, hips=hips, H=H), r)
    sunk = palm(K(6, 5, -10, (0.02, -0.03, -0.01), (8, -6, -6)), (0.42, 0.90, 0.10), (0.10, -0.97, 0.15), SIDE, pole=(0.7, -0.4, -0.6))
    lift = palm(K(-8, 1, 7, (0.02, -0.01, -0.01), (2, -5, -9)), (0.28, 1.33, 0.40), (0.10, -0.55, 0.83), UP, pole=(0.9, 0.1, 0.0))  # (lifted by the wrist, and the elbow after it, and the hand hangs)
    held = palm(K(-20, 4, 5, (0.0, -0.02, 0.03), (1, 2, -10)), (0.19, 1.42, 0.60), (-0.05, 0.20, 0.98), UP, pole=(0.7, -0.7, 0.0))
    crook = palm(K(-10, -3, 4, (0.01, -0.02, -0.02), (3, -2, -11)), (0.22, 1.40, 0.42), (-0.10, 0.86, 0.50), UP, pole=(0.75, -0.65, 0.1))
    again = palm(K(-16, 1, 4, (0.0, -0.02, 0.01), (3, 1, -11)), (0.20, 1.38, 0.52), (-0.02, 0.35, 0.94), UP, pole=(0.7, -0.7, 0.0))
    drop = palm(K(-2, 3, -4, (0.01, -0.02, 0.0), (4, 0, -5)), (0.33, 1.12, 0.34), (0.10, -0.60, 0.79), SIDE, pole=(0.8, -0.5, -0.2))
    a = r.boots()[lead][1]
    return made(m, w, [(5, sunk), (hit - 6, lift), (hit, held), (hit + 7, crook), (hit + 12, again), (hit + 18, crook), (hit + 24, drop)], {
        lead: dict(steps=[], heel=[(0, 0), (hit - 4, 10), (hit + 2, 0)]),
        rear: dict(heel=[(0, 5), (hit, 16), (hit + 8, 4), (hit + 13, 12), (hit + 19, 4), (n, 5)], out=.2),
    }, {'hips': 1.0, 'B': 0.8, 'T': 0.6, 'C': 0.3, 'H': 2.0, 'L': 0.0, 'R': 1.2, 'hand': 1.6})


def raise_(w):
    """His arm goes up over him as if it were being fetched, until he stands on his toes for it; then it is let go, and everything he has falls after it."""
    m = timing(w, 'raise')
    n, hit = m.frames, m.d['limb']
    lead, rear, sq = sides(w)
    r = stance.ready(w)
    K = lambda yaw, lean, tilt, hips, H: kept(turned(r, yaw + sq * 0.6, lean, tilt, hips=hips, H=H), r)
    sunk = palm(K(-10, 13, -9, (0.02, -0.09, 0.0), (14, 4, -5)), (0.22, 0.88, 0.30), (-0.30, -0.85, 0.42), DOWN, pole=(0.8, -0.4, -0.3))
    rise = palm(K(6, 0, 8, (0.0, -0.02, 0.0), (-4, -4, 5)), (0.34, 1.46, 0.42), (0.02, -0.25, 0.97), DOWN, pole=(0.95, 0.0, -0.1))
    top = palm(K(14, -9, 15, (-0.02, 0.025, 0.02), (-4, -18, 12)), (0.27, 1.96, 0.16), (-0.10, 0.75, 0.60), DOWN, pole=(0.9, 0.2, 0.3))
    hang = palm(K(16, -11, 15, (-0.02, 0.028, 0.0), (-6, -20, 13)), (0.26, 1.97, 0.06), (-0.12, 0.90, 0.35), DOWN, pole=(0.9, 0.2, 0.3))
    fall = palm(K(-16, 17, -2, (0.0, -0.09, 0.10), (6, -8, 3)), (0.18, 1.26, 0.64), (-0.10, -0.50, 0.86), DOWN, pole=(0.8, -0.5, 0.0))
    low = palm(K(-24, 27, -5, (0.0, -0.14, 0.10), (12, 2, -3)), (0.14, 0.86, 0.50), (-0.10, -0.95, 0.28), DOWN, pole=(0.8, -0.4, -0.3))
    wait = palm(K(-18, 22, -5, (0.01, -0.11, 0.07), (4, 6, -4)), (0.20, 0.88, 0.42), (-0.05, -0.97, 0.18), DOWN, pole=(0.8, -0.4, -0.4))
    x = r.boots()[lead][1]
    return made(m, w, [(7, sunk), (hit - 15, rise), (hit - 8, top), (hit - 4, hang), (hit, fall), (hit + 5, low), (hit + 14, wait)], {
        lead: dict(steps=[(hit - 5, hit + 1, x[0], x[1] + 0.13, x[2], .06), (n - 12, n - 4, 'home')], heel=[(0, 0), (hit - 14, 6), (hit - 7, 22), (hit + 2, 0)], out=.15),
        rear: dict(heel=[(0, 5), (7, 0), (hit - 8, 30), (hit + 2, 36), (hit + 15, 28), (n - 6, 5)], out=.2),
    }, {'hips': 0.6, 'B': 0.6, 'T': 0.3, 'C': 0.0, 'H': 1.4, 'L': -0.6, 'R': 1.6, 'hand': 2.0})


def score(w):
    """He keeps the time, and it is not kept by him: three beats, and on each his knees go and he is hauled another way, to his left, to his right, and down; between them he is let up."""
    m = timing(w, 'score')
    n, one = m.frames, m.d['limb']
    lead, rear, sq = sides(w)
    r = stance.ready(w)
    K = lambda yaw, lean, tilt, hips, H: kept(turned(r, yaw + sq, lean, tilt, hips=hips, H=H), r, 0.5)
    L = lambda k, at, fingers, thumb=DOWN: palm(k, at, fingers, thumb, pole=(0.8, -0.35, -0.35))
    sunk = L(K(0, 11, -6, (0.0, -0.07, 0.0), (17, 2, -4)), (0.38, 0.84, 0.14), (0.05, -0.99, 0.08))
    sway = L(K(-10, 6, 7, (-0.04, -0.03, 0.0), (12, -6, 9)), (0.42, 0.98, 0.22), (0.35, -0.90, 0.24))
    up = L(K(8, -6, -3, (0.02, 0.015, 0.0), (-10, 4, -6)), (0.60, 1.38, 0.16), (0.62, 0.45, 0.64))
    beat1 = L(K(36, 9, -13, (0.06, -0.10, 0.02), (4, -20, -12)), (0.66, 1.05, -0.02), (0.80, -0.50, -0.30))
    off1 = L(K(8, -3, 4, (0.0, 0.0, 0.01), (-4, 2, 4)), (0.52, 1.32, 0.24), (0.55, 0.10, 0.82))
    beat2 = L(K(-38, 11, 13, (-0.06, -0.10, 0.03), (4, 22, 13)), (0.10, 1.16, 0.56), (-0.45, -0.25, 0.86))
    off2 = L(K(-4, -9, 2, (0.0, 0.02, 0.0), (-18, 0, 0)), (0.50, 1.62, 0.24), (0.35, 0.80, 0.48))
    beat3 = L(K(0, 27, 0, (0.0, -0.17, 0.05), (18, 0, 0)), (0.42, 0.78, 0.44), (0.15, -0.93, 0.34))
    bowed = L(K(-4, 23, -2, (0.0, -0.14, 0.04), (20, 2, -3)), (0.38, 0.80, 0.36), (0.05, -0.98, 0.20))
    hangs = L(K(-2, 12, -5, (0.01, -0.07, 0.02), (16, 2, -6)), (0.38, 0.84, 0.18), (0.05, -0.98, 0.16))
    two, three = one + 20, one + 40
    x, y = r.boots()[lead][1], r.boots()[rear][1]
    return made(m, w, [(7, sunk), (17, sway), (one - 7, up), (one + 1, beat1), (one + 11, off1), (two + 1, beat2), (two + 12, off2), (three + 1, beat3), (three + 8, bowed), (three + 20, hangs)], {
        lead: dict(steps=[(one - 6, one, x[0] + (0.06 if lead == 'L' else -0.04), x[1] + 0.02, x[2], .10), (three - 7, three, x[0], x[1] + 0.03, x[2], .11), (n - 10, n - 3, 'home')], heel=[(0, 0), (one - 9, 14), (one + 2, 0), (two - 6, 10), (two, 0), (three, 0)], out=.2),
        rear: dict(steps=[(two - 7, two, y[0], y[1], y[2], .10), (n - 20, n - 12, 'home')], heel=[(0, 5), (one - 8, 20), (one, 4), (two + 4, 6), (three - 8, 16), (three + 1, 24), (three + 14, 10), (n, 5)], out=.25),
    }, {'hips': -0.6, 'B': -0.3, 'T': 0.4, 'C': 1.0, 'H': 2.6, 'L': 1.6, 'R': 2.0, 'hand': 3.0})


def build():
    return [c for w in WEAPONS for c in (lash(w), beckon(w), raise_(w), score(w))]
