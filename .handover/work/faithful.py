"""python3 -I faithful.py [--say N] [--pic out.png] [--from <dir>] <asset> ...: is what a dressed body shows what its originals show at the same place? Both are looked at from 26 sides, the
originals where they are laid on it (wear_bodies.of), and a dot whose colour the original has nowhere within two dots of it is a wrong one: a triangle that took the skin under a robe, a stray
island, a torn seam. Dots of the game with the body at two metres (or as far as a large one is seen whole). Patches (what code painted) are left out. Per creature: how many wrong dots of how many
seen, and the N worst places: where (shares of its height), how large (dots across), its colour and what the original has there, and from which side."""
import sys, os, importlib, importlib.util, time
S = '/tmp/claude-0/s/094454384426/scratchpad'; R = '/home/user/Seventy_Steps/tools/creatures'
os.environ.setdefault('NUMBA_CACHE_DIR', S + '/work/numba')
sys.path[:0] = [S + '/work', R, R + '/creatures']
import numpy as np
from numba import njit
from scipy.ndimage import label, find_objects
import bpy  # noqa: F401  (mathutils)
import wear_source
wear_source.MOST = 10 ** 9  # (the whole of the original: with a part of its triangles the far side shows through)
OFF, WIDE, LEAST = 0.13, 2, 5


@njit(cache=True)
def draw(sx, sy, z, uv, img, col, zb, who, add, tw, th):
    h, w = zb.shape
    H, W = img.shape[0], img.shape[1]
    for t in range(sx.shape[0]):
        ar = (sx[t, 1] - sx[t, 0]) * (sy[t, 2] - sy[t, 0]) - (sx[t, 2] - sx[t, 0]) * (sy[t, 1] - sy[t, 0])
        if abs(ar) < 1e-9:
            continue
        x0, x1 = max(int(sx[t].min()), 0), min(int(sx[t].max()) + 1, w - 1)
        y0, y1 = max(int(sy[t].min()), 0), min(int(sy[t].max()) + 1, h - 1)
        for y in range(y0, y1 + 1):
            for x in range(x0, x1 + 1):
                px, py = x + .5, y + .5
                p = ((sx[t, 1] - px) * (sy[t, 2] - py) - (sx[t, 2] - px) * (sy[t, 1] - py)) / ar
                q = ((sx[t, 2] - px) * (sy[t, 0] - py) - (sx[t, 0] - px) * (sy[t, 2] - py)) / ar
                r = 1 - p - q
                if p < 0 or q < 0 or r < 0:
                    continue
                k = p * z[t, 0] + q * z[t, 1] + r * z[t, 2]
                if k <= zb[y, x]:
                    continue
                u = p * uv[t, 0, 0] + q * uv[t, 1, 0] + r * uv[t, 2, 0]
                v = p * uv[t, 0, 1] + q * uv[t, 1, 1] + r * uv[t, 2, 1]
                i, j = min(max(int((1 - v) * H), 0), H - 1), min(max(int(u * W), 0), W - 1)
                for c in range(3):
                    col[y, x, c] = img[i, j, c]
                zb[y, x], who[y, x] = k, add + t


@njit(cache=True)
def least(a, b, za, zb, wide, deep):
    """How far each dot's colour is from the nearest within `wide` dots in the other picture; -1 where the other shows nothing at about its depth."""
    h, w = za.shape
    out = np.full((h, w), -1.0, np.float32)
    for y in range(h):
        for x in range(w):
            if za[y, x] < -1e8 or abs(zb[y, x] - za[y, x]) > deep:
                continue
            best = 9.0
            for j in range(max(y - wide, 0), min(y + wide, h - 1) + 1):
                for i in range(max(x - wide, 0), min(x + wide, w - 1) + 1):
                    if zb[j, i] < -1e8:
                        continue
                    d = (abs(a[y, x, 0] - b[j, i, 0]) + abs(a[y, x, 1] - b[j, i, 1]) + abs(a[y, x, 2] - b[j, i, 2])) / 765.0
                    if d < best:
                        best = d
            out[y, x] = best
    return out


def halved(img, by):
    if by <= 1:
        return img.astype(np.float32)
    H, W = img.shape[0] // by * by, img.shape[1] // by * by
    return img[:H, :W].reshape(H // by, by, W // by, by, 3).astype(np.float32).mean((1, 3))


def grain(P3, uv, shape):
    a = np.linalg.norm(np.cross(P3[:, 1] - P3[:, 0], P3[:, 2] - P3[:, 0]), axis=1).sum()
    e, f = uv[:, 1] - uv[:, 0], uv[:, 2] - uv[:, 0]
    return float(np.sqrt(np.abs(e[:, 0] * f[:, 1] - e[:, 1] * f[:, 0]).sum() * shape[0] * shape[1] / max(a, 1e-9)))


def drawn(s, side):
    """An original as triangles to draw: (corners, corners' uv, texels to the metre at its full size). One that is carried (wear_source.Carried: bent, drawn out or cut from
    its body) is known by its points alone: each a small sheet facing its way, in the colour it has where it came from."""
    if hasattr(s, 'M') and hasattr(s, 'at') and not hasattr(s, 'tri') and hasattr(s, 'source'):  # (wear_set.Set: laid whole)
        t, u, fine = drawn(s.source, side)
        return t @ s.M.T + s.at, u, fine and fine / s.grown
    if hasattr(s, 'tri'):
        t, u = s.tri.astype(float), s.UV.astype(float)
        return t, u, None
    uv = s.source.asked(s.R, s.RW)[2]
    up = np.where(np.abs(s.W[:, 1:2]) > 0.9, [[1.0, 0.0, 0.0]], [[0.0, 1.0, 0.0]])
    a = np.cross(s.W, up)
    a /= np.maximum(np.linalg.norm(a, axis=1, keepdims=True), 1e-9)
    b = np.cross(s.W, a)
    r = 2.6 * s.apart
    turn = [(np.cos(k), np.sin(k)) for k in (0.0, 2 * np.pi / 3, 4 * np.pi / 3)]
    return np.stack([s.L + r * (c * a + d * b) for c, d in turn], 1), np.repeat(uv[:, None], 3, 1), s.per * side


VIEWS = [(yaw, 0) for yaw in range(0, 360, 45)] + [(yaw, up) for up in (45, -40) for yaw in range(0, 360, 45)] + [(0, 89), (0, -89)]


def compared(name, source=None, keep=False):
    import wear_bodies
    import wear_sheet
    from see import thing
    from view import model
    path = f'{source or S + "/worn"}/{name}.s7m'
    meta = model(path, 0)[0]
    skins = list(meta.get('skins') or ['base']) + ([meta['pages'][meta['turn']['page']]['name']] if isinstance(meta.get('turn'), dict) else [])
    turned = {k for p in meta['sheet']['pieces'] for k in p.get('skins', [])}
    skin = next((k for k in skins if k not in turned), skins[0])  # (the one that wears the picture as it came: an idol's stone is turned from its god's hide)
    P, T, UV, img, marks, height = thing(f'{path}:{skin}')
    says = importlib.import_module(f'{name}_wear') if importlib.util.find_spec(f'{name}_wear') else None
    if getattr(says, 'KEPT', False):
        import s7m
        from wear_kept import Kept
        mod, sk = Kept(name, *s7m.unpack(open(f'{S}/bare/{name}.s7m', 'rb').read())), None
    else:
        mod = importlib.import_module(name)
        sk = mod.skeleton()
    P = P - np.asarray(getattr(mod, 'SHIFT', (0.0, 0.0, 0.0)), float)
    body = wear_bodies.of(name, mod, sk)
    H, W = img.shape[:2]
    mid = UV.mean(1) * [W, H]
    mid[:, 1] = H - mid[:, 1]
    mine = np.zeros(len(T), bool)
    for p in meta['sheet']['pieces']:
        if 'skins' not in p:
            mine |= (mid[:, 0] >= p['at'][0]) & (mid[:, 0] < p['at'][0] + p['size'][0]) & (mid[:, 1] >= p['at'][1]) & (mid[:, 1] < p['at'][1] + p['size'][1])
    for p in meta['sheet']['patches']:  # (a patch may lie in a picture's empty room)
        mine &= ~((mid[:, 0] >= p['at'][0]) & (mid[:, 0] < p['at'][0] + p['size'][0]) & (mid[:, 1] >= p['at'][1]) & (mid[:, 1] < p['at'][1] + p['size'][1]))
    tri = P[T]
    span = max(np.ptp(P, axis=0).max(), 0.3)
    dot = max(0.0036, span / 620)
    deep = 0.03 * span
    pics = [img[..., :3]] + [wear_sheet.original(s.sheet)[..., :3] for s in body.laid.sources]
    own = [drawn(s, p.shape[0]) for s, p in zip(body.laid.sources, pics[1:])]
    tris, uvs = [tri] + [o[0] for o in own], [UV] + [o[1] for o in own]
    fine = [grain(tri, UV, pics[0].shape)] + [o[2] or grain(o[0], o[1], p.shape) for o, p in zip(own, pics[1:])]
    small = [halved(p, max(1, int(round(f * dot)))) for p, f in zip(pics, fine)]
    low, high = P.min(0), P.max(0)
    c = (low + high) / 2
    size = int(np.ceil(np.linalg.norm(high - low) / dot)) + 8
    bad = np.zeros(len(T))
    seen = np.zeros(len(T))
    blobs, shots = [], []
    for yaw, up in VIEWS:
        a, b = np.radians(yaw), np.radians(up)
        right = np.array([np.cos(a), 0.0, -np.sin(a)])
        ahead = np.array([np.sin(a) * np.cos(b), np.sin(b), np.cos(a) * np.cos(b)])
        top = np.cross(ahead, right)
        put = lambda t: (((t - c) @ right) / dot + size / 2, size / 2 - ((t - c) @ top) / dot, (t - c) @ ahead)  # noqa: E731
        got = []
        for group in ((0,), range(1, len(tris))):
            col, zb, who = np.zeros((size, size, 3), np.float32), np.full((size, size), -1e9), np.full((size, size), -1, np.int64)
            for g in group:
                draw(*put(tris[g]), uvs[g], small[g], col, zb, who, 0 if g == 0 else g * 10_000_000, 0, 0)
            got.append((col, zb, who))
        (ca, za, wa), (cb, zb, wb) = got
        off = least(ca, cb, za, zb, WIDE, deep)
        on = (wa >= 0) & (off >= 0)
        on[on] = mine[wa[on]]
        np.add.at(seen, wa[on], 1)
        wrong = on & (off > OFF)
        what, n = label(wrong)
        for k, at in enumerate(find_objects(what), 1):
            here = what[at] == k
            much = int(here.sum())
            if much < LEAST:
                continue
            who = wa[at][here]
            np.add.at(bad, who, 1)
            worst = np.bincount(who).argmax()
            blobs.append((much, worst, (yaw, up), ca[at][here].mean(0), cb[at][here].mean(0), off[at][here].mean()))
        if keep:
            shots.append((ca, cb, wrong, zb, za))
    return dict(name=name, height=height, dot=dot, tri=tri, seen=seen.sum(), bad=bad, blobs=blobs, shots=shots, mine=mine)


def told(r, say):
    blobs, tri, h = sorted(r['blobs'], key=lambda b: -b[0]), r['tri'], r['height']
    out, had = [], []
    for much, t, view, own, there, off in blobs:
        at = tri[t].mean(0)
        if any(np.linalg.norm(at - o) < 0.02 * h for o in had):
            continue
        had.append(at)
        out.append((much, t, at / h, view, own, there, off))
    line = f'{r["name"]}: {int(sum(b[0] for b in blobs))} wrong of {int(r["seen"])} dots ({100 * sum(b[0] for b in blobs) / max(r["seen"], 1):.2f}%), {len(out)} places'
    lines = [f'    {much} dots, triangle {t} at {np.round(at, 3).tolist()} from {view}: {own.astype(int).tolist()} where the original has {there.astype(int).tolist()}' for much, t, at, view, own, there, off in out[:say]]
    return '\n'.join([line] + lines)


if __name__ == '__main__':
    a, say, pic, source = sys.argv[1:], 5, None, None
    for flag in ('--say', '--pic', '--from'):
        if flag in a:
            k = a.index(flag)
            v = a[k + 1]
            del a[k:k + 2]
            if flag == '--say':
                say = int(v)
            elif flag == '--pic':
                pic = v
            else:
                source = v
    for name in a:
        t0 = time.time()
        try:
            r = compared(name, source, bool(pic))
        except Exception as x:
            print(f'{name}: {type(x).__name__}: {x}', flush=True)
            continue
        print(told(r, say), f'({time.time() - t0:.0f} s)', flush=True)
        if pic:
            from PIL import Image
            rows = []
            for k in (0, 1, 2, 3, 4, 5, 6, 7):
                ca, cb, wrong, zb, za = r['shots'][k]
                m = ca * 0.35 + 30
                m[wrong] = [255, 0, 255]
                rows.append(np.concatenate([ca, cb, m], 0))
            Image.fromarray(np.clip(np.concatenate(rows, 1), 0, 255).astype(np.uint8)).save(pic)
