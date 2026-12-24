"""The investigator's body cut into what it is made of: his head, the coat to the waist, its skirt (skirt.py), his legs and boots, his gloves (gloves.py).
The Studio's figure is one closed lump; here each part ends in an edge of its own that goes in under its neighbour, so a stride opens the coat on a leg that is
there and a turned head is not dragged by the collar. Every piece is a mesh in the bind (bindpose.py), wound outward."""
import numpy as np

import bindpose as R
import gloves as G
import shapes as K
from bindpose import ramp
from studio import skin

CUFF = 0.532  # metres down the arm: the sleeve is the source's to here, then a cuff of our own
SLEEVE = 0.574  # its lip


def _centre(P, loop):
    q = P[loop]
    e = np.linalg.norm(np.roll(q, -1, 0) - q, axis=1) + np.linalg.norm(q - np.roll(q, 1, 0), axis=1)
    return (q * e[:, None]).sum(0) / e.sum()


def _main(P, T, near, reach=0.4):
    """The mesh's longest open loop about a place."""
    for l in K.loops(T):
        if len(l) > 24 and np.linalg.norm(P[l].mean(0) - near) < reach:
            return l
    raise ValueError(f'no loop near {near}')


def only(P, T, n, least=60):
    """Without the crumbs a cut leaves: every connected piece of fewer than `least` triangles taken out."""
    from studio import pieces_of
    lab = pieces_of(T, len(P))
    _, inv, count = np.unique(lab, return_inverse=True, return_counts=True)
    return K.compact(P, T[count[inv] >= least])


def head(s):
    keep = s.T[s.head]
    P, T = K.compact(s.B, keep)
    loop = _main(P, T, np.array([0, 1.62, 0.0]))
    c, at = _centre(P, loop), P[loop]
    out = at - c
    a = np.arctan2(out[:, 0], out[:, 2])
    ring = lambda r, y, z, f: at * (1 - f) + np.stack([np.sin(a) * r, np.full(len(a), y), np.cos(a) * r * 1.05 + z], 1) * f
    P, T = K.drawn(P, T, loop, [ring(0.049, 1.605, 0.006, 0.30), ring(0.050, 1.590, 0.006, 0.70), ring(0.050, 1.56, 0.006, 1.0), ring(0.050, 1.49, 0.006, 1.0)], close=True)
    return P, T


def upper(s):
    """The coat above the belt's lower edge, with its sleeves to the cuffs: clipped in the T pose, where the arms stand clear."""
    keep = s.T[s.coat]
    own = np.unique(keep)
    row = np.full(len(s.B), -1)
    row[own] = np.arange(len(own))
    P, D, T = s.B[own], s.drawn[own], row[keep]
    f = D[:, 1] - 1.1492
    for side, sign in R.SIDES:
        q = R.unplace(R.bind()['arm' + side], P)
        on = np.sign(P[:, 0]) == sign
        f = np.where(on & (sign * D[:, 0] > 0.3), CUFF + q[:, 1], f)
    # clip carries the points; the drawn pose goes with them
    both, T, _ = K.clip(np.concatenate([P, D], 1), T, f)
    P, D = both[:, :3], both[:, 3:]
    P, T = only(P, T, len(P))
    for side, sign in R.SIDES:
        m = R.bind()['arm' + side]
        q = R.unplace(m, P)
        end = R.place(m, np.array([[0, -CUFF, 0]]))[0]
        loop = _main(P, T, end, 0.12)
        c, at = _centre(q, loop), q[loop]
        out = (at - c) * [1, 0, 1]
        r = np.linalg.norm(out, axis=1, keepdims=True)
        out = out / r
        even = 0.055 + 0.35 * (r - 0.055)  # the lip rounds out what the source's cuff was dented to
        def ring(d, share, inset, c=c, out=out, r=r, even=even):
            rad = r * (1 - share) + even * share - inset
            p = c * [1, 0, 1] + out * rad
            p[:, 1] = -d
            return R.place(m, p)
        P, T = K.drawn(P, T, loop, [ring(0.546, 0.3, 0), ring(0.562, 0.7, -0.0005), ring(SLEEVE - 0.002, 0.9, -0.0008), ring(SLEEVE, 1, 0.0008), ring(SLEEVE - 0.001, 1, 0.0045),
                                    ring(SLEEVE - 0.012, 1, 0.0075), ring(0.525, 1, 0.012), ring(0.490, 1, 0.020)], close=True)
    # the neck: down inside the collar, and shut
    loop = _main(P, T, np.array([0, 1.62, 0.0]), 0.2)
    c, at = _centre(P, loop), P[loop]
    ring = lambda k, dy: c + (at - c) * [k, 1, k] + [0, dy, 0]
    P, T = K.drawn(P, T, loop, [ring(0.92, -0.004), ring(0.80, -0.014), ring(0.62, -0.035)], close=True)
    # the waist: in behind the skirt's upper edge
    loop = _main(P, T, np.array([0, 1.15, 0.02]), 0.2)
    c, at = _centre(P, loop), P[loop]
    out = (at - c) * [1, 0, 1]
    out /= np.linalg.norm(out, axis=1, keepdims=True)
    ring = lambda inset, y: at * [1, 0, 1] - out * inset + [0, y, 0]
    P, T = K.drawn(P, T, loop, [ring(0.003, 1.1485), ring(0.020, 1.1500), ring(0.045, 1.175)], close=True)
    return P, T


THIGH = ((0.66, 0.5, 0.074, 0.080, 0.108, 0.014), (0.73, 0.9, 0.073, 0.079, 0.105, 0.012), (0.81, 1.0, 0.073, 0.079, 0.101, 0.010), (0.88, 1.0, 0.071, 0.077, 0.096, 0.008), (0.935, 1.0, 0.060, 0.066, 0.090, 0.008))  # (slighter than a thigh is, for the cloth to lie clear of)


def leg(s, side):
    """A boot and its trouser leg from the source, and the thigh above it that the source never had."""
    sign = -1 if side == 'R' else 1
    P, T = K.compact(s.B, s.T[s.legR if side == 'R' else s.legL])
    P, T, _ = K.clip(P, T, 0.605 - P[:, 1])
    P, T = only(P, T, len(P))
    loop = _main(P, T, np.array([sign * 0.11, 0.605, 0.02]), 0.2)
    c, at = _centre(P, loop), P[loop]
    a = np.arctan2(at[:, 0] - c[0], at[:, 2] - c[2])
    rings = []
    for y, f, rx, rz, x, z in THIGH:
        to = np.stack([sign * x + np.sin(a) * rx, np.full(len(a), y), z + np.cos(a) * rz], 1)
        go = at * [1, 0, 1] + [0, y, 0]
        rings.append(go * (1 - f) + to * f)
    return K.drawn(P, T, loop, rings, close=True)


def seat(n=20, m=9):
    """The trousers' seat, seen only by whoever looks up the coat in a tumble."""
    th = np.linspace(0, 2 * np.pi, n, endpoint=False)
    rows = []
    for v in np.linspace(0.08, 0.98, m):
        p = np.pi * v
        rows.append(np.stack([np.sin(th) * np.sin(p) ** 0.8 * 0.130, np.full(n, 0.965 + 0.125 * np.cos(p)), np.cos(th) * np.sin(p) ** 0.8 * 0.070 + 0.018], 1))
    P = np.concatenate(rows)
    return P, K.sheet(m, n, wrap=True)


def glove(side, h=0.0022):
    P, T = G.hand(side, h)
    m = R.bind()['hand' + side]
    return R.place(m, P), T


# ---- which bones carry a point -----------------------------------------------------------------------------------------------------------------------

HUNG = ['satchel', 'holster', 'flask']  # what hangs from his shoulder and his belt, each by one bone (gear.py)


def names():
    out = ['body', 'torso', 'chest', 'head', 'clavR', 'armR', 'elbowR', 'handR', 'clavL', 'armL', 'elbowL', 'handL', 'legR', 'kneeR', 'footR', 'toeR', 'legL', 'kneeL', 'footL', 'toeL',
           'shoulderR', 'upperR', 'forearmR', 'shoulderL', 'upperL', 'forearmL', 'hat', 'scarf0', 'scarf1']
    for side in 'RL':
        out += [j[0] for j in G.joints(side)]
    for side in 'RL':
        out += [f'coat{side}{c}{k}' for c in range(7) for k in range(4)]
    return out + HUNG


NAMES = names()
COL = {n: i for i, n in enumerate(NAMES)}


class Shares:
    def __init__(self, n):
        self.W = np.zeros((n, len(NAMES)))

    def set(self, name, w):
        self.W[:, COL[name]] += w
        return self


def coat_shares(D):
    """The upper coat's, by where a point lies in the T pose drawn to the frame (studio.py `drawn`)."""
    x, y, z = D.T
    s = Shares(len(D))
    left = np.ones(len(D))
    for side, sign in R.SIDES:
        u = sign * x
        clav = ramp(0.04, 0.17, u) * ramp(1.32, 1.47, y)
        arm = ramp(0.115, 0.285, u) * ramp(1.27, 1.40, y + 0.45 * np.clip(u - 0.18, 0, 1))
        half = 1 - np.abs(2 * arm - 1)
        full = np.clip(2 * arm - 1, 0, 1)
        clav = clav * np.clip(1 - half - full, 0, None)
        roll = ramp(0.26, 0.42, u)
        elbow = ramp(0.435, 0.525, u)
        twist = ramp(0.54, 0.72, u)
        s.set('clav' + side, clav).set('shoulder' + side, half).set('upper' + side, full * (1 - roll)).set('arm' + side, full * roll * (1 - elbow))
        s.set('elbow' + side, full * roll * elbow * (1 - twist)).set('forearm' + side, full * roll * elbow * twist)
        left -= clav + half + full
    chest = ramp(1.17, 1.37, y)
    # the scarf's end, hanging down the front of him
    tail = np.exp(-(((x - 0.018) / 0.040) ** 2) ** 1.5) * ramp(0.085, 0.115, z) * ramp(1.19, 1.22, y) * left
    a, b = tail * ramp(1.46, 1.36, y) * ramp(1.24, 1.32, y), tail * ramp(1.32, 1.24, y)
    s.set('scarf0', a * 0.8).set('scarf1', b * 0.8)
    left = np.clip(left - (a + b) * 0.8, 0, None)
    s.set('torso', left * (1 - chest)).set('chest', left * chest)
    return s.W


def scarfed(ground, q):
    """Which places on the upper coat are the scarf's, by the source's colour there: its end hangs over the strap (gear.py)."""
    at, tri = ground.near(q, 0.03)
    ok = tri >= 0
    _, c = ground.look(np.where(ok[:, None], at, 0), tri)
    D = np.zeros((len(q), 3))
    D[ok] = (ground.s.drawn[ground.s.T[tri[ok]]] * ground.shares(at[ok], tri[ok])[:, :, None]).sum(1)
    return (c[:, 0] > 1.42 * c[:, 1]) & (c[:, 0] > 0.05) & (D[:, 1] > 1.205) & (np.abs(D[:, 0]) < 0.12)


def head_shares(P):
    y = P[:, 1]
    s = Shares(len(P))
    hat = ramp(1.752, 1.772, y + 0.10 * np.abs(P[:, 2] + 0.012) * 0)
    neck = ramp(1.50, 1.60, y)
    return s.set('hat', hat).set('head', (1 - hat) * neck).set('chest', (1 - hat) * (1 - neck)).W


def leg_shares(P, side):
    x, y, z = P.T
    s = Shares(len(P))
    hip = ramp(0.99, 0.84, y)
    knee = ramp(0.565, 0.435, y + 0.05 * np.clip(z, -0.1, 0.1) / 0.1 * 0)
    ankle = ramp(0.175, 0.075, y)
    toe = ramp(0.098, 0.168, z) * ramp(0.13, 0.09, y)
    s.set('body', 1 - hip).set('leg' + side, hip * (1 - knee)).set('knee' + side, hip * knee * (1 - ankle))
    s.set('foot' + side, hip * knee * ankle * (1 - toe)).set('toe' + side, hip * knee * ankle * toe)
    return s.W


def glove_shares(P, side):
    q = R.unplace(R.bind()['hand' + side], P)
    W = G.weights(q, side)
    s = Shares(len(P))
    into = ramp(-0.006, 0.030, q[:, 1])  # the glove's cuff goes with the forearm's twist
    for i, (n, _, _) in enumerate(G.joints(side)):
        s.set(n, W[:, i] * (1 - into))
    return s.set('forearm' + side, into).W


def skirt_shares(side, at):
    import skirt
    W = skirt.shares(side, at[:, 0], at[:, 1])
    s = Shares(len(at))
    for c in range(7):
        for k in range(4):
            s.set(f'coat{side}{c}{k}', W[:, c, k])
    return s.W
