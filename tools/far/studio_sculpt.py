"""
A body sculpted in Tripo Studio, brought to the far land's tools (docs/HORIZON.md): the export, whole, in the game's axes, and its own picture.

The exports lie in `tools/far/build/<name>.glb` (never committed; `sources.json` says which model each is and what was asked for), and are
unpacked by tools/creatures/glb_plain.mjs. The Studio's +x is ahead; here ahead is +z. Run with -I where it is a download that is read.
"""

from __future__ import annotations

import hashlib
import io
import json
import pathlib
import struct
import subprocess
import tempfile

import numpy as np
from PIL import Image

from recut import without_crumbs
from mesh import Mesh

HERE = pathlib.Path(__file__).resolve().parent
BUILD = HERE / 'build'


def read(name: str):
    """Its places, normals, places on its picture (v down), triangles, and its picture."""
    path, plain = BUILD / f'{name}.glb', BUILD / f'{name}.plain.glb'
    if not plain.exists() or plain.stat().st_mtime < path.stat().st_mtime:
        subprocess.run(['node', str(HERE.parent / 'creatures' / 'glb_plain.mjs'), str(path), str(plain)], check=True, stdout=subprocess.DEVNULL)
    with plain.open('rb') as f:
        f.seek(12)
        length, _ = struct.unpack('<II', f.read(8))
        glb = json.loads(f.read(length))
        f.read(8)
        data = f.read()

    def view(i):
        v = glb['bufferViews'][i]
        at = v.get('byteOffset', 0)
        return data[at:at + v['byteLength']]

    def array(i, width):
        a = glb['accessors'][i]
        dtype = {5126: '<f4', 5125: '<u4', 5123: '<u2', 5122: '<i2', 5121: 'u1', 5120: 'i1'}[a['componentType']]
        v = glb['bufferViews'][a['bufferView']]
        raw, size = view(a['bufferView']), np.dtype(dtype).itemsize * width
        stride = v.get('byteStride') or size
        rows = np.frombuffer(raw, 'u1')[a.get('byteOffset', 0):]
        rows = np.stack([rows[k: k + (a['count'] - 1) * stride + 1: stride] for k in range(size)], 1)
        out = np.frombuffer(rows.tobytes(), dtype).reshape(-1, width).astype(float)
        if a.get('normalized'):
            out /= np.iinfo(np.dtype(dtype)).max
        return out

    node, = [n for n in glb['nodes'] if 'mesh' in n]
    prims = glb['meshes'][node['mesh']]['primitives']
    if len(prims) != 1:
        raise ValueError(f'{name}: {len(prims)} pieces, not one')
    prim, at = prims[0], prims[0]['attributes']
    pos = array(at['POSITION'], 3) * node.get('scale', [1, 1, 1]) + node.get('translation', [0, 0, 0])
    nrm = array(at['NORMAL'], 3) if 'NORMAL' in at else np.zeros_like(pos)
    uv = array(at['TEXCOORD_0'], 2)
    tri = array(prim['indices'], 1).reshape(-1, 3).astype(np.int64)
    tex = glb['materials'][prim['material']]['pbrMetallicRoughness']['baseColorTexture']['index']
    source = glb['textures'][tex].get('source', glb['textures'][tex].get('extensions', {}).get('EXT_texture_webp', {}).get('source'))
    picture = Image.open(io.BytesIO(view(glb['images'][source]['bufferView']))).convert('RGB')
    turn = lambda a: a[:, [2, 1, 0]] * [-1, 1, 1]  # noqa: E731
    return turn(pos), turn(nrm), uv, tri, picture


def thinned(pos, nrm, uv, tri, stray: float, fewest: int):
    """The triangles that are left when nothing may move by more than `stray` of its size (thin.mjs)."""
    with tempfile.TemporaryDirectory() as d:
        a, b = pathlib.Path(d) / 'in.bin', pathlib.Path(d) / 'out.bin'
        a.write_bytes(pos.astype('<f4').tobytes() + np.concatenate([nrm, uv], 1).astype('<f4').tobytes() + tri.astype('<u4').tobytes())
        said = subprocess.run(['node', str(HERE / 'thin.mjs'), str(a), str(b), str(len(pos)), str(stray), str(fewest)], check=True, capture_output=True, text=True).stdout
        print('  ' + said.strip())
        return np.frombuffer(b.read_bytes(), '<u4').reshape(-1, 3).astype(np.int64)


def recorded(form: str) -> str:
    """The name of a form's export in `build/`, once it is the very file sources.json records."""
    told = json.loads((HERE / 'sources.json').read_text())['models'][form]
    path = BUILD / f"{told['file']}.glb"
    if not path.exists():
        raise SystemExit(f"{path} is not here: export model {told['model_id']} from Tripo Studio as a GLB, texture 2048 (docs/TOOLS.md)")
    if hashlib.sha256(path.read_bytes()).hexdigest() != told['sha256']:
        raise SystemExit(f'{path} is not the export sources.json records for {form} (the Studio writes other bytes at each export: if it is the same model, record this one)')
    return told['file']


def sculpt(form: str, tall: float, yaw: float = 0.0, stretch=(1.0, 1.0, 1.0), stray: float = 0.0006, fewest: int = 20000, mat: str = 'hide'):
    """A form's sculpt as a mesh `tall` metres high before it is stretched, turned `yaw` degrees, standing on y = 0 about its middle; and its picture."""
    pos, nrm, uv, tri, page = read(recorded(form))
    f = np.cross(pos[tri[:, 1]] - pos[tri[:, 0]], pos[tri[:, 2]] - pos[tri[:, 0]])
    if np.abs(nrm).sum() == 0:  # (it came without normals: its own faces', by their areas, smooth over the seams of its picture)
        _, same = np.unique(np.round(pos * 1e5).astype(np.int64), axis=0, return_inverse=True)
        sums = np.zeros((same.max() + 1, 3))
        for k in range(3):
            np.add.at(sums, same.ravel()[tri[:, k]], f)
        nrm = sums[same.ravel()]
    nrm = nrm / np.maximum(np.linalg.norm(nrm, axis=1, keepdims=True), 1e-9)
    if np.einsum('ij,ij->i', f, nrm[tri[:, 0]]).sum() < 0:
        tri = tri[:, ::-1]
    lo, hi = pos.min(0), pos.max(0)
    pos = (pos - [(lo[0] + hi[0]) / 2, lo[1], (lo[2] + hi[2]) / 2]) / (hi[1] - lo[1])
    uv = np.clip(uv, 0, 1)
    tri = thinned(pos, nrm, uv, tri, stray, fewest)
    m = Mesh.of(pos, tri, nrm, mat=mat, tint=0)  # (a painted body's second byte says how loose it hangs: `loosen`)
    m.uv = uv
    return m.ordered().moved(yaw=np.radians(yaw)).moved(scale=np.array(stretch) * tall), page


def wears(m: Mesh, page, like: tuple[float, float]) -> Mesh:
    """A part made by hand for a painted body: all of it of the colour its picture has at `like`."""
    m.uv = np.tile(like, (len(m.pos), 1)).astype(float)
    m.mat[:, 1] = 0
    return m


def colours(m: Mesh, page) -> np.ndarray:
    """The colour (0..1) its picture has at each of its vertices."""
    t = np.asarray(page) / 255.0
    return t[np.clip((m.uv[:, 1] * len(t)).astype(int), 0, len(t) - 1), np.clip((m.uv[:, 0] * len(t[0])).astype(int), 0, len(t[0]) - 1)]


def soften(m: Mesh, w: np.ndarray, rounds: int, held: np.ndarray | None = None) -> np.ndarray:
    """A weight to each vertex, evened out along the mesh `rounds` edges far; where `held` says, it stays nothing."""
    from scipy.sparse import coo_matrix
    _, same = np.unique(np.round(m.pos / max(np.ptp(m.pos[:, 1]), 1e-9) * 1e5).astype(np.int64), axis=0, return_inverse=True)
    same = same.ravel()
    t = same[m.tri]
    n = same.max() + 1
    a, b = np.concatenate([t[:, 0], t[:, 1], t[:, 2]]), np.concatenate([t[:, 1], t[:, 2], t[:, 0]])
    near = coo_matrix((np.ones(len(a) * 2), (np.concatenate([a, b]), np.concatenate([b, a]))), shape=(n, n)).tocsr()
    near.data[:] = 1
    many = np.maximum(np.asarray(near.sum(1)).ravel(), 1)
    x, stays = np.zeros(n), np.zeros(n, bool)
    np.maximum.at(x, same, w)
    if held is not None:
        np.logical_or.at(stays, same, held)
    for _ in range(rounds):
        x = 0.5 * x + 0.5 * (near @ x) / many
        x[stays] = 0
    return x[same]


def corded(m: Mesh, thick: float, whole: float = 0.3, seed: int = 5) -> np.ndarray:
    """Which of its vertices are of a line (a stay, a shroud, a ratline): it is under `thick` metres through, and it is round. A spar is stouter, and a sail as thin looks two ways only. What lies with more than `whole` of a sail about it is left."""
    from scipy.spatial import cKDTree
    a, b, c = (m.pos[m.tri[:, k]] for k in range(3))
    area = np.linalg.norm(np.cross(b - a, c - a), axis=1) / 2
    r = np.random.default_rng(seed)
    many = int(np.clip(area.sum() / (thick * thick) * 24, 20000, 900000))
    f = r.choice(len(area), many, p=area / area.sum())
    u = r.dirichlet((1, 1, 1), many)
    at, nrm = np.einsum('ij,ijk->ik', u, m.pos[m.tri[f]]), np.einsum('ij,ijk->ik', u, m.nrm[m.tri[f]])
    nrm /= np.maximum(np.linalg.norm(nrm, axis=1, keepdims=True), 1e-9)
    grid = cKDTree(at)
    out, cloth = np.zeros(many, bool), np.zeros(many, bool)
    for lo in range(0, many, 20000):
        p, n = at[lo:lo + 20000], nrm[lo:lo + 20000]
        d, k = grid.query(p, k=72, distance_upper_bound=thick * 1.1, workers=-1)
        w = np.isfinite(d)
        k = np.where(w, k, 0)
        back = np.einsum('ijk,ik->ij', nrm[k], n) < -0.5
        under = np.einsum('ijk,ik->ij', p[:, None] - at[k], n)
        thin = (w & back & (under > 0) & (under < thick)).any(1)
        q = nrm[k] * w[..., None]
        e = np.linalg.eigvalsh(np.einsum('ijk,ijl->ikl', q, q) / np.maximum(w.sum(1), 1)[:, None, None])
        out[lo:lo + 20000] = thin & (e[:, 1] > 0.2)
        cloth[lo:lo + 20000] = thin & (e[:, 1] < 0.1)
    _, k = grid.query(m.pos, k=9, workers=-1)
    d, near = grid.query(m.pos, k=90, distance_upper_bound=thick * 1.8, workers=-1)
    w = np.isfinite(d)
    on = (cloth[np.where(w, near, 0)] & w).sum(1) / np.maximum(w.sum(1), 1)  # (one that lies along a sail is left on it: it would leave a hole)
    return (out[k].mean(1) > 0.5) & (on < whole)


def bare(m: Mesh, thick: float, above: float, held=None, whole: float = 0.3) -> Mesh:
    """A ship without her lines (`above` her rail; `held`: which of her vertices stay whatever they are), and without the crumbs they leave: from where she is seen they are a few to a pixel, and would be grit in the picture and not rigging."""
    line = corded(m, thick, whole) & (m.pos[:, 1] > above)
    if held is not None:
        line &= ~held
    return without_crumbs(m.kept(line[m.tri].sum(1) < 2), 400)


def hanging(m: Mesh, above: float, long: float) -> np.ndarray:
    """What hangs down from it in strands, freest at the tip: from every lowest place on it that has air under it (`above` up from its foot, as it stands), `long` up."""
    _, first, same = np.unique(np.round(m.pos / max(np.ptp(m.pos[:, 1]), 1e-9) * 1e5).astype(np.int64), axis=0, return_index=True, return_inverse=True)
    same = same.ravel()
    p = m.pos[first]
    t = same[m.tri]
    lowest = np.ones(len(p), bool)
    for a, b in ((0, 1), (1, 2), (2, 0)):
        u, v = t[:, a], t[:, b]
        lowest[u[p[u, 1] > p[v, 1]]] = False
        lowest[v[p[v, 1] > p[u, 1]]] = False
    used = np.zeros(len(p), bool)
    used[t.ravel()] = True
    from scipy.spatial import cKDTree
    tips = np.flatnonzero(lowest & used & (p[:, 1] > p[:, 1].min() + above))
    if not len(tips):
        return np.zeros(len(m.pos))
    d, k = cKDTree(p[tips][:, [0, 2]] * [1, 1]).query(p[:, [0, 2]], k=1)  # (straight up from a tip, and no wider than a strand)
    rise = p[:, 1] - p[tips][k, 1]
    free = np.where((d < long * 0.16) & (rise >= -1e-6) & (rise < long), 1 - rise / long, 0)
    return soften(m, free[same], 2)


def loosen(m: Mesh, free: np.ndarray) -> Mesh:
    """How loose each vertex hangs, 0..1: what the air moves of it in the game (data/farMotion.ts `loose`, shaders/farBody.ts)."""
    m.mat[:, 1] = np.maximum(m.mat[:, 1], np.round(np.clip(free, 0, 1) * 255))
    return m


def weedy(m: Mesh, page, rounds: int = 6) -> np.ndarray:
    """Where weed or moss hangs on it: what is greener than it is blue and not grey."""
    c = colours(m, page)
    weed = (c[:, 1] - c[:, 2] > 0.07) & (c[:, 1] > c[:, 0] * 0.9)
    return np.clip(soften(m, weed.astype(float), rounds) * 1.5 - 0.3, 0, 1)


def nearest_colour(m: Mesh, page, want) -> tuple[float, float]:
    """A place on the picture, one the body wears, whose colour is nearest `want` (0..1), for `wears`."""
    t = np.asarray(page.resize((256, 256), Image.Resampling.BOX)) / 255.0
    at = np.clip((m.uv * 256).astype(int), 0, 255)
    d = ((t[at[:, 1], at[:, 0]] - np.asarray(want)) ** 2).sum(1)
    return tuple(float(v) for v in m.uv[int(d.argmin())])
