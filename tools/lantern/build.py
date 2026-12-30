"""
Builds the investigator's lantern, public/lantern/lantern.s7m (docs/LANTERN.md "The body"):

    python3 -I tools/lantern/build.py [--quick]      # (pip install bpy numpy pillow scipy, Python 3.13; two to three minutes, --quick under one)

source.py fetches the lantern it is made from (Poly Haven's "Lantern 01", CC0) and takes it apart; shapes.py keeps, cuts and makes the pieces; page.py lays them flat; light.py
finds what light reaches each place of them; skin.py paints them; and this writes the file src/render/lanternModel.ts reads: the metal, its shutter, its chain and its two
glasses, three pages (colours and roughness; the way each texel looks and how much of it is metal; light), and for each point the same as seen from afar, where a page's
islands would run together. In the file: metres, y up, z ahead, his belt's ring at the origin. `--quick` bakes half the page, for a look: never commit what it writes.
"""
import argparse
import hashlib
import json
import os
import sys
import time
import zlib

import numpy as np
from PIL import Image
from scipy.spatial import cKDTree

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
sys.path.insert(0, os.path.join(HERE, '..', 'creatures'))
import light  # noqa: E402
import page as pg  # noqa: E402
import s7m  # noqa: E402
import shapes  # noqa: E402
import skin  # noqa: E402
import source  # noqa: E402

SCALE = 1.2  # the source is a small lantern, 23 centimetres to its cap: his is 28
OUT = os.path.join(HERE, '..', '..', 'public', 'lantern', 'lantern.s7m')
WORK = os.path.join(HERE, 'build')
BOOST = {'hood': 1.5, 'wheel': 1.8, 'stay': 2.4, 'rivet': 1.6, 'knob': 1.2, 'cap': 2.2, 'shoulder': 1.25, 'foot': 1.9, 'chimney': .8, 'shutterin': .4, 'floor': .5, 'wick': 1.3}
WICK_TOP = .0835 + shapes.RAISE
MOVED = np.array([0, -shapes.PIVOT, 0])


def framed(p):
    return (np.asarray(p, float) + MOVED) * SCALE


def cached(name, key, make):
    """What `make` gives, kept in the work folder under the hash of what it was made from."""
    path = os.path.join(WORK, f'{name}-{hashlib.sha256(key).hexdigest()[:16]}.npz')
    if os.path.exists(path):
        with np.load(path) as kept:
            return [kept[k] for k in kept.files]
    out = make()
    np.savez(path, *out)
    return out


def lit(whole, cuv, size):
    """(how much of the flame, how open, what is thrown on) as pictures of `size`, every gap filled."""
    def make():
        p = pg.Page(whole, cuv, size)
        inner = np.isin(whole.of, whole.named('shutter', 'shutterin'))
        solid = ~(inner | np.isin(whole.of, whole.named('link')))
        flame = [[x, WICK_TOP + h, 0] for h in (.003, .009, .016, .024, .032) for x in (-.0035, .0035)]
        got = light.cast(whole, solid, flame, p.pos, p.nrm)
        drum = np.isin(p.whole.of[p.tri], whole.named('shutter', 'shutterin'))  # (it is let down about the flame: its inside sees it, its outside the night)
        hidden = np.isin(p.whole.of[p.tri], whole.named('shutterin'))
        out = [np.where(drum, v, g) for g, v in zip(got, (hidden * 1., .75 * ~hidden, hidden * .3))]
        return [p.filled(skin.gaussian_filled(p, v, .8)) for v in out]
    return cached('light', whole.pos.tobytes() + whole.tris.tobytes() + cuv.tobytes() + str((size, WICK_TOP, 2)).encode(), make)


def afar(whole, points, p, values, reach=.0055):
    """What each point of the body is from afar: the mean of `values` (rows, a texel each) over the texels about it of its own piece that look its way."""
    every = max(1, int(round((np.pi * reach ** 2 / 50) / np.median(p.texel) ** 2)))
    pick = np.flatnonzero((p.at[0] * 7 + p.at[1] * 3) % every == 0)
    tree = cKDTree(p.pos[pick])
    out = np.zeros((len(points), values.shape[1]))
    for some in np.array_split(np.arange(len(points)), 1 + len(points) // 20000):
        far, at = tree.query(whole.pos[points[some]], k=60, workers=-1)
        same = p.of[pick][at] == whole.own[points[some]][:, None]
        facing = np.clip((p.nrm[pick][at] * whole.nrm[points[some]][:, None]).sum(2), 0, 1)
        w = same * (facing + .02) * np.exp(-(far / (reach * .6)) ** 2) + 1e-9 * same + 1e-15
        out[some] = (values[pick][at] * w[..., None]).sum(1) / w.sum(1, keepdims=True)
    return out


def wires(whole):
    """For each point how thick the wire is that it lies on: under 0 for one that may be let go from afar, over 0 for one that must be seen, 0 on a body."""
    r = np.zeros(len(whole.pos))
    for i, q in enumerate(whole.pieces):
        of = np.flatnonzero(whole.own == i)
        if not q.wire.any():
            continue
        if q.src:
            tree = cKDTree(q.pos)
            some = np.linspace(0, len(q.pos) - 1, 200).astype(int)
            r[of] = np.median([max(-(q.nrm[k] @ (q.pos[j] - q.pos[k])) for j in tree.query_ball_point(q.pos[k], .0045)) for k in some]) / 2 * q.wire
        else:
            r[of] = q.aux * q.wire
    return r


def bytes_of(v):
    return np.clip(np.round(np.asarray(v) * 255), 0, 255).astype(np.uint8)


def shelved(blob, picture):
    """A page's bytes deflated, each row as what it differs by from the one above it (src/render/mountPages.ts reads them so too)."""
    rows = picture.reshape(len(picture), -1)
    rows = np.concatenate([rows[:1], rows[1:] - rows[:-1]])
    data = zlib.compress(rows.tobytes(), 9)[2:-4]
    assert not s7m.TOKEN.search(data), 'the page spells a token (s7m.py unspelt): compress it otherwise'
    return dict(at=blob.add(np.frombuffer(data, np.uint8)), bytes=len(data), size=len(picture), channels=picture.shape[2])


def halved(picture):
    h, w = picture.shape[:2]
    return picture.reshape(h // 2, 2, w // 2, 2, -1).mean((1, 3))


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('--quick', action='store_true')
    ap.add_argument('--out', default=OUT)
    a = ap.parse_args()
    begun = time.time()
    said = lambda text: print(f'{time.time() - begun:6.1f}s  {text}', flush=True)  # noqa: E731
    size = 1024 if a.quick else 2048
    source.fetch()
    parts = source.pieces()
    body, glasses = shapes.assembled(parts)
    whole = pg.Whole(body)
    cuv = pg.laid(whole, BOOST, 5 / 1024)
    p = pg.Page(whole, cuv, size)
    said(f'{len(whole.tris)} triangles of metal on a page {p.mask.mean() * 100:.0f} % full, a texel {np.median(p.texel) * SCALE * 1000:.2f} mm')
    three = lit(whole, cuv, 512 if a.quick else 1024)
    uv = np.stack([(p.at[1] + .5) / size, (p.at[0] + .5) / size], 1)
    here = [pg.looked_up(v, uv)[:, 0] for v in three]
    said('lit')
    Image.MAX_IMAGE_PIXELS = None
    pictures = {k: np.asarray(Image.open(os.path.join(source.WORK, k + '.jpg')).convert('RGB').resize((2048, 2048), Image.BOX)).astype(np.float32) / 255 for k in ('diff', 'arm', 'nor')}
    s = skin.paint(p, pictures, here)
    said('painted')

    colour = np.concatenate([s['colour'], s['rough'][:, None]], 1)
    form = np.concatenate([s['normal'] * .5 + .5, s['metal'][:, None]], 1)
    glow = halved(p.filled(s['glow'][:, None])) if len(three[0]) * 2 == size else p.filled(s['glow'][:, None])
    lights = np.stack([three[0], three[1], np.sqrt(np.clip(three[2], 0, 1))], 2)  # (what is thrown on, as its root: most of it is faint)
    lights = np.concatenate([lights, glow.reshape(glow.shape[0], glow.shape[1], -1)[..., :1]], 2)
    pages = {'colour': bytes_of(p.filled(colour)), 'form': bytes_of(p.filled(form)), 'light': bytes_of(lights)}

    point, at, tris = pg.welded(whole, cuv)
    every = np.concatenate([colour, s['normal'], s['metal'][:, None], np.stack([here[0], here[1], np.sqrt(np.clip(here[2], 0, 1)), s['glow']], 1)], 1)
    far = afar(whole, point, p, every)
    far[:, 4:7] = pg.unit(far[:, 4:7] + whole.nrm[point] * .15) * .5 + .5
    wire = wires(whole) * SCALE
    said('seen from afar')

    blob = s7m.Blob()
    group = np.array([q.group for q in body])[whole.of]
    meta = dict(id='lantern', scale=SCALE, parts=[], glass=[], pages={}, wick=[0, float(framed([0, WICK_TOP, 0])[1]), 0],
                chimney=float(framed([0, .1251 + shapes.RAISE, 0])[1]), font=dict(foot=float(framed([0, shapes.BAND[0], 0])[1]), head=float(framed([0, shapes.BAND[1], 0])[1]), radius=shapes.FONT * SCALE, swell=shapes.SWELL * SCALE),
                shutter=dict(low=float(framed([0, shapes.SHUTTER['low'], 0])[1]), high=float(framed([0, shapes.SHUTTER['high'], 0])[1])), near=light.NEAR * SCALE,
                source="Poly Haven, 'Lantern 01' by Rajil Jose Macatangay, CC0 1.0, reworked by tools/lantern (public/lantern/CREDITS.md)")
    for name, groups in (('metal', ('body', 'wick')), ('chain', ('chain',)), ('shutter', ('shutter',))):
        t = tris[np.isin(group, groups)]
        used, local = np.unique(t, return_inverse=True)
        k = point[used]
        where = whole.pos[k] * SCALE if name == 'shutter' else framed(whole.pos[k])  # (the drum's own foot at its origin: the game lets it down)
        assert len(used) < 65536
        meta['parts'].append(dict(name=name, verts=len(used), tris=len(t), pos=blob.add(where.astype('<f4')), nrm=blob.add(np.round(np.concatenate([whole.nrm[k], np.zeros((len(k), 1))], 1) * 32767).astype('<i2')),
                                  uv=blob.add(np.round(np.stack([at[used, 0], at[used, 1]], 1) * 65535).astype('<u2')), wire=blob.add(wire[k].astype('<f4')),
                                  colour=blob.add(bytes_of(far[used, 0:4])), form=blob.add(bytes_of(far[used, 4:8])), light=blob.add(bytes_of(far[used, 8:12])), idx=blob.add(local.reshape(-1, 3).astype('<u2'))))
        said(f'{name}: {len(used)} points, {len(t)} triangles')
    for g in glasses:
        where = framed(g.pos)
        meta['glass'].append(dict(name=g.name, verts=len(where), tris=len(g.tris), pos=blob.add(where.astype('<f4')), nrm=blob.add(np.round(np.concatenate([g.nrm, np.zeros((len(where), 1))], 1) * 32767).astype('<i2')), idx=blob.add(g.tris.astype('<u2'))))
    for name, picture in pages.items():
        meta['pages'][name] = shelved(blob, picture)
        said(f"{name}: {meta['pages'][name]['size']} square, {meta['pages'][name]['bytes'] / 1e6:.2f} MB")
        Image.fromarray(picture[..., :3]).save(os.path.join(WORK, f'{name}.png'))
        Image.fromarray(picture[..., 3]).save(os.path.join(WORK, f'{name}_a.png'))
    np.savez(os.path.join(WORK, 'preview.npz'), pos=whole.pos, nrm=whole.nrm, tris=whole.tris, cuv=cuv, group=group)
    data = s7m.pack(meta, blob)
    os.makedirs(os.path.dirname(os.path.abspath(a.out)), exist_ok=True)
    open(a.out, 'wb').write(data)
    said(f'{a.out}: {len(data) / 1e6:.2f} MB')
    print(json.dumps({k: v for k, v in meta.items() if k not in ('parts', 'glass', 'pages')}))


if __name__ == '__main__':
    main()
