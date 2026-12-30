"""
One person's body, from the generator's file to the finished one (tools/people/README.md):

    python3 -I tools/people/body.py <id> [--raw <dir>] [--out <dir>] [--bare]

`--raw`: where the downloads lie (`<dir>/<take>/<take>.glb` or `<dir>/<take>.glb`; else tools/people/build/); `--out`: a try elsewhere, its pictures under `<dir>/textures`;
`--bare`: leaves off before the picture is put on, for a quick look at the shape. Before it, once and after any change to a figure's joints: `node tools/people/export_bind.mjs`.

What is this person's alone stands in tools/people/bodies/<id>.py, the recipe; with none, they are laid out as the fifteen are (fit.py) from the take
sources.json names. A recipe may say any of:

    takes(kit, said)       the takes it is made of, cut, moved, put together ([bodykit.Take]); `said`: what sources.json says of them
    laid(kit, rig, takes)  -> a function (points, which) -> (places at rest, four joints, four shares) for the points of any mesh of it, outstretched as the takes are
    SHELL                  'closed': wrapped anew, one skin a take (a body of flesh and close clothes); 'own': the generator's own surface, collapsed (hollow sleeves, open hems, thin brims)
    LIMITS, spare(P)       triangles of the three levels; where to keep them (0 to 1 a point)
    HANDS                  where each fist closes (hands.py GRIPS); None: no hand is seen, the sleeve is all there is
    EYES                   where the eyes are (lids.py); None: it has none, or they never close
    EYED                   places at rest, metres, about which the nearest level is cut as finely as the picture asks: eyes and mouth, where a seam of the picture runs through a face
    PIXEL                  metres a pixel covers at each level (dress.py): smaller, and the seams of the picture are cut more finely (a wedge of lip on a cheek)
    YOKE                   False: the armholes are left as they were laid
"""

from __future__ import annotations

import argparse
import importlib.util
import json
import os
import shutil
import sys
import time
from pathlib import Path
from types import SimpleNamespace

HERE = Path(__file__).resolve().parent
sys.path[:0] = [str(HERE), str(HERE.parent / 'creatures'), str(HERE.parent / 'creatures' / 'creatures')]

import bpy  # noqa: E402,F401
import numpy as np  # noqa: E402

import bodykit as kit  # noqa: E402
import hands  # noqa: E402
import lids  # noqa: E402
import mesh_ops as mo  # noqa: E402
import paint  # noqa: E402
import s7m  # noqa: E402
import wear  # noqa: E402
import wear_bodies  # noqa: E402
import wear_sheet  # noqa: E402
import wear_source  # noqa: E402
from bake import yoke  # noqa: E402
from dress import PIXEL, YOKE  # noqa: E402
from fit import Fit  # noqa: E402
from mesh_close import largest_closed  # noqa: E402
from source import BUILD  # noqa: E402

PEOPLE = HERE.parents[1] / 'public' / 'people'
PAGE = 512
LIMITS = (9000, 4200, 1800)
NOWHERE = ((0, -1e4, 0), (0, -1e4, 0))  # (of no point is it told to which finger it belongs)
OPEN = [[0, -90, 60], [0, -90, 60]]  # and where a thing would lie in a hand nobody sees


def recipe_of(name):
    path = HERE / 'bodies' / f'{name}.py'
    if not path.exists():
        return SimpleNamespace()
    spec = importlib.util.spec_from_file_location(f'body_{name}', path)
    mod = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(mod)
    return mod


def fetched(keys, raw):
    """The downloads, brought beside the others."""
    BUILD.mkdir(exist_ok=True)
    for key in keys:
        if (BUILD / f'{key}.glb').exists():
            continue
        found = [p for p in (raw / key / f'{key}.glb', raw / f'{key}.glb') if raw and p.exists()] if raw else []
        if not found:
            raise SystemExit(f'{key}.glb is not in {BUILD}: say where the downloads are (--raw)')
        shutil.copy(found[0], BUILD / f'{key}.glb')


def as_the_fifteen(rig, takes, said):
    fit = Fit(rig.bound, takes[0].whole / kit.TALL, grip=said.get('grip', 0.069))
    return lambda P, which: fit.place(P / kit.TALL)


def shell(recipe, takes):
    """The meshes the game's is collapsed from, outstretched: (points, triangles, which take it is of), one a take. Each take is wrapped by itself, its cut places closed first:
    a head let into a collar stands in it, its own skin and picture to the end of its neck."""
    if getattr(recipe, 'SHELL', 'closed') == 'closed':
        parts = []
        for k, t in enumerate(takes):
            whole = t.closed()
            p, tris, _ = kit.bare(whole.P, whole.T)
            parts.append((*largest_closed(p, tris, .006), k))
        return parts
    return [(*kit.bare(t.P, t.T)[:2], k) for k, t in enumerate(takes)]


def shared_out(parts, limit):
    """How many triangles each part has of `limit`: by its size, and a small one a little more."""
    large = np.array([np.sqrt(0.5 * np.linalg.norm(np.cross(p[t[:, 1]] - p[t[:, 0]], p[t[:, 2]] - p[t[:, 0]]), axis=1).sum()) for p, t, _ in parts]) ** 1.5
    return np.maximum(60, limit * large / large.sum()).astype(int)


def collapsed(recipe, parts, limit):
    P, T, K = [], [], []
    n = 0
    for (p, t, k), most in zip(parts, shared_out(parts, limit)):
        spare = recipe.spare(p) if hasattr(recipe, 'spare') else None
        if len(t) > most:
            p, t = mo.decimate(p, t, most, spare=spare, first=2.15)
        P.append(p)
        T.append(t + n)
        K.append(np.full(len(p), k))
        n += len(p)
    return np.concatenate(P), np.concatenate(T), np.concatenate(K)


def level(recipe, rig, place, p, t, k, corners):
    pos, bi, bw = place(p, k)
    if getattr(recipe, 'YOKE', True):
        yoke(pos, t, SimpleNamespace(j=rig.at))
    ix, uv, tris = mo.split_corners(p, t, corners)
    ao = .62 + .38 * mo.occlusion(p, mo.normals(p, t), t, rays=16, reach=.22)
    return dict(pos=pos[ix], nrm=mo.normals(pos, t)[ix], bi=bi[ix], bw=bw[ix], ao=ao[ix], uv=uv, tris=tris, part=bi[ix, 0])


def modelled(name, recipe, rig, takes, place):
    """The three levels on a page of their own, as bake.py makes them: (meta, blob)."""
    limits = getattr(recipe, 'LIMITS', LIMITS)
    p, t, k = collapsed(recipe, shell(recipe, takes), limits[0] - 4)
    owner = place(p, k)[1][:, 0]
    names = kit.Shares(rig.bound, 1).names
    dense = np.array([{'head': 1.8, 'hat': 1.5}.get(n, 1.55 if n.startswith('hand') else 1.) for n in names])[owner]
    p, t, corners = mo.unwrap(p, t, gutter=2 / PAGE, boost=dense[t].mean(1))
    which = _nearest_take(takes, p)
    lods = [level(recipe, rig, place, p, t, which, corners)]
    for limit in limits[1:]:
        lp, lt, lc = mo.lighter(p, t, corners, limit - 4)
        if len(lt) > limit:
            lp, lt, lc = mo.lighter(p, t, corners, limit - 4, seams=False)
        lods.append(level(recipe, rig, place, lp, lt, _nearest_take(takes, lp), lc))
    pos = np.concatenate([lod['pos'] for lod in lods])
    box = np.r_[pos.min(0), pos.max(0)].tolist()
    blob = s7m.Blob()
    plain = np.full((PAGE, PAGE), 0, np.uint8)
    meta = dict(id=name, plan='figure', height=box[4] - box[1], radius=.5, box=box, bones=rig.bound['joints'], lods=[s7m.mesh_block(blob, lod, box) for lod in lods],
                pages=[s7m.page_block(blob, 'base', np.array([[90, 90, 90, 0]], np.uint8), plain)], clips=[])
    eyes = getattr(recipe, 'EYES', lids.EYES.get(name))
    if eyes:
        meta['eyes'] = eyes
    grips = getattr(recipe, 'HANDS', hands.GRIPS.get(name))
    hands.GRIPS[name] = grips or NOWHERE
    meta, blob = s7m.unpack(hands.rig_hands(meta, blob, rig.bound))
    if not grips:
        meta['palms'] = OPEN
    return meta, blob


def _nearest_take(takes, p):
    if len(takes) == 1:
        return np.zeros(len(p), int)
    from scipy.spatial import cKDTree
    return np.argmin([cKDTree(t.P).query(p)[0] for t in takes], 0)


def originals(recipe, rig, takes, place):
    """The takes laid at rest as the game's mesh is, with their own pictures."""
    sources = []
    for k, t in enumerate(takes):
        P, T, one = kit.bare(t.P, t.T)
        pos = place(P, np.full(len(P), k))[0]
        if getattr(recipe, 'YOKE', True):
            yoke(pos, one[t.T], SimpleNamespace(j=rig.at), YOKE)
        kept = BUILD / f'{t.name}.jpg'
        kept.write_bytes(t.picture)
        wear_sheet.ELSEWHERE[t.name] = str(kept)
        sources.append(wear_source.Source(t.name, pos[one], t.T, t.UV))
    return sources


def as_blob(data):
    blob = s7m.Blob()
    blob.add(np.frombuffer(bytes(data), np.uint8))
    return blob


def told(name, meta, blob):
    """What can be checked of a finished file is checked, or it is not written."""
    said = []
    for i, _ in enumerate(meta['lods']):
        lod = s7m.lod(meta, blob, i)
        raw = np.frombuffer(bytes(blob), np.uint8, meta['lods'][i]['verts'] * 4, meta['lods'][i]['bw']).reshape(-1, 4)
        assert (raw.sum(1, dtype=int) == 255).all() and (raw[:, 0] > 0).all(), 'shares'
        P, T, _ = kit.bare(lod['pos'], lod['tris'])
        e = np.sort(np.concatenate([T[:, [0, 1]], T[:, [1, 2]], T[:, [2, 0]]]), 1)
        rims = int((np.unique(e, axis=0, return_counts=True)[1] == 1).sum())
        inside = float(np.einsum('ij,ij->i', P[T[:, 0]], np.cross(P[T[:, 1]], P[T[:, 2]])).sum() / 6)
        said.append(f'{len(lod["tris"])} triangles, {rims} open edges, {inside * 1000:.0f} l')
        assert inside > 0, 'turned inside out'
    return said


def make(name, out=None, raw=None, bare=False):
    began = time.time()
    recipe, said = recipe_of(name), kit.ledger(name)
    fetched([said['selected'], *said.get('more', {})], raw)
    rig = kit.Rig(json.loads((BUILD / 'bind.json').read_text())[name])
    takes = recipe.takes(kit, said) if hasattr(recipe, 'takes') else [kit.take(said['selected'], said['sha256'], name)]
    place = recipe.laid(kit, rig, takes) if hasattr(recipe, 'laid') else as_the_fifteen(rig, takes, said)
    meta, blob = modelled(name, recipe, rig, takes, place)
    to = Path(out or PEOPLE)
    to.mkdir(parents=True, exist_ok=True)
    if not bare:
        wear_sheet.TEXTURES = str(to / 'textures')
        os.makedirs(wear_sheet.TEXTURES, exist_ok=True)
        body = wear_bodies.Body(originals(recipe, rig, takes, place), meta['height'], reach=.2, apart=len(takes) > 1)
        meta, blob, _, _, worn = wear.fitted(name, meta, blob, body, ['base'], np.zeros(3), pixels=getattr(recipe, 'PIXEL', PIXEL), says=SimpleNamespace(EYED=getattr(recipe, 'EYED', ())))
        meta['sheet']['from'] = 'people'
        print(worn)
    blob = blob if isinstance(blob, s7m.Blob) else as_blob(blob)
    lines = told(name, meta, blob.bytes())
    (to / f'{name}.s7m').write_bytes(s7m.pack(meta, blob))
    print(f'{name}: {"; ".join(lines)}; {time.time() - began:.0f} s', flush=True)


if __name__ == '__main__':
    ap = argparse.ArgumentParser()
    ap.add_argument('people', nargs='+')
    ap.add_argument('--raw', type=Path)
    ap.add_argument('--out')
    ap.add_argument('--bare', action='store_true')
    a = ap.parse_args()
    for one in a.people:
        make(one, a.out, a.raw, a.bare)
