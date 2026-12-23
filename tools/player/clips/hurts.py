"""What is done to him (2026-12-22), for every weapon, since he comes back on guard with the one he has: a blow that staggers him, his guard beaten down, his own blow turned aside, and his
death. The first three are keyed over his stance, each hit going through him in order, the ribs first, then the head and the arms, then the boots catching the weight; the fall is a
performance (motion/CREDITS.md, `death-a`), its beginning cut short, let down to lie on the ground and not in it."""
import numpy as np
import frame as F
from clipkit import timing, LENGTH
from clips import blow, dodges, stance
from clips.items import bent, turned
from motion import maths as M
from motion.take import AT, SIDES, Played, Take, stride, two_bone

WEAPONS = ('cane', 'axe', 'razor', 'cutlass', 'rapier')


def boots_of(w):
    """(the boot ahead, the one behind, where each stands)."""
    b = stance.ready(w).boots()
    lead, rear = ('L', 'R') if w != 'rapier' else ('R', 'L')
    return lead, rear, b[lead][0], b[rear][0]


def arms(k, R=None, L=None, w='cane'):
    """Each arm swung further (degrees about his own axes) with the hand held to its forearm."""
    for s, v in (('R', R), ('L', L)):
        if v is not None:
            k.add(s + '.arm', v)
    return k


def eased(t, w, keep=None, back=None, pin=None, quick=2.0, **kw):
    """Both arms put to what has befallen them as a man's would go (motion/wrist.py), the first frame and the last as they are (`pin`). An axe is let go of by the left hand by the frame `keep`
    and caught again over the frames `back`."""
    n = t.n - 1
    pin = (0, n) if pin is None else pin
    t.settle('R', roll=0.4, quick=quick, pin=pin, **kw)
    if w == 'cane':
        return t.settle('L', roll=0.0, line=kw.get('line', 0.5), quick=quick, pin=pin)
    if w == 'axe' and back is not None:
        k = t.copy().both(-0.235, pole=(0.5, -0.8, 0.1), pin=pin).clasped(-0.235, quick=quick, pin=pin)
        t = Take.mix(t, k, np.maximum(M.ramp(t.t, keep + 5, keep) if keep is not None else 0, M.ramp(t.t, *back)), legs=0.0)
    return t.elbowed('L', quick=quick, pin=pin).limber('L')


def stagger(w):
    """Hit in the ribs: the breath knocked out of him and his head after it, two steps lost to it."""
    m = timing(w, 'stagger')
    n = m.frames
    r = stance.ready(w)
    y = float(M.euler_of(r.C)[0, 1])
    lead, rear, (fx, fz, fy), (bx, bz, by) = boots_of(w)
    s = 1 if lead == 'L' else -1
    hit = arms(turned(r, y - 26 * s, -15, -7 * s, hips=(0.0, -0.02, -0.07), H=(10, 10 * s, -7 * s)), (-18, 0, -26), (-30, 0, 26) if s > 0 else (-12, 0, -24))  # (the rapier's rear hand is up already: it falls)
    fold = arms(turned(r, y - 14 * s, 26, -9 * s, hips=(0.01, -0.095, -0.115), H=(24, 5 * s, -4 * s)), (12, 0, -14), (-12, 0, 10) if s > 0 else (-8, 0, -30))
    catch = arms(turned(r, y - 5 * s, 22, -4 * s, hips=(0.0, -0.085, -0.06), H=(12, 0, 0)), (4, 0, -8), (-6, 0, 6))
    t = Take.keyed(n, [(0, r), (3, hit), (9, fold), (17, catch), (n, r)], lag={'hips': 0.0, 'B': 0.0, 'T': 0.0, 'C': -0.6, 'H': 1.2, 'R': 1.4, 'L': 1.2, 'hand': 1.6})
    t.steps(rear, (bx, bz, by), [(2, 8, bx * 1.12, bz - 0.17, by, .06, 16), (20, 28, bx, bz, by, .05)], out=.3, heel=[(0, 4), (10, 18), (18, 10), (n, 4)])
    t.steps(lead, (fx, fz, fy), [(8, 15, fx, fz - 0.10, fy, .05, 6), (25, 32, fx, fz, fy, .04)], out=.15)
    return Played(m, f'{w}.stagger', eased(t, w, 0, (n - 12, n - 4)), drawn=False)


def guard_break(w):
    """His guard beaten down: the weapon struck wide, his chest laid open and he goes back three steps with it, bent double before he has it up again."""
    m = timing(w, 'guardBreak')
    n = m.frames
    g, r = stance.guard(w), stance.ready(w)
    y = float(M.euler_of(r.C)[0, 1])
    lead, rear, (fx, fz, fy), (bx, bz, by) = boots_of(w)
    s = 1 if lead == 'L' else -1
    P = lambda *a, **k: stance.pose(g, *a, **k)
    jolt = turned(g, y, -4, -2 * s, hips=(0.0, 0.005, -0.035), H=(10, 4 * s, -3 * s))  # driven in on him before it is through
    burst = P((0.0, 0.83, -0.10), (-4, -20 * s, 0), (-12, -30 * s, 0), (-20, -40 * s, -3), (8, 8 * s, -6), R=((-0.565, 1.44, -0.10), (105, 42), (40, -30), (-0.5, -0.8, -0.4)), L=((0.56, 1.44, 0.02), (0.4, -0.8, -0.4)))
    reel = P((0.0, 0.76, -0.17), (4, -26 * s, 0), (2, -40 * s, -3), (2, -52 * s, -6), (12, 12 * s, -8), R=((-0.55, 1.12, -0.24), (128, 2), (60, -60), (-0.6, -0.5, -0.6)), L=((0.44, 1.16, 0.14), (0.6, -0.7, -0.4)))
    drop = P((0.0, 0.735, -0.10), (12, -14 * s, 0), (24, -16 * s, 0), (34, -18 * s, -3), (28, 4 * s, 0), R=((-0.44, 0.93, 0.06), (70, -22), (90, -60), (-0.7, -0.3, -0.6)), L=((0.24, 0.92, 0.34), (0.8, -0.5, -0.3)))
    pant = P((0.0, 0.755, -0.07), (10, -12 * s, 0), (20, -12 * s, 0), (28, -13 * s, -2), (18, 2 * s, 0), R=((-0.43, 0.96, 0.08), (66, -24), (90, -60), (-0.7, -0.3, -0.6)), L=((0.24, 0.97, 0.33), (0.8, -0.5, -0.3)))
    up = [(n - 12, P((0.0, 0.80, -0.05), (7, -13, 0), (13, -16, 0), (15, -22, 0), (10, 0, 0), R=((-0.29, 1.05, 0.33), (116, 26), (-30, 60), (-0.75, -0.6, -0.1)), L=((0.02, 0.96, 0.42), (0.7, -0.7, 0.0))))] if w == 'axe' else []  # (swung up before him, for the left hand to catch)
    t = Take.keyed(n, [(0, g), (2, jolt), (7, burst), (14, reel), (25, drop), (36, pant), (44, bent(pant, (0, -0.012, 0), C=(3, 0, 0))), (52 if not up else 50, pant), *up, (n, r)],
                   lag={'hips': 0.0, 'B': 0.0, 'T': 0.0, 'C': 0.0, 'H': 1.5, 'R': 0.0, 'L': 0.8, 'hand': 1.0})
    t.steps(rear, (bx, bz, by), [(2, 8, bx * 1.1, bz - 0.20, by, .07, 16), (17, 24, bx * 1.15, bz - 0.13, by, .06, 14), (50, 59, bx, bz, by, .06)], out=.35, heel=[(0, 4), (10, 20), (27, 26), (48, 20), (n, 4)])
    t.steps(lead, (fx, fz, fy), [(8, 15, fx, fz - 0.20, fy, .06, 8), (57, 65, fx, fz, fy, .05)], out=.2)
    return Played(m, f'{w}.guardBreak', eased(t, w, 0, (n - 21, n - 10)), drawn=False)


def parried(w):
    """His own blow turned aside: the arm goes with the blade, up and out and behind him, and takes the rest of him after it; he is open for as long as it takes to find his feet and his breath."""
    m = timing(w, 'parried')
    n = m.frames
    r = stance.ready(w)
    lead, rear, (fx, fz, fy), (bx, bz, by) = boots_of(w)
    s = 1 if lead == 'L' else -1
    L = LENGTH.get(w, .94)
    P = lambda *a, **k: stance.pose(r, *a, **k)
    struck = P((-0.01, 0.82, 0.03), (2, 4, 0), (4, 6, 0), (4, 8, 0), (2, 0, 0), R=((-0.10, 1.34, 0.52), (10, 30), (60, 0), (-0.7, -0.7, 0)), L=((0.34, 1.12, 0.10), (0.7, -0.5, -0.4)))
    flung = P((-0.03, 0.84, -0.09), (-3, -28, 2), (-9, -50, 4), (-15, -72, 5), (4, 6, 5), R=((-0.50, 1.69, -0.24), (165, 38), (80, 10), (-0.7, -0.2, -0.7)), L=((0.44, 1.32, 0.30), (0.5, -0.8, -0.2)))
    spun = P((-0.05, 0.79, -0.16), (2, -34, 3), (0, -58, 6), (-2, -80, 7), (8, 10, 6), R=((-0.44, 1.36, -0.50), (170, 0), (90, -40), (-0.8, -0.3, -0.5)), L=((0.38, 1.22, 0.36), (0.6, -0.7, -0.1)))
    bow = P((-0.02, 0.73, -0.10), (14, -24, 0), (28, -32, 3), (39, -40, 4), (34, 8, 2), R=((-0.52, 0.92, -0.10), (112, -8 if L > 1 else -14), (100, -70), (-0.7, -0.2, -0.7)), L=((0.17, 0.79, 0.30), (0.9, -0.2, -0.3)))
    heave = P((-0.02, 0.75, -0.09), (12, -22, 0), (24, -28, 3), (33, -34, 3), (26, 6, 2), R=((-0.52, 0.95, -0.08), (108, -6 if L > 1 else -12), (100, -70), (-0.7, -0.2, -0.7)), L=((0.17, 0.82, 0.30), (0.9, -0.2, -0.3)))
    rise = P((-0.01, 0.79, -0.04), (8, -14, 0), (15, -16, 0), (19, -18, 0), (9, 0, 0), R=((-0.46, 0.99, 0.02), (80, -14), (100, -60), (-0.7, -0.3, -0.6)), L=((0.27, 0.99, 0.29), (0.8, -0.5, -0.3)))
    t = Take.keyed(n, [(0, struck), (6, flung), (15, spun), (28, bow), (40, heave), (52, bow), (63, heave), (77, rise), (n, r)],
                   lag={'hips': 0.0, 'B': 0.4, 'T': 0.2, 'C': 0.0, 'H': 1.5, 'R': -0.6, 'L': 1.5, 'hand': 0.4})
    t.steps(rear, (bx, bz, by), [(4, 11, bx * 1.2, bz - 0.19, by - 12 * s, .08, 16), (20, 27, bx * 1.2, bz - 0.13, by - 6 * s, .05, 12), (70, 79, bx, bz, by, .06)], out=.35, heel=[(0, 10), (13, 14), (30, 24), (68, 20), (n, 4)])
    t.steps(lead, (fx, fz, fy), [(11, 18, fx * 1.1, fz - 0.13, fy, .06, 8), (79, 88, fx, fz, fy, .05)], out=.25)
    return Played(m, f'{w}.parried', eased(t, w, None, (n - 24, n - 12), pin=(n,)), drawn=False)


THICK = {'cane': 0.02, 'axe': 0.03, 'razor': 0.02, 'cutlass': 0.055, 'rapier': 0.06}  # how far a weapon's line is over the ground it lies on: its guard, or its head's cheek


def lay_down(t, by, s='R', item='sheath', length=0.94, thick=0.02, lies=104):
    """What a hand has laid on the ground, broad side down, by the time he is (`by`, the share of the way at each frame): the hand palm down in line with its forearm as he `lies`, what is
    in it across the fingers. On the way there its far end is kept over the floor, and the hand comes up off it as far as it needs."""
    up = np.array([0.0, 1.0, 0.0])
    P = np.einsum('nij,nj->ni', t.C, t.pole[s])
    E, A, _, _ = two_bone(t.shoulder(s), t.wrist_at(s), F.UPPER, F.FORE, P)
    head = M.unit((A - E) * [1, 0, 1])
    head[:lies] = head[lies]  # (which way that is means nothing while the forearm is upright)
    flat = M.look(head, np.cross(up, head) * (1.0 if s == 'R' else -1.0))
    H, (g, off) = M.between(t.C @ t.hand[s], flat, by), t.grasp(s, item)
    for _ in range(4):  # (it is held off the wrist, so turning the hand moves it)
        o, d = t.wrist_at(s) + np.einsum('nij,nj->ni', H, off), -(H @ g)[:, :, 1]
        H = M.aligned(d, d + up * (np.maximum(thick - o[:, 1] - d[:, 1] * length, 0) / length)[:, None]) @ H
    t.hand[s] = M.T(t.C) @ H
    short = np.maximum(thick - t.held(s, item)[0][:, 1], 0)
    return t.put_wrist(s, t.wrist_at(s) + up * short[:, None])


def death(w):
    """Run through, he stands a moment not believing it; the knees go, he kneels, and falls on his face and lies there."""
    m = timing(w, 'death')
    n = m.frames
    f = np.arange(n + 1)
    from motion.take import through
    u = through([(0, 12), (12, 20), (30, 36), (44, 49), (54, 54.5), (68, 60), (82, 70), (94, 80), (106, 90), (124, 98), (n, 105)], n)
    t = Take.perform('death-a', u, still=True, weapon=w)
    r = stance.ready(w)
    t.slide((-t.hips[0, 0], 0, -t.hips[0, 2] - 0.05))
    down = M.ramp(f, 84, 104)
    for s in SIDES:  # his arms thrown out as the ground comes up, and left where they fall
        sgn = -1.0 if s == 'R' else 1.0
        t.add(s + '.arm', np.stack([-34 * down, 0 * down, sgn * 24 * down], -1))
    t.add('H', np.stack([0 * down, 48 * down, 0 * down], -1), own=True)  # his cheek to the ground
    need = np.maximum(dodges.depth(t), 0)
    k = np.hanning(9)[1:-1]
    need = np.maximum(need, np.convolve(np.pad(need, 3, mode='edge'), k / k.sum(), mode='valid'))
    t.slide(np.stack([0 * need, need, 0 * need], -1))
    for s in SIDES:  # nothing under the floor: a boot's toe, a knee
        t.ankle[s][:, 1] -= np.minimum(t.low(s), 0)
        rest = M.ramp(f, 100, 116)  # and his shins let down: the insteps on the ground
        t.foot[s] = M.between(t.foot[s], M.euler(np.repeat([[142.0, -10.0 if s == 'R' else 10.0, 0.0]], n + 1, 0)), rest)
        t.ankle[s][:, 1] += (0.125 - t.ankle[s][:, 1]) * rest
    for s in SIDES:  # nor a hand
        at = t.wrist_at(s)
        t.put_wrist(s, np.stack([at[:, 0], np.maximum(at[:, 1], 0.055), at[:, 2]], -1))
    lay_down(t, M.ramp(f, 78, 96), 'R', length=LENGTH[w], thick=THICK[w])
    if w == 'cane':
        lay_down(t, M.ramp(f, 74, 94), 'L', length=0.92)
    start = r.at(np.zeros(n + 1))
    t = Take.mix(start, t, M.ramp(f, -1, 7), legs=M.ramp(f, 0, 12))
    fallen = M.ramp(f, 74, 92)  # (what lies on the ground lies as it was laid)
    t = dodges.off_ground(eased(t, w, pin=(0,), line=0.35 + 4.0 * fallen), w)
    return Played(m, f'{w}.death', t, root=np.zeros((n + 1, 3)), cap=False)


def build():
    return [c for w in WEAPONS for c in (stagger(w), guard_break(w), parried(w), death(w))]
