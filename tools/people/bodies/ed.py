"""
The Thing on the Doorstep (docs/those_who_wait/ed.md): "one of Edward's overcoats, its bottom almost touching the ground, and its sleeves rolled back yet still
covering the hands", "a slouch hat pulled low", "a black silk muffler". Nothing of what is under it: the sleeves end in the dark they came with, the coat is closed within,
and the hat, which came as a cowboy's, is let down to a soft wide one that lies on the collar.
"""
import numpy as np

SHELL = 'own'
LIMITS = (12000, 5200, 2200)
HANDS = None
EYES = None

HAT = (0.018, 0.019)  # the middle of its crown, from the left and ahead, metres
BRIM = 0.135  # how far from there the crown ends and the brim begins
WAIST, HEM = 0.95, 0.165  # where the coat's waist and the lowest of its hem hang at rest (the figure stands sunk in its knees: the hem comes down to the ground)


def spare(P):
    """The collar, the lapels, the silk and the hat, and the cuffs; the hem's edge."""
    from bodykit import ramp
    y, d = P[:, 1], np.abs(P[:, 0])
    brim = np.hypot(P[:, 0] - HAT[0], P[:, 2] - HAT[1])
    edge = ramp(0.24, 0.28, brim) * (d < 0.4) * (y > 1.5)  # (the felt is thin: its rim is a line, not a saw)
    return np.clip(0.9 * edge + 0.75 * ramp(1.38, 1.5, y) * (d < 0.4) + 0.5 * ramp(0.7, 0.8, d) + 0.25 * ramp(0.3, 0.1, y), 0, 0.95)


def hat_of(kit, take):
    """Which points are the hat's: what hangs together with its crown, once the head it sits on is cut away under it."""
    x, y, z = (take.P - [HAT[0], 0, HAT[1]]).T
    r = np.hypot(x, z)
    neck = (r < 0.128) & (y < 1.71)
    low = y < 1.6
    free = ~(neck | low)[take.T].any(1)
    part = np.full(len(take.T), -1)
    part[free] = kit.pieces(take.T[free], len(take.P), take.P)
    crown = np.argmax(y)
    P, T, one = kit.bare(take.P, take.T)
    top = part[(one[take.T] == one[crown]).any(1)].max()
    hat = np.zeros(len(P), bool)
    hat[one[take.T[part == top]]] = True
    return hat[one]


def slouched(kit, P, hat):
    """The hat let down: its crown lower and rounder, its brim, which was rolled up at the sides, laid out and hanging, lowest before the face."""
    q = P.copy()
    x, y, z = (P - [HAT[0], 0, HAT[1]]).T
    r, a = np.hypot(x, z), np.arctan2(x, z)
    brim = hat & (r > BRIM - 0.01)
    # where the middle of the brim's felt is, by the way and the distance out
    from scipy.interpolate import RBFInterpolator
    some = np.flatnonzero(brim & (y < np.where(r < 0.16, 1.76, 2)))
    cells = {}
    for i in some:
        cells.setdefault((int((a[i] + np.pi) / (2 * np.pi) * 36) % 36, int((r[i] - BRIM) / 0.018)), []).append(i)
    keys = [k for k, v in cells.items() if len(v) > 3]
    at = np.array([[np.sin((k[0] + .5) / 36 * 2 * np.pi - np.pi) * (BRIM + (k[1] + .5) * .018), np.cos((k[0] + .5) / 36 * 2 * np.pi - np.pi) * (BRIM + (k[1] + .5) * .018)] for k in keys])
    mids = np.array([(np.percentile(y[cells[k]], 3) + np.percentile(y[cells[k]], 97)) / 2 for k in keys])
    felt = RBFInterpolator(at, mids, neighbors=24, smoothing=2e-4)
    H = P[hat]
    hx, hy, hz = (H - [HAT[0], 0, HAT[1]]).T
    hr, ha = np.hypot(hx, hz), np.arctan2(hx, hz)
    edge = np.maximum(hr, BRIM)
    was = felt(np.stack([np.sin(ha) * edge, np.cos(ha) * edge], 1))
    out = np.clip((hr - BRIM) / 0.15, 0, 1.2)
    level = 1.632
    hang = 0.058 + 0.028 * np.cos(ha) + 0.012 * np.sin(ha * 2 + 0.6) + 0.007 * np.sin(ha * 5 + 1.1)  # lowest ahead, never even
    lies = level - hang * out ** 1.5
    on = kit.ramp(BRIM - 0.03, BRIM + 0.02, hr)
    high = np.clip((hy - 1.715) / (P[hat, 1].max() - 1.715), 0, 1)
    crown = level + np.clip(hy - 1.715, -0.06, None) * (0.8 - 0.1 * high) + 0.016 * high * np.sin(ha + 0.5)
    ny = np.where(on > 0, on * (lies + np.clip(hy - was, -0.03, 0.03)) + (1 - on) * crown, crown)
    swell = 1.17 + (1 - on) * (0.1 * np.sin(np.pi * high ** 0.7) - 0.1 * high ** 3)  # (it was made to fit; this one is too large, as all that it wears is)
    q[hat] = np.stack([HAT[0] + hx * swell, ny, HAT[1] + hz * swell], 1)
    # the head within it goes down with it, and stays under the brim
    head = ~hat & (r < BRIM + 0.02) & (y > 1.56)
    q[head, 1] = 1.56 + (y[head] - 1.56) * (level + 0.02 - 1.56) / (1.75 - 1.56)
    # and so does the collar's top, which stood up to where the brim now is
    stands = ~hat & ~head & (y > 1.52)
    q[stands, 1] = 1.52 + (y[stands] - 1.52) * 0.72
    return q


def takes(kit, said):
    take = kit.take(said['selected'], said['sha256'], 'ed')
    hat = hat_of(kit, take)
    take = take.moved(slouched(kit, take.P, hat))
    take.hat = hat
    return [take]


def laid(kit, rig, takes):
    from scipy.spatial import cKDTree
    whole = takes[0]
    hats = cKDTree(whole.P)
    # the two legs: what hangs together below the coat's lining, but for the coat
    P, T, one = kit.bare(whole.P, whole.T)
    low = (P[T][:, :, 1] < 0.52).all(1)
    part = np.full(len(T), -1)
    part[low] = kit.pieces(T[low], len(P))
    legs = np.zeros(len(P), int)
    for k in range(1, part.max() + 1):
        own = np.unique(T[part == k])
        if len(own) > 200 and np.ptp(P[own, 1]) > 0.3:
            legs[own] = 1 if P[own, 0].mean() > 0 else -1
    legs = legs[one]
    axis = {side: kit.arm_axis(whole.P, side, 0.36, 0.86 if side == 'R' else 0.9, 1.24, 1.62) for side in 'RL'}
    middle = 0.012
    # what faces inward is the lining
    f = np.cross(P[T[:, 1]] - P[T[:, 0]], P[T[:, 2]] - P[T[:, 0]])
    normal = np.zeros_like(P)
    for c in range(3):
        np.add.at(normal, T[:, c], f)
    normal /= np.maximum(np.linalg.norm(normal, axis=1, keepdims=True), 1e-12)
    way = P * [1, 0, 1]
    way /= np.maximum(np.linalg.norm(way, axis=1, keepdims=True), 1e-9)
    faces = (normal * way).sum(1) - 0.6 * np.minimum(normal[:, 1], 0) * -1
    for _ in range(6):  # (even over a fold's width)
        total, n = np.zeros(len(P)), np.zeros(len(P))
        for a, b in ((0, 1), (1, 2), (2, 0)):
            np.add.at(total, T[:, a], faces[T[:, b]])
            np.add.at(n, T[:, a], 1)
        faces = (faces + total / np.maximum(n, 1)) / 2
    inward = kit.ramp(0.1, -0.25, faces)[one]

    def place(p, _):
        at = hats.query(p)[1]
        hat, leg = whole.hat[at], legs[at]
        p = p - [middle, 0, 0]
        x, y, z = p.T
        n = len(p)
        shares = kit.Shares(rig.bound, n)
        # the trunk and the coat: not so broad as it was drawn, deeper, round as a bell; humped behind the shoulders
        q = p.copy()
        drop = kit.ramp(1.15, 0.6, y)
        q[:, 0] *= 0.9 - 0.09 * drop
        q[:, 2] = (z - 0.005) * (1.02 + 0.13 * drop)
        q[:, 1] = np.interp(y, [0.0, 0.95, 2.0], [HEM, WAIST, 2.0])
        hump = np.exp(-((y - 1.4) / 0.17) ** 2 - (x / 0.23) ** 2) * kit.ramp(0.0, -0.17, z)
        q[:, 2] -= 0.075 * hump
        q[:, 1] += 0.03 * hump
        above = kit.ramp(0.84, 1.0, q[:, 1])
        coat = np.where(leg == 0, 1.0, 0.0)
        shares.put('torso', coat * above)
        within = coat * (1 - above)
        # What closes it from within goes with the hips, high up in the dark, not with the hem: far from the cloth it would be flung about by it
        out = np.hypot(q[:, 0] / np.interp(q[:, 1], [0.17, 0.57, 0.93], [0.56, 0.47, 0.34]), q[:, 2] / 0.325)
        inner = coat * inward[at] * (q[:, 1] < 0.8)
        ringed = np.maximum(1 - inner, kit.ramp(0.5, 0.8, out))
        up = inner * (1 - kit.ramp(0.5, 0.78, out))
        q[:, 1] += up * np.maximum(0.62 + 0.25 * q[:, 1] - q[:, 1], 0)
        within = coat * (1 - kit.ramp(0.84, 1.0, q[:, 1]))
        shares.put('body', within * (1 - ringed))
        kit.cloth_shares(shares, rig, q, within * ringed)
        # the shoes and what is over them
        for side, sign in (('L', 1), ('R', -1)):
            mine = leg == sign
            if not mine.any():
                continue
            own = p[mine]
            ankle = np.median(whole.P[(legs == sign) & (whole.P[:, 1] > 0.1) & (whole.P[:, 1] < 0.16)][:, [0, 2]], 0) - [middle, 0]
            up = kit.ramp(0.1, 0.5, own[:, 1])
            thin = 0.95
            q[mine] = np.stack([rig.at['foot' + side][0] + (own[:, 0] - ankle[0]) * thin - up * 0.0,
                                rig.bound['sole'] + own[:, 1],
                                (own[:, 2] - ankle[1]) * thin], 1)
            kit.leg_shares(shares, rig, side, np.where(mine, 1.0, 0.0), np.where(mine, q[:, 1], 1.0))
        # the head, the silk about it, and the hat on a joint of its own
        neck = rig.at['head'][1]
        skull = kit.ramp(neck - 0.045, neck + 0.03, q[:, 1]) * kit.ramp(0.165, 0.12, np.hypot(q[:, 0], q[:, 2] + 0.01)) * coat
        shares.over(skull)
        shares.put('head', skull)
        shares.w[hat] = 0
        shares.put('hat', hat.astype(float))
        # the sleeves
        for side, sign in (('L', 1), ('R', -1)):
            d = (p[:, 0] + middle) * sign
            is_arm = np.maximum(kit.ramp(0.40, 0.44, d) * (y > 1.2), kit.ramp(0.19, 0.3, d) * kit.ramp(1.19, 1.31, y)) * (leg == 0) * ~hat
            r, along = kit.lowered(p + [middle, 0, 0], rig, side, np.ones(n), axis[side], 0.265, 0.755, girth=(0.98, 1.0))
            q += is_arm[:, None] * (r - q)
            kit.arm_shares(shares, rig, side, is_arm, along, bend=0.085, soft=0.05)
        return q, *shares.four()
    return place
