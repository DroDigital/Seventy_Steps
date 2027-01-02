"""
The lantern the investigator's is made from (docs/LANTERN.md "The body"): Poly Haven's "Lantern 01", an antique brass hurricane lantern by Rajil Jose Macatangay,
CC0 (https://polyhaven.com/a/Lantern_01). Fetched into tools/lantern/build/source, which is never committed, each file held to the bytes it had on 2026-12-28, and
taken apart into its pieces.
"""
import hashlib
import json
import os
import urllib.request

import numpy as np

HERE = os.path.dirname(os.path.abspath(__file__))
WORK = os.path.join(HERE, 'build', 'source')
HOST = 'https://dl.polyhaven.org/file/ph-assets/Models/'
FILES = {
    'Lantern_01_4k.gltf': ('gltf/4k/Lantern_01/Lantern_01_4k.gltf', 'a9424aa1f946774bbd092812b77fe9f6e9180daf89de84e79836b822603234b9'),
    'Lantern_01.bin': ('gltf/4k/Lantern_01/Lantern_01.bin', 'cb0c7eaaea361546201ba1c4324581ac7147c221851657b6e23d2f854beabe49'),
    'arm.jpg': ('jpg/4k/Lantern_01/Lantern_01_brass_arm_4k.jpg', 'b8d483174abd41b1c7ada1acbafdc3d3225e6c404f8348c748d72abc446241a9'),
    'diff.jpg': ('jpg/4k/Lantern_01/Lantern_01_brass_diff_4k.jpg', 'e7a83bf05d2a88e47ffd0d7fa82bf5e46ae7c18f67115469da7faf8cc2af3378'),
    'nor.jpg': ('jpg/4k/Lantern_01/Lantern_01_brass_nor_gl_4k.jpg', 'a35b0e0ae7def4d51f176fa55398841d583fb266ee206b658c7c0ede3659c498'),
}


def fetch(work=WORK):
    """The source's files in the work folder, fetched where they are not there yet; a file of other bytes is refused."""
    os.makedirs(work, exist_ok=True)
    for name, (path, digest) in FILES.items():
        out = os.path.join(work, name)
        if not os.path.exists(out):
            request = urllib.request.Request(HOST + path, headers={'User-Agent': 'lantern-tools'})
            with urllib.request.urlopen(request, timeout=300) as r, open(out + '.part', 'wb') as f:
                f.write(r.read())
            os.replace(out + '.part', out)
        got = hashlib.sha256(open(out, 'rb').read()).hexdigest()
        if got != digest:
            raise SystemExit(f'{out}: not the file this tool was made for (sha256 {got})')
    return work


#: What each loose piece of the brass is, by how high it begins and ends and how far it reaches to the side (metres, as the source has it).
NAMES = {
    'tank': (.0000, .0416, .0486), 'tubes': (.0294, .1760, .0611), 'neck': (.0304, .0429, .0095), 'filler': (.0347, .0469, .0111), 'raiser': (.0401, .0540, .0436),
    'collar': (.0415, .0672, .0189), 'wick': (.0556, .0835, .0063), 'lift': (.0564, .1036, .0591), 'plate': (.0587, .0756, .0284), 'hooks': (.0629, .0699, .0541),
    'guards': (.0641, .1196, .0316), 'chimney': (.1251, .2047, .0283), 'hood': (.1482, .1884, .0355), 'bail': (.1574, .2942, .0539), 'cap': (.2001, .2067, .0291),
    'boss': (.2067, .2092, .0054), 'ring': (.2067, .2382, .0145),
}


def _mesh(gltf, raw, i):
    kinds, widths = {5126: ('<f4', 4), 5123: ('<u2', 2), 5125: ('<u4', 4)}, {'SCALAR': 1, 'VEC2': 2, 'VEC3': 3}

    def read(k):
        a = gltf['accessors'][k]
        v = gltf['bufferViews'][a['bufferView']]
        kind, size = kinds[a['componentType']]
        w = widths[a['type']]
        assert v.get('byteStride', size * w) == size * w
        return np.frombuffer(raw, kind, a['count'] * w, v.get('byteOffset', 0) + a.get('byteOffset', 0)).reshape(-1, w)
    p = gltf['meshes'][i]['primitives'][0]
    at = p['attributes']
    return read(at['POSITION']).astype(float), read(at['NORMAL']).astype(float), read(at['TEXCOORD_0']).astype(float), read(p['indices']).reshape(-1, 3).astype(int)


def loose(points, tris):
    """Which loose piece each triangle is of: those that share a place in space."""
    _, at = np.unique(np.round(points / 2e-6).astype(np.int64), axis=0, return_inverse=True)
    at = at.reshape(-1)
    parent = np.arange(at.max() + 1)

    def find(a):
        while parent[a] != a:
            parent[a] = parent[parent[a]]
            a = parent[a]
        return a
    for t in at[tris]:
        a, b, c = (find(int(i)) for i in t)
        parent[b] = a
        parent[find(c)] = a
    return np.array([find(int(at[t[0]])) for t in tris])


def pieces(work=WORK):
    """name -> (points, normals, uv, triangles) of the brass, y up and z ahead as the game has them; and the glass's under 'glass'."""
    gltf = json.load(open(os.path.join(work, 'Lantern_01_4k.gltf')))
    raw = open(os.path.join(work, 'Lantern_01.bin'), 'rb').read()
    points, normals, uv, tris = _mesh(gltf, raw, 0)
    root = loose(points, tris)
    found = {}
    for r in np.unique(root):
        own = tris[root == r]
        p = points[np.unique(own)]
        size = np.array([p[:, 1].min(), p[:, 1].max(), np.abs(p[:, 0]).max()])
        name = min(NAMES, key=lambda k: np.abs(size - NAMES[k]).max())
        assert np.abs(size - NAMES[name]).max() < 4e-4, f'a piece this tool does not know: {size}'
        found.setdefault(name, []).append(own)
    assert set(found) == set(NAMES), f'missing: {set(NAMES) - set(found)}'
    out = {}
    for name, sets in found.items():
        t = np.concatenate(sets)
        used, local = np.unique(t, return_inverse=True)
        out[name] = (points[used], normals[used], uv[used], local.reshape(-1, 3))
    out['glass'] = _mesh(gltf, raw, 1)
    return out


if __name__ == '__main__':
    print(fetch())
    for n, (p, _, _, t) in pieces().items():
        print(f'{n:8s} {len(p):6d} points {len(t):6d} triangles')
