"""python3 -I wear_quick.py <wear.py's own arguments>: tools/creatures/wear.py with the painters' two noises compiled (numba), to the last bit what paint.py
computes, only quicker. `--prove` instead: shows on random places that they are the same."""
import os, sys
os.environ.setdefault('NUMBA_CACHE_DIR', '/tmp/claude-0/s/094454384426/scratchpad/work/numba')
TOOLS = os.environ.get('WEAR_TOOLS', '/home/user/Seventy_Steps/tools/creatures')  # (another copy of them, to try a change)
sys.path[:0] = [TOOLS, TOOLS + '/creatures']
import numpy as np
from numba import njit
import paint

@njit(cache=True)
def _h(a, b, c, seed):
    n = (a * 73856093) ^ (b * 19349663) ^ (c * 83492791) ^ (seed * 2654435761)
    n = (n ^ (n >> 13)) * 1274126177
    return ((n ^ (n >> 16)) & 0xFFFFFF) / 16777215.0

@njit(cache=True)
def _noise(p, seed, out):
    for k in range(len(p)):
        i0, i1, i2 = np.int64(np.floor(p[k, 0])), np.int64(np.floor(p[k, 1])), np.int64(np.floor(p[k, 2]))
        f0, f1, f2 = p[k, 0] - i0, p[k, 1] - i1, p[k, 2] - i2
        f0, f1, f2 = f0 * f0 * (3 - 2 * f0), f1 * f1 * (3 - 2 * f1), f2 * f2 * (3 - 2 * f2)
        s = 0.0
        for dx in range(2):
            a = f0 if dx else 1 - f0
            for dy in range(2):
                ab = a * (f1 if dy else 1 - f1)
                for dz in range(2):
                    s = s + ab * (f2 if dz else 1 - f2) * _h(i0 + dx, i1 + dy, i2 + dz, seed)
        out[k] = s

@njit(cache=True)
def _cells(p, seed, best, ident):
    for k in range(len(p)):
        b0, b1, b2 = np.int64(np.floor(p[k, 0])), np.int64(np.floor(p[k, 1])), np.int64(np.floor(p[k, 2]))
        near, who = 9.0, 0.0
        for dx in range(-1, 2):
            for dy in range(-1, 2):
                for dz in range(-1, 2):
                    a, b, c = b0 + dx, b1 + dy, b2 + dz
                    x, y, z = p[k, 0] - (a + _h(a, b, c, seed)), p[k, 1] - (b + _h(a, b, c, seed + 1)), p[k, 2] - (c + _h(a, b, c, seed + 2))
                    d = np.sqrt(x * x + y * y + z * z)
                    if d < near:
                        near, who = d, _h(a, b, c, seed + 3)
        best[k], ident[k] = near, who

was_noise, was_cells = paint._value_noise, paint.Kit.cells
def value_noise(p, seed):
    p = np.asarray(p)
    if p.dtype != np.float64 or not isinstance(seed, (int, np.integer)) or abs(int(seed)) > 2 ** 30:
        return was_noise(p, seed)
    flat = np.ascontiguousarray(p.reshape(-1, 3)); out = np.empty(len(flat)); _noise(flat, int(seed), out)
    return out.reshape(p.shape[:-1])
def cells(self, per_metre, seed=0):
    p = np.asarray(self.surf.pos * per_metre)
    if p.dtype != np.float64 or not isinstance(seed, (int, np.integer)) or abs(int(seed)) > 2 ** 30:
        return was_cells(self, per_metre, seed)
    flat = np.ascontiguousarray(p.reshape(-1, 3)); best, ident = np.empty(len(flat)), np.empty(len(flat)); _cells(flat, int(seed), best, ident)
    return best.reshape(p.shape[:-1]), ident.reshape(p.shape[:-1])

if '--prove' in sys.argv:
    import time, types
    rng = np.random.default_rng(3); worst = True
    for scale in (0.7, 6.0, 90.0):
        p = rng.normal(0, 2, (300, 500, 3)) * scale
        for seed in (0, 5, 91, 1234):
            a, b = was_noise(p, seed), value_noise(p, seed); worst &= bool(np.array_equal(a, b))
            s = types.SimpleNamespace(surf=types.SimpleNamespace(pos=p)); c, d = was_cells(s, 1.0, seed), cells(s, 1.0, seed); worst &= bool(np.array_equal(c[0], d[0]) and np.array_equal(c[1], d[1]))
            if not worst: print('differs', scale, seed, np.abs(a - b).max(), np.abs(c[0] - d[0]).max(), np.abs(c[1] - d[1]).max()); sys.exit(1)
    t = time.time(); was_noise(p, 1); t1 = time.time(); value_noise(p, 1); t2 = time.time(); was_cells(s, 1.0, 1); t3 = time.time(); cells(s, 1.0, 1); t4 = time.time()
    print(f'the same to the last bit; noise {t1-t:.3f} -> {t2-t1:.3f} s, cells {t3-t2:.3f} -> {t4-t3:.3f} s'); sys.exit(0)
paint._value_noise, paint.Kit.cells = value_noise, cells
import wear_ease  # (and the self-hit gate's loop compiled; NOEASE=1: a trial of the pictures alone)
sys.path.insert(0, '/tmp/claude-0/s/094454384426/scratchpad/work/fast'); os.environ.setdefault('SELFHIT_JOBS', '1'); import fasthit
if os.environ.get('NOEASE'): wear_ease.ease = lambda name, raw, again=False: (raw, 'not eased')
# (RELAY=<dir>: where each texel of the laid picture finds its colour is kept, so that relay.py can lay it again from a picture mended otherwise)
if os.environ.get('RELAY'):
    import wear_anew
    _was = wear_anew.Anew._drawn
    def _drawn(self, laid, worn, some):
        kept, look = [], laid.look
        def keep(q, n, of=None):
            r = look(q, n, of); kept.append((len(q), r.source.copy(), r.uv.astype(np.float32), np.asarray(r.per, np.float32))); return r
        laid.look = keep
        try: _was(self, laid, worn, some)
        finally: del laid.look
        import pickle
        pickle.dump(dict(kept=kept, pieces=[s.sheet for s in laid.sources], per=self.per, size=self.size, places=self.places, texture=self.texture), open(f"{os.environ['RELAY']}/{self.texture}.pkl", 'wb'))
    wear_anew.Anew._drawn = _drawn
import wear
wear.main()
