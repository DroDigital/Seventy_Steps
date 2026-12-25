"""The dodges (2026-12-22), one of each for every weapon, for what is in his hands decides how he can fall: a dive over the right shoulder that comes up on guard, and a spring straight back.
From CC0 performances (motion/CREDITS.md). In the roll the weapon is held out to his right, square to the way he turns over, so it goes round with him and never through the ground."""
import numpy as np
from clipkit import timing
from clips import blow, stance
from model_arms import ends
from motion import maths as M
from motion.take import AT, SIDES, Played, Take, through, stride

WEAPONS = ('cane', 'axe', 'razor', 'cutlass', 'rapier')
FLESH = {'hips': 0.135, 'waist': 0.135, 'ribs': 0.150, 'shoulder': 0.085, 'head': 0.125}  # metres from a joint to the outside of the coat, or of the hat


def depth(t):
    """(n,) how far the lowest of his trunk and head is under the floor."""
    chest = t.hips + t.T @ AT['chest']
    head = t.hips + t.T @ AT['chest'] + t.C @ (AT['head'] + (0, 0.10, 0))
    low = [t.hips[:, 1] - FLESH['hips'], (t.hips + t.T @ (AT['chest'] * 0.5))[:, 1] - FLESH['waist'], chest[:, 1] - FLESH['ribs'], (chest + t.C @ np.array([0, 0.15, 0]))[:, 1] - FLESH['ribs'],
           head[:, 1] - FLESH['head'], *(t.shoulder(s)[:, 1] - FLESH['shoulder'] for s in SIDES)]
    return -np.min(low, axis=0)


def lift(t, a, b):
    """Raised to lie on the floor and not in it, over the frames `a` to `b`."""
    need = np.maximum(depth(t), 0) * M.bump(t.t, a, a + 4, b - 4, b)
    k = np.hanning(7)[1:-1]
    need = np.maximum(need, np.convolve(np.pad(need, 2, mode='edge'), k / k.sum(), mode='valid'))
    return t.slide(np.stack([0 * need, need, 0 * need], -1))


ARMS = 9  # the frame of the roll by which his arms are the performance's
SHEATH = [(x, -0.92, 0.02 + z) for x, z in ((0.014, 0), (-0.014, 0), (0, 0.014), (0, -0.014))]  # its foot


def off_ground(t, w, least=0.008):
    """Where an end of what he holds would go into the ground, the hand that has it is brought up by as much, over the frames about it."""
    k = np.hanning(9)[1:-1]
    for s, far in (('R', ends(w)), *((('L', SHEATH),) if w == 'cane' else ())):
        for _ in range(2):
            o, W = t.held(s)[:2]
            need = np.maximum(least - np.min([o[:, 1] + (W @ np.array(p, float))[:, 1] for p in far], axis=0), 0)
            need = np.maximum(need, np.convolve(np.pad(need, 3, mode='edge'), k / k.sum(), mode='valid'))
            t.put_wrist(s, t.wrist_at(s) + np.stack([0 * need, need, 0 * need], -1))
    return t


def swung_clear(t, least=0.09, length=0.92):
    """The sheath in his left hand turned up by as much as its foot would be in the ground, over the frames about it."""
    k = np.hanning(13)[1:-1]
    for _ in range(4):  # (it is held off the wrist, so turning the hand moves it)
        o, W = t.held('L')[:2]
        need = np.maximum(least - (o[:, 1] - W[:, 1, 1] * length), 0) / length
        need = np.maximum(need, np.convolve(np.pad(need, 5, mode='edge'), k / k.sum(), mode='valid'))
        d = -W[:, :, 1]
        t.hand['L'] = M.T(t.C) @ M.aligned(d, d + np.stack([0 * need, need, 0 * need], -1)) @ t.C @ t.hand['L']
    return t


def limb(t, s, at, w, blade=None, item='sheath', pole=(-0.6, -0.5, -0.6)):
    """A hand held at `at` in the ribs' own frame by the share `w`, what is in it pointing `blade` there, its wrist easy."""
    at, pole = np.asarray(at, float), M.unit(np.asarray(pole, float))
    f = np.array([1.0 if s == 'R' else -1.0, 1, 1])
    k = t.copy()
    k.wrist[s] = np.repeat([at * f], t.n, 0) - 0.0
    k.pole[s] = np.repeat([pole * f], t.n, 0)
    if blade is not None:
        d = M.unit(np.asarray(blade, float)) * f
        one = k.cut(0, 0)
        one.T = one.C = np.eye(3)[None]
        _, W, g = one.held(s, item)
        F = M.aligned(-W[:, :, 1], d[None]) @ W
        one.hand[s] = F @ M.T(g)
        one.free(s, item)
        k.hand[s] = np.repeat(one.hand[s], t.n, 0)
        k.pole[s] = np.repeat(one.pole[s], t.n, 0)
    return Take.mix(t, k, w, legs=0.0)


def roll(w):
    m = timing(w, 'roll')
    n = m.frames
    f = np.arange(n + 1)
    r = stance.ready(w)
    # the source's own frames: the spring, the dive, the hands down, over the shoulder, the boots under him, up
    u = through([(0, 0.6), (3, 3.0), (7, 7.0), (12, 11.6), (17, 15.8), (23, 20.4), (28, 24.4), (33, 28.2), (39, 32.0), (n, 36.0)], n)
    t = Take.perform('roll-rm', u, still=False, weapon=w)
    k = m.motion[2] / (t.hips[-1, 2] - t.hips[0, 2])
    z = t.hips[:, 2] - t.hips[0, 2]
    t.slide(np.stack([0 * z, 0 * z, z * (k - 1) - t.hips[0, 2]], -1))
    over = M.bump(f, 8, 14, 22, 29)
    # over the right shoulder: the head tucked to the left, chin on his breast
    t.add('C', np.stack([0 * over, 14 * over, -10 * over], -1), own=True)
    t.add('H', np.stack([26 * over, 16 * over, 14 * over], -1), own=True)
    tuck = M.bump(f, 5, 12, 26, 38)
    t = limb(t, 'R', (-0.02, -0.27, 0.23), M.bump(f, 0, 6, 30, 44), blade=(-1.0, -0.08, 0.22))
    if w == 'cane':
        t = limb(t, 'L', (-0.03, -0.24, 0.25), M.bump(f, 2, 9, 28, 40), blade=(-1.0, -0.05, 0.25))
    t = lift(t, 6, 34)
    path = stride(m)
    # out of the stance he had, and up into it
    s = r.at(np.zeros(n + 1))
    after = Take.mix(s, t, M.ramp(f, -2, ARMS))
    t = Take.mix(s, t, M.ramp(f, -2, 4))
    for part in ('clav', 'wrist', 'pole', 'hand'):  # (his arms after the rest of him: the spring is in his legs)
        for x in SIDES:
            getattr(t, part)[x] = getattr(after, part)[x]
    t.hold = after.hold
    e = r.at(np.zeros(n + 1)).slide(path[-1])
    if w == 'rapier':  # the free hand has the furthest to go, out and up behind him: it sets off as soon as the ground lets go of it
        k = t.copy()
        for part in ('clav', 'wrist', 'pole', 'hand'):
            getattr(k, part)['L'] = getattr(e, part)['L'].copy()
        t = Take.mix(t, k, M.ramp(f, 21, n - 3), legs=0.0)
    t = Take.mix(t, e, M.ramp(f, n - 18, n - 1), legs=0.0)
    home, z1 = r.boots(), path[-1][2]
    t = blow.settle(t, 34, {side: dict(steps=[(a, b, home[side][1][0], home[side][1][1] + z1, home[side][1][2])], out=.12) for side, a, b in (('L', 34, 41), ('R', 39, n - 1))})
    t.settle('R', roll=0.2, quick=2.5, pin=(0, n))
    if w == 'axe':  # let go for the fall, and caught again
        k = t.copy().both(-0.235, pole=(0.5, -0.8, 0.1), pin=(0, n)).clasped(-0.235, quick=2.5, pin=(0, n))
        t = Take.mix(t, k, np.maximum(M.ramp(f, 4, 0), M.ramp(f, n - 8, n - 2)), legs=0.0)
    if w == 'cane':
        t.settle('L', roll=0.0, line=0.5, quick=2.5, pin=(0, n))
    else:
        t.elbowed('L', quick=2.5, pin=(0, n)).limber('L', flex=(-34.0 - 42.0 * M.bump(f, 8, 11, 15, 19), 42.0))  # (bent right back only while his weight goes over it)
    off_ground(t, w)
    return Played(m, f'{w}.roll', t, root=path, drawn=False)


def hop(t, s, path, start, end, lift, land, height, land_pitch=18.0, out=0.15, heel=None):
    """A boot that leaves the ground with him and comes down with him: standing at `start` (x, z, yaw) up to the frame `lift`, at `end` from `land`, and between the two carried along with
    his hips, not across the floor."""
    f = t.t.astype(float)
    t.steps(s, start, [(lift, land, end[0], end[1], end[2], height, land_pitch)], out=out, heel=heel)
    u = M.smooth(np.clip((f - lift) / (land - lift), 0, 1))
    z = np.interp(f, np.arange(len(path)), path[:, 2])
    a, b = start[1] - np.interp(lift, np.arange(len(path)), path[:, 2]), end[1] - np.interp(land, np.arange(len(path)), path[:, 2])
    e = np.clip((f - lift) / (land - lift), 0, 1)
    keyed = start[1] + (end[1] - start[1]) * (M.smooth(e) * 0.6 + e * 0.4 if land - lift < 10 else M.smooth(e))
    air = (f > lift) & (f < land)
    t.ankle[s][:, 2] += np.where(air, z + a + (b - a) * u - keyed, 0)
    return t


def backstep(w):
    """A spring straight back: the knees give, both boots leave the ground with him, he comes down on the ball of the one behind and takes it in the knee, and the other is drawn in after it."""
    m = timing(w, 'backstep')
    n = m.frames
    f = np.arange(n + 1)
    r = stance.ready(w)
    path = stride(m)
    z1 = path[-1][2]
    b = r.boots()
    P = lambda dz, dy, lean, twist=0.0: _lean(r, dz, dy, lean, twist)
    t = Take.keyed(n, [(0, r), (2, P(0.05, -0.05, 9)), (6, P(0.03, 0.05, 15, 5)), (10, P(-0.02, 0.035, 14, 6)), (14, P(-0.05, -0.095, 10, 3)), (18, P(-0.02, -0.075, 5, 1)), (n, r)], lag={'hips': 0.0, 'B': 0.0})
    t.slide(path)
    lead, rear = ('L', 'R') if w != 'rapier' else ('R', 'L')
    (fx, fz, fy), (bx, bz, by) = b[lead][1], b[rear][1]
    hop(t, rear, path, (bx, bz, by), (bx, bz + z1 - 0.03, by), 2, 12, .075, 22.0, out=.25, heel=[(0, 6), (2, 30), (12, 24), (17, 8), (n, 6)])
    hop(t, lead, path, (fx, fz, fy), (fx, fz + z1, fy), 3, 15, .06, 8.0, heel=[(0, 0), (3, 34), (4, 0)])
    # the arms go forward as he goes back, and come in
    fly = M.bump(f, 1, 6, 11, 21)
    t.reach('R', np.stack([-0.03 * fly, 0.035 * fly, 0.09 * fly], -1))
    t.settle('R', quick=1.6, pin=(0, n))
    if w == 'axe':
        t.both(-0.235, pole=(0.5, -0.8, 0.1), pin=(0, n)).clasped(-0.235, quick=1.6, pin=(0, n))
    else:
        t.reach('L', np.stack([0.05 * fly, 0.06 * fly, 0.10 * fly], -1))
        t.settle('L', roll=0.0, line=0.5, quick=1.6, pin=(0, n)) if w == 'cane' else t.elbowed('L', quick=1.6, pin=(0, n)).limber('L')
    return Played(m, f'{w}.backstep', t, root=path, drawn=False)


def _lean(r, dz, dy, lean, twist):
    t = r.copy()
    t.shift([(0, (0, dy, dz))])
    t.add('B', (lean * 0.6, 0, 0)).add('spine', (lean * 0.55, twist, 0))
    t.H = M.euler([(2, 0, 0)])
    return t


def build():
    return [c for w in WEAPONS for c in (roll(w), backstep(w))]
