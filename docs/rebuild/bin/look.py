"""store_look.py <out.png> [--parts] <label=plain.glb> ...: each model drawn flat-on three-quarter, from its front (Tripo's +x), its left (+z), its back and from above,
by splatting points of its triangles with their texture's colour (or a colour for each part). To judge turn, backs, proportions. Run with python -I."""
import io, json, struct, sys
import numpy as np
from PIL import Image, ImageDraw

CT = {5120: np.int8, 5121: np.uint8, 5122: np.int16, 5123: np.uint16, 5125: np.uint32, 5126: np.float32}
NC = {'SCALAR': 1, 'VEC2': 2, 'VEC3': 3, 'VEC4': 4, 'MAT4': 16}


def read(path):
    b = open(path, 'rb').read()
    n = struct.unpack_from('<I', b, 12)[0]
    j = json.loads(b[20:20 + n])
    at = 20 + n
    m = struct.unpack_from('<I', b, at)[0]
    return j, b[at + 8:at + 8 + m]


def acc(j, buf, i):
    a = j['accessors'][i]
    v = j['bufferViews'][a['bufferView']]
    t = CT[a['componentType']]
    c = NC[a['type']]
    off = v.get('byteOffset', 0) + a.get('byteOffset', 0)
    size = np.dtype(t).itemsize * c
    stride = v.get('byteStride') or size
    if stride == size:
        x = np.frombuffer(buf, t, a['count'] * c, off).reshape(-1, c)
    else:
        raw = np.frombuffer(buf, np.uint8, stride * (a['count'] - 1) + size, off)
        idx = np.arange(a['count'])[:, None] * stride + np.arange(size)
        x = raw[idx].copy().view(t).reshape(-1, c)
    x = x.astype(np.float64) if a['componentType'] != 5125 else x
    if a.get('normalized'):
        x = x / {5120: 127, 5121: 255, 5122: 32767, 5123: 65535}[a['componentType']]
        if a['componentType'] in (5120, 5122):
            x = np.maximum(x, -1)
    return x


def mat(n):
    if 'matrix' in n:
        return np.array(n['matrix']).reshape(4, 4).T
    M = np.eye(4)
    x, y, z, w = n.get('rotation', [0, 0, 0, 1])
    R = np.array([[1 - 2 * (y * y + z * z), 2 * (x * y - z * w), 2 * (x * z + y * w)], [2 * (x * y + z * w), 1 - 2 * (x * x + z * z), 2 * (y * z - x * w)], [2 * (x * z - y * w), 2 * (y * z + x * w), 1 - 2 * (x * x + y * y)]])
    M[:3, :3] = R * np.array(n.get('scale', [1, 1, 1]))
    M[:3, 3] = n.get('translation', [0, 0, 0])
    return M


def load(path):
    j, buf = read(path)
    pics = {}
    out = []

    def pic(k):
        if k not in pics:
            im = j['images'][k]
            v = j['bufferViews'][im['bufferView']]
            o = v.get('byteOffset', 0)
            pics[k] = np.asarray(Image.open(io.BytesIO(buf[o:o + v['byteLength']])).convert('RGB'))
        return pics[k]

    def walk(i, M):
        n = j['nodes'][i]
        M = M @ mat(n)
        if 'mesh' in n:
            for p in j['meshes'][n['mesh']]['primitives']:
                P = acc(j, buf, p['attributes']['POSITION']) @ M[:3, :3].T + M[:3, 3]
                I = acc(j, buf, p['indices']).reshape(-1, 3).astype(np.int64)
                uv = acc(j, buf, p['attributes']['TEXCOORD_0']) if 'TEXCOORD_0' in p['attributes'] else None
                tex = None
                if uv is not None and 'material' in p:
                    b = j['materials'][p['material']].get('pbrMetallicRoughness', {}).get('baseColorTexture')
                    if b:
                        t = j['textures'][b['index']]
                        s = t.get('source')
                        if s is None:
                            s = next(iter(t['extensions'].values()))['source']
                        tex = pic(s)
                out.append((n.get('name') or str(i), P, I, uv, tex))
        for c in n.get('children', []):
            walk(c, M)

    for r in j['scenes'][j.get('scene', 0)]['nodes']:
        walk(r, np.eye(4))
    return out


def points(prims, byPart, rng, count=2600000):
    A, C, N = [], [], []
    areas = []
    for name, P, I, uv, tex in prims:
        t = P[I]
        areas.append(np.linalg.norm(np.cross(t[:, 1] - t[:, 0], t[:, 2] - t[:, 0]), axis=1))
    total = sum(a.sum() for a in areas)
    for k, (name, P, I, uv, tex) in enumerate(prims):
        a = areas[k]
        if a.sum() <= 0:
            continue
        n = max(200, int(count * a.sum() / total))
        f = rng.choice(len(a), n, p=a / a.sum())
        u = rng.random((n, 2))
        w = u.sum(1) > 1
        u[w] = 1 - u[w]
        w = np.column_stack([1 - u.sum(1), u])
        t = P[I[f]]
        A.append((t * w[:, :, None]).sum(1))
        nn = np.cross(t[:, 1] - t[:, 0], t[:, 2] - t[:, 0])
        N.append(nn / np.maximum(np.linalg.norm(nn, axis=1), 1e-12)[:, None])
        if byPart:
            c = np.array([(k * 67 + 40) % 200 + 55, (k * 131 + 90) % 200 + 55, (k * 191 + 10) % 200 + 55])
            C.append(np.tile(c, (n, 1)))
        elif tex is not None:
            q = (uv[I[f]] * w[:, :, None]).sum(1) % 1.0
            C.append(tex[np.minimum((q[:, 1] * tex.shape[0]).astype(int), tex.shape[0] - 1), np.minimum((q[:, 0] * tex.shape[1]).astype(int), tex.shape[1] - 1)])
        else:
            C.append(np.full((n, 3), 160))
    return np.concatenate(A), np.concatenate(C).astype(np.float64), np.concatenate(N)


def draw(P, C, N, right, up, toward, size):
    x, y, z = P @ right, P @ up, P @ toward
    s = (size - 8) / max(np.ptp(x), np.ptp(y))
    px = ((x - (x.max() + x.min()) / 2) * s + size / 2).astype(int)
    py = (size / 2 - (y - (y.max() + y.min()) / 2) * s).astype(int)
    lit = 0.5 + 0.75 * np.clip(N @ (toward * 0.7 + up * 0.5 - right * 0.5), 0, 1)
    o = np.argsort(z)
    im = np.full((size, size, 3), 74.0)
    im[py[o], px[o]] = np.clip(C[o] * lit[o, None], 0, 255)
    return Image.fromarray(im.astype(np.uint8))


V = 300
X, Y, Z = np.eye(3)
TQ = np.array([.78, .28, .56]); TQ = TQ / np.linalg.norm(TQ); TR = np.cross(Y, TQ); TR = TR / np.linalg.norm(TR); TU = np.cross(TQ, TR)
VIEWS = [('three-quarter', TR, TU, TQ), ('its front (+x)', -Z, Y, X), ('its left (+z)', X, Y, Z), ('its back (-x)', Z, Y, -X), ('above', -Z, -X, Y)]


def row(job):
    name, path, byPart = job
    prims = load(path)
    P, C, N = points(prims, byPart, np.random.default_rng(1))
    lo, hi = P.min(0), P.max(0)
    size = hi - lo
    lines = [name, f'{sum(len(p[2]) for p in prims)} tris', f'{len(prims)} parts', 'x %.3f' % size[0], 'y %.3f' % size[1], 'z %.3f' % size[2], 'foot %.3f' % lo[1]]
    if not byPart:
        lines.append('mean %d %d %d' % tuple(C.mean(0)))
    strip = Image.new('RGB', (V * len(VIEWS) + 150, V), (74, 74, 74))
    for k, (_, a, b, c) in enumerate(VIEWS):
        strip.paste(draw(P, C, N, a, b, c, V), (150 + k * V, 0))
    d = ImageDraw.Draw(strip)
    for q, t in enumerate(lines):
        d.text((6, 8 + q * 16), t, fill=(235, 235, 235))
    return strip, ' '.join(lines)


if __name__ == '__main__':
    from multiprocessing import Pool
    args = sys.argv[1:]
    byPart = '--parts' in args
    args = [a for a in args if a != '--parts']
    jobs = [(*a.split('=', 1), byPart) for a in args[1:]]
    sheet = Image.new('RGB', (V * len(VIEWS) + 150, V * len(jobs)), (74, 74, 74))
    with Pool(min(3, len(jobs))) as pool:
        for r, (strip, said) in enumerate(pool.imap(row, jobs)):
            sheet.paste(strip, (0, r * V))
            print(said)
    d = ImageDraw.Draw(sheet)
    for k, v in enumerate(VIEWS):
        d.text((156 + k * V, 2), v[0], fill=(255, 220, 120))
    sheet.save(args[0])
