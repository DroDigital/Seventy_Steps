"""Points of a region of a generated body, thick enough to see it close: near.of(folder, inside, many) -> places in metres (2.38 m high), colours."""
import numpy as np, sys
sys.path.insert(0, '/home/user/Seventy_Steps/tools/creatures')
H = 2.38
_KEPT = {}
def body(folder):
    if folder not in _KEPT:
        import tripo
        b = tripo.Body(folder, H)
        _KEPT[folder] = (np.asarray(b.P, np.float32), np.asarray(b.T, int), np.asarray(b.UV, np.float32), b.tex)
    return _KEPT[folder]
def of(folder, inside, many=600000, seed=1):
    P, T, UV, tex = body(folder)
    mid = P[T].mean(1)
    on = np.flatnonzero(inside(mid))
    t = T[on]
    a = np.linalg.norm(np.cross(P[t[:, 1]] - P[t[:, 0]], P[t[:, 2]] - P[t[:, 0]]), axis=1)
    r = np.random.default_rng(seed)
    k = r.choice(len(t), many, p=a / a.sum())
    s, u = np.sqrt(r.random(many)), r.random(many)
    w = np.stack([1 - s, s * (1 - u), s * u], 1)[..., None].astype(np.float32)
    p = (P[t[k]] * w).sum(1)
    uv = (UV[t[k]] * w).sum(1) if len(UV) == len(P) else (UV.reshape(-1, 3, 2)[on][k] * w).sum(1)
    h, wd = tex.shape[:2]
    c = tex[np.clip(((1 - uv[:, 1]) * h).astype(int), 0, h - 1), np.clip((uv[:, 0] * wd).astype(int), 0, wd - 1), :3]
    return p, c
