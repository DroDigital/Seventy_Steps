"""A weapon oil laid along what he has in his hand (2026-12-29, docs/AFFLICTIONS.md §4), as he walks on, made for every weapon since both his hands are wanted for it: a cloth with the oil's phial in
the fold of it comes out of the breast of his coat, the weapon across before him; one short rub at the guard, then the cloth drawn out along it to the point while his other hand draws it back
through, as a bow goes over a string, his eyes on the cloth all the way; he turns the edge up to the light and looks along it, and the cloth goes back in his coat.

The cloth lies where the weapon is and not where it was keyed: its middle on the steel (`LINE`), its length along it."""
import numpy as np
import grip as G
from clipkit import timing
from clips import stance
from clips.items import WEAPONS, bent, over_walk, touch, walking, way, _gaze
from motion import maths as M, wrist
from motion.take import Take

SEAT = np.array([0.0, -0.050, 0.02])  # of the cloth, in its own frame: the middle of what is wound about the steel
LINE = {  # the way of the cloth along each, in the weapon's own frame (y, z): from beside the guard to the point; the axe's along its edge, heel to toe, from the end of the haft
    'cane': [(-0.175, 0.020), (-0.900, 0.020)],
    'axe': [(-0.560, 0.030), (-0.690, 0.110), (-0.920, 0.120)],
    'razor': [(-0.085, 0.026), (-0.270, 0.028)],
    'cutlass': [(-0.185, 0.030), (-0.320, 0.022), (-0.460, 0.004), (-0.600, -0.024), (-0.745, -0.052)],
    'rapier': [(-0.190, 0.020), (-1.030, 0.020)],
}
# where the cloth is, and which way the weapon points (az, el), as it begins and as it leaves the point
BEGIN = {'cane': ((0.030, 1.190, 0.430), (-60, 10)), 'axe': ((0.200, 1.220, 0.465), (-62, 14)), 'razor': ((0.010, 1.220, 0.400), (-56, 16)), 'cutlass': ((0.030, 1.190, 0.430), (-60, 10)),
         'rapier': ((0.040, 1.190, 0.430), (-60, 10))}
END = {'cane': ((0.480, 1.260, 0.400), (-74, 17)), 'axe': ((0.370, 1.250, 0.500), (-68, 17)), 'razor': ((0.190, 1.260, 0.420), (-64, 20)), 'cutlass': ((0.440, 1.260, 0.410), (-72, 16)),
       'rapier': ((0.520, 1.270, 0.380), (-76, 17))}
EDGE, SPREAD = {'axe': (0, 62)}, 50  # which way the edge looks (az, el) while he does it, and by how much it may be off that
POLE = (-0.75, -0.6, -0.25)
TOOK, FIRST, HOME = 7, 15, 62  # the cloth in his hand, on the steel, and back in his coat
COAT = ((0.060, 1.255, 0.225), (-0.90, 0.30, -0.10), (0.15, 0.1, -1.0), (0.80, -0.55, 0.15))  # the breast of it: the palm, its fingers in under the lapel, facing him; the elbow


def on_steel(w, u):
    """The place of the cloth on the weapon's own frame, the share `u` (n) of the way along it."""
    p = np.array(LINE[w], float)
    s = np.r_[0, np.cumsum(np.linalg.norm(np.diff(p, axis=0), axis=1))]
    y, z = (np.interp(np.asarray(u, float) * s[-1], s, p[:, i]) for i in (0, 1))
    return np.stack([0 * y, y, z], -1)


def share(t, it):
    """How far along the cloth is: a short rub up and back at the guard, then out along the whole of it, slower as he bears on it past the middle, and off the point."""
    return np.asarray(M.curve([(0, 0.0), (FIRST, 0.0), (FIRST + 4, 0.13), (FIRST + 8, 0.02), (FIRST + 14, 0.26), (FIRST + 22, 0.66), (it, 1.0), (it + 3, 1.06), (it + 40, 1.06)], t)).reshape(-1)


def bearing(k, w, at, aim, u, pole=POLE):
    """The one-frame pose `k` with the weapon pointing `aim`, and the share `u` of the way along it at the place `at`: its edge turned as his wrist has it easiest (an axe's as EDGE has it, within
    SPREAD degrees), and slanted in his fist by as much as that wants."""
    k.arm = w
    d = way(*aim)
    e = way(*EDGE.get(w, (aim[0] + 180, 78)))
    ease = np.arange(0.0, 360, 10) if w not in EDGE else np.arange(-SPREAD, SPREAD + 1, 10)
    slants = np.arange(8.0, 57, 8)
    turn, slant = (v.ravel() for v in np.meshgrid(ease, slants))
    W0 = M.look(M.unit(d)[None], M.unit(e)[None])
    W = np.einsum('nij,jk->nik', M.from_rotvec(M.unit(d)[None] * np.radians(turn)[:, None]), W0[0])
    t = k.at(np.zeros(len(turn)))
    t.pole['R'] = np.einsum('nji,nj->ni', t.C, M.unit(np.array([pole], float)))
    t.hold = np.stack([G.fist(v) for v in slant])
    t.carry(np.asarray(at, float)[None] - np.einsum('nij,nj->ni', W, on_steel(w, [u])), W)
    bend, over = wrist.beyond(*wrist.of(t, 'R'))
    far = np.maximum(0.0, np.linalg.norm(t.wrist['R'], axis=-1) - 0.565)
    cost = bend ** 2 + over ** 2 + (far / 0.02) ** 2 + 2 * np.maximum(0, np.abs(wrist.shouldered(t, 'R')) - 0.8) ** 2 + 0.2 * (np.maximum(0, slant - G.TILT) / 30) ** 2 + (w in EDGE) * 0.3 * (turn / 60) ** 2
    return t.at([float(np.argmin(cost))])


def rubbing(t, f, u, w):
    """The pose of `t` at the frame `f` with the cloth in his left hand on the weapon there, rolled about it to where he has it easiest, and over the edge of an axe."""
    k = t.at([float(f)])
    o, W = k.weapon()
    p = (o + np.einsum('nij,nj->ni', W, on_steel(w, [u])))[0]
    d = -W[0][:, 1]
    a = np.radians(np.arange(0.0, 360, 10))
    x, z = W[0][:, 0], W[0][:, 2]
    out = x * np.sin(a)[:, None] + z * np.cos(a)[:, None]  # the way his palm looks
    k = k.at(np.zeros(len(a)))
    k.pole['L'] = np.einsum('nji,nj->ni', k.C, M.unit(np.array([[0.75, -0.65, 0.05]])))
    k.hand['L'] = M.T(k.C) @ M.look(np.broadcast_to(d, (len(a), 3)), out) @ M.T(k.held('L', 'oilcloth')[2])
    for _ in range(2):
        touch(k, 'oilcloth', SEAT, p[None])
    k.easy('L', most=70.0, apart=True)
    bend, turn = wrist.beyond(*wrist.of(k, 'L'))
    far = np.maximum(0.0, np.linalg.norm(k.wrist['L'], axis=-1) - 0.565)
    cost = bend ** 2 + turn ** 2 + 3 * np.maximum(0, np.abs(wrist.shouldered(k, 'L')) - 0.7) ** 2 + (far / 0.02) ** 2
    if w == 'axe':
        cost = cost + 0.8 * (1 + np.cos(a))  # (from before the edge, and not from behind it)
    return k.at([float(np.argmin(cost))])


def coat(w):
    from clips.held import hand
    m = timing(w, 'coat')
    n, it = m.frames, m.item
    b, own = walking().copy(), stance.ease(w)
    b.arm = w
    b.given(0, own, 0)
    (p0, a0), (p1, a1) = BEGIN[w], END[w]
    p0, p1, a0, a1 = (np.array(v, float) for v in (p0, p1, a0, a1))

    def over(f, C, more=(0, 0, 0), turn=(0, 0), look=True):
        """The weapon where it is at the frame `f` of the rubbing, his ribs turned `C`, his eyes on the cloth."""
        u = float(share([f], it)[0])
        q = np.clip(u, 0, 1)
        at = p0 + (p1 - p0) * q + np.array(more, float)
        k = bearing(bent(b, C=C, T=tuple(c * 0.5 for c in C)), w, at, a0 + (a1 - a0) * q + np.array(turn, float), min(u, 1.0))
        return _gaze(k, at) if look else k

    def raised(at, aim, C, H):
        """The weapon held up to be looked along."""
        d = way(*aim)
        k = bent(b, C=C, T=tuple(c * 0.5 for c in C), H=H)
        return bearing(k, w, np.array(at) - d * on_steel(w, [0.0])[0, 1], aim, 0.0, (-0.8, -0.6, -0.1))

    mid = FIRST + 14
    keys = [(0, b), (5, bent(over(FIRST, (4, 2, 0), (-0.10, -0.06, -0.06), (14, -12), look=False), H=(16, -10, 3))), (11, over(FIRST, (7, -3, 1), (-0.02, 0, 0), (4, 0))),
            (FIRST, over(FIRST, (8, -6, 1))), (FIRST + 4, over(FIRST + 4, (9, -4, 1))), (FIRST + 8, over(FIRST + 8, (8, -7, 2))), (mid, over(mid, (9, -3, 1))), (mid + 8, over(mid + 8, (8, 3, 0))),
            (it, over(it, (6, 9, -2))), (it + 4, over(it, (4, 10, -3), (0.0, 0.05, 0.05), (10, 6))),
            (it + 9, raised((-0.215, 1.300, 0.330), (-24, 34), (3, -4, 2), (4, 4, -9))), (it + 13, raised((-0.220, 1.290, 0.330), (-18, 30), (3, -5, 2), (5, 2, -10))), (n, b)]
    if w == 'axe':  # (off his shoulder and out past the brim of his hat, and back there the same way)
        off = lambda dz: raised((-0.300, 1.300, 0.330 + dz), (18, 74), (4, 0, 0), (6, 0, 0))
        keys[1:2] = [(3, off(0.0)), (7, bent(over(FIRST, (5, 2, 0), (-0.08, 0.04, 0.05), (26, 26), look=False), H=(14, -6, 2)))]
        keys[-1:] = [(n - 4, off(0.0)), (n, b)]
    still = {k: 0.0 for k in ('hips', 'B', 'T', 'C', 'R', 'L', 'hand')}
    t = Take.keyed(n, keys, lag=dict(still, H=0.8))
    t.arm = w
    quiet = M.bump(t.t, FIRST - 3, FIRST, it, it + 3)
    t.settle('R', roll=0.5 + (2.0 if w == 'axe' else 0.4) * quiet, line=0.5 + 1.6 * quiet, elbow=0.6, quick=2.0, pin=(0, n))

    # the cloth, where the weapon now is
    at, f, p, pole = COAT
    breast = lambda i, dx=(0, 0, 0): (i, hand(t.at([float(i)]), np.array(at) + dx, f, p, pole))
    marks = [FIRST, FIRST + 4, FIRST + 8, mid, mid + 4, mid + 8, mid + 13, it]
    ways = [(0, t.at([0.0])), breast(TOOK - 1), breast(TOOK + 1, (0.02, 0.0, 0.03))]
    ways += [(i, rubbing(t, i, float(share([i], it)[0]), w)) for i in marks]
    k = t.at([float(it + 7)])
    ways += [(it + 7, hand(k, (0.33, 1.13, 0.36), (-0.45, 0.45, 0.77), (-0.35, -0.55, 0.2), (0.75, -0.65, 0.0))), breast(HOME - 2, (0.02, 0.0, 0.03)), breast(HOME + 1), (n, t.at([float(n)]))]
    left = Take.keyed(n, ways, lag=still)
    for part in ('hips', 'B', 'T', 'C', 'H'):
        setattr(left, part, getattr(t, part).copy())
    for part in ('clav', 'wrist', 'pole', 'hand'):
        getattr(t, part)['L'] = getattr(left, part)['L'].copy()
    laid = M.bump(t.t, FIRST - 2, FIRST, it - 1, it + 1.5)

    def steel():
        o, W = t.weapon()
        return o + np.einsum('nij,nj->ni', W, on_steel(w, np.clip(share(t.t, it), 0, 1)))

    touch(t, 'oilcloth', SEAT, steel(), laid)
    t.settle('L', item='oilcloth', hold='kept', about=SEAT, roll=0.15 + 0.6 * laid * (w == 'axe'), line=0.15 + 0.5 * laid, elbow=0.5, quick=2.0, pin=(0, n))
    touch(t, 'oilcloth', SEAT, steel(), laid)
    return over_walk(f'{w}.coat', m, t, props=['oilcloth'], both=1, marks={'item': it, 'took': TOOK, 'props': HOME})


def build():
    return [coat(w) for w in WEAPONS]
