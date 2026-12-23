"""Rotations over many frames at once, and curves through keys: what take.py and source.py are written with. Matrices are (n, 3, 3), angles degrees, Euler order the game's 'YXZ'."""
import numpy as np
from scipy.interpolate import CubicSpline, PchipInterpolator
from scipy.spatial.transform import Rotation


def rotvec(m):
    return Rotation.from_matrix(m).as_rotvec()


def from_rotvec(v):
    return Rotation.from_rotvec(v).as_matrix()


def quats(m):
    """w, x, y, z."""
    return Rotation.from_matrix(m).as_quat()[..., [3, 0, 1, 2]]


def mats(q):
    q = np.asarray(q, float)
    return Rotation.from_quat(q[..., [1, 2, 3, 0]]).as_matrix()


def T(m):
    return np.swapaxes(m, -1, -2)


def between(a, b, w):
    """`a` turned the share `w` (a number or one a frame) of the way to `b`, the short way."""
    w = np.broadcast_to(np.asarray(w, float), (len(a),))
    return a @ from_rotvec(rotvec(T(a) @ b) * w[:, None])


def euler(v):
    """(n, 3) degrees x, y, z -> Ry . Rx . Rz."""
    v = np.atleast_2d(np.asarray(v, float))
    return Rotation.from_euler('YXZ', v[:, [1, 0, 2]], degrees=True).as_matrix()


def euler_of(m):
    e = Rotation.from_matrix(m).as_euler('YXZ', degrees=True)
    return e[..., [1, 0, 2]]


def unit(v):
    v = np.asarray(v, float)
    return v / np.maximum(np.linalg.norm(v, axis=-1, keepdims=True), 1e-9)


def look(down, ahead):
    """The frames whose -y is `down` and whose +z leans toward `ahead`."""
    by = -unit(down)
    bz = ahead - by * (ahead * by).sum(-1, keepdims=True)
    bz = unit(bz)
    return np.stack([np.cross(by, bz), by, bz], axis=-1)


def aligned(a, b):
    """The shortest turns taking the unit vectors `a` to `b`."""
    a, b = unit(a), unit(b)
    v = np.cross(a, b)
    s, c = np.linalg.norm(v, axis=-1), (a * b).sum(-1)
    return from_rotvec(unit(v) * np.arctan2(s, c)[..., None])


def along(first, d, last=None):
    """(n, 3, 3) the frames whose -y is each of `d` (n, 3): the first as near `first` (3, 3) as that allows, and each after it carried on from the one before without a turn about its own line;
    or, to end as `last` is turned, with the turn that takes shared out evenly over the way."""
    d = unit(d)
    out = [np.asarray(first, float)]
    for v in d:
        out.append(aligned(-out[-1][None, :, 1], v[None])[0] @ out[-1])
    out = np.array(out[1:])
    if last is not None:
        back = out[-1].T @ last
        out = out @ euler(np.outer(np.linspace(0, 1, len(out)), [0, np.degrees(np.arctan2(back[0, 2], back[0, 0])), 0]))
    return out


def smooth(u):
    u = np.clip(u, 0.0, 1.0)
    return u * u * (3 - 2 * u)


def ramp(t, a, b):
    """0 up to frame `a`, 1 from frame `b`, eased between (the other way about if b < a)."""
    t = np.asarray(t, float)
    return smooth((t - a) / (b - a)) if b != a else (t >= a).astype(float)


def bump(t, a, b, c, d):
    """Up from `a` to `b`, held to `c`, down by `d`."""
    return ramp(t, a, b) * (1 - ramp(t, c, d))


def curve(keys, t, loop=None, kind='pchip'):
    """Values at the frames `t` through `keys` [(frame, value), ...]: 'pchip' never overshoots a key, 'cubic' carries speed through them. Held flat beyond the ends; a cycle of `loop` frames
    runs on from its end into its start."""
    ks = sorted(((float(f), np.atleast_1d(np.asarray(v, float))) for f, v in keys), key=lambda k: k[0])
    x, y = np.array([k[0] for k in ks]), np.array([k[1] for k in ks])
    t = np.asarray(t, float)
    if len(x) == 1:
        return np.repeat(y, len(t), 0)
    if loop:
        x = np.concatenate([x - 2 * loop, x - loop, x, x + loop, x + 2 * loop])
        y = np.concatenate([y] * 5)
        t = t % loop
    else:
        t = np.clip(t, x[0], x[-1])
        if kind == 'cubic' and len(x) > 2:
            return CubicSpline(x, y, axis=0, bc_type='clamped')(t)
    return (CubicSpline if kind == 'cubic' else PchipInterpolator)(x, y, axis=0)(t)
