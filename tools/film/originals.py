"""
The films' people in the pictures their generator made for them (2027-01-02, asked for: "use the original textures so they look better in the cinematics", and "please check #517 on what you can implement
into the intro or the endings"): 2048 texels wide each, where a page of theirs has 512 and the investigator's 1024. The world's people get them in a pull request of their own, on bodies cut anew along the
seams of the pictures. The films' bodies are the ones all of the films' cloth was cut from and laid on (src/render/film/bodies.ts, public/film/laid): they keep the page they were made with, and the
picture is laid on that, place by place. Both bodies are of one shape to the last point, so each place of the one is a place of the other, and nothing is guessed or painted over.

What comes out is in two files, as the films have it: their page as broad as it was (`<who>.tones.bin`; src/render/film/tones.ts lays it on first of all, and they are dyed, combed and woven on it), and what
the picture has besides, mid grey where that is nothing (`<who>.jpg`; src/render/shaders/playerShade.ts `FIGURE_FINE`). The sum of the two is the picture.

    python3 -I tools/film/originals.py --from <public/people of the dressed people> [--sheet <folder>] [who ...]        (needs numpy, scipy, Pillow; somebody takes half a minute)

`--sheet`: also the whole page, to be looked at. Of those in `OWN` only skin and hair are made finer, on what tools/film/tones.py and then people.py have written for them (`--over`: the folder where that lies; run
those two for them first).
"""

import argparse
import importlib.util
import os
import sys
import time

import numpy as np
from PIL import Image
from scipy import ndimage
from scipy.spatial import cKDTree

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.join(HERE, '..', '..')
OUT = os.path.join(ROOT, 'public/film/people')
WHO = ['investigator', 'peaslee', 'willett', 'gilman', 'carter', 'curtis', 'dyer', 'morgan', 'wilmarth', 'zamacona']

LAID = 4096  # texels: the page the picture is laid on first; a texel of it is smaller than one of the picture wherever it lies
FINE = {'investigator': 3072, 'peaslee': 3072, 'willett': 3072, 'gilman': 3072, 'zamacona': 3072}  # how wide what is kept of it is: theirs whom a lens comes near to
ELSE = 2048  # ...and the others'
CELL = 0.02  # metres
SAME = 0.75  # how nearly two faces that are one look the same way: a lining and the cloth it lines do not

SLIP = {'apart': 0.05, 'off': 0.10, 'most': 1.5e-4, 'edge': 0.006}  # a splinter of a body that reads its colour from elsewhere in the picture, a dark crack beside an eye: what goes on into nothing about it. How
# far two colours are from each other (0..1) where they are no longer one thing, how far off it is all round in the mean, square metres it has at the most, and metres of edge at the least
ALONG = 9  # places along an edge at which both its sides are asked

TWINS = {  # what was painted on one side of a face and is no part of the tale, and has the other side's skin: the middle of it and how far about it, metres, and where the face's middle is
    'gilman': [((0.043, 1.676, 0.085), (0.036, 0.027, 0.05), -0.004)],  # a cheek in blood
}
PALED = {  # what is drawn as it should be, and only red: the middle of it and how far about it
    'gilman': [((0.040, 1.703, 0.085), (0.040, 0.028, 0.05))],  # the eye over that cheek
}
RED = (0.36, 0.52)  # from how red on (red less green, of red) skin is less and less skin...
LIFTED = 0.45  # ...and how much lighter that is under the blood
HEALED = {  # what is made anew in the films, and has the skin of the cheek under it: the same, and how far off that skin is (the investigator's painted eyes: src/render/film/eyes.ts)
    'investigator': [((-0.046, 1.7375, 0.16), (0.040, 0.025, 0.05), (-0.008, -0.044, -0.004)), ((0.032, 1.7385, 0.16), (0.040, 0.025, 0.05), (0.008, -0.044, -0.004))],
}
OWN = {  # of whom the films' body keeps the page it has, and takes from the picture only what is finer than so many metres in their skin and hair. The investigator stays as he is: his picture is the one of all that
    'investigator': 0.0045,  # came out crude, his coat in blots as if it were stained, his belt with a slab of gold on it, his hat's ribbon torn
}
CALM = {  # ...and where even that is not to be had: the middle of a place, how far about it, metres, and the share of it that is taken (the rest is as he was)
    'investigator': [((-0.082, 1.712, 0.065), (0.045, 0.062, 0.085), 0.18), ((0.068, 1.722, 0.065), (0.045, 0.066, 0.085), 0.18)],  # cheekbone and temple, with pale crusts on them
}
BRIM = (0.085, 1.70, 1.757, 0.125, 0.203)  # metres: skin about his eyes that goes with his hat (the brim is modelled onto it): so far aside of the middle, from and to so high, and from and to so far forward
SCARF, FELT = 0.6, 0.22  # as red as this (red less green, of red) nobody's skin is, and as grey as that only the brim over it
EDGE = 0.004  # metres over which it turns into what was there, where skin and hair end
MOST = 0.085  # 0..1: nothing in it is lighter or darker than that beside what lies about it: a pore is, and a crease, and no blot

ROUND = 1.3  # times as far as such a place, as far as it is asked what it goes on into
SOFT = 0.78  # as far out in it as it is wholly the other skin; from there on it turns into what was there
SKIN = {'light': 0.3, 'red': 0.3}  # what is darker than this is hair or a shadow, and redder than this (red less green) blood: neither is asked


def module(name, path):
    spec = importlib.util.spec_from_file_location(name, path)
    its = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(its)
    return its


s7m = module('s7m', os.path.join(ROOT, 'tools/creatures/s7m.py'))
tones = module('tones', os.path.join(HERE, 'tones.py'))


def read(path):
    """A body: what its file says of it, its bytes, its places, its faces, and where its corners are on what it wears (0..1, up)."""
    meta, blob = s7m.unpack(open(path, 'rb').read())
    b, l = bytes(blob), meta['lods'][0]
    its = s7m.lod(meta, b, 0)
    return meta, b, its['pos'], its['tris'], np.frombuffer(b, '<u2', l['verts'] * 2, l['uv']).reshape(-1, 2) / 65535


def picture(folder, meta, b):
    """All a dressed body wears, in one picture, its first row the top one."""
    sheet = meta['sheet']
    whole = Image.new('RGB', tuple(sheet['size']))
    for p in sheet['pieces']:
        its = Image.open(os.path.join(folder, 'textures', p['texture'] + '.jpg')).convert('RGB')
        assert its.size == tuple(p['size']), f'{p["texture"]}: {its.size}, not {p["size"]}'
        whole.paste(its, tuple(p['at']))
    for p in sheet.get('patches', []):
        (w, h), colours = p['size'], np.frombuffer(b, np.uint8, p['colours'] * 4, p['palette']).reshape(-1, 4)
        whole.paste(Image.fromarray(colours[np.frombuffer(b, np.uint8, w * h, p['texels']).reshape(h, w)][..., :3].copy()), tuple(p['at']))
    return np.asarray(whole).astype(np.float32) / 255


def faces_of(pos, tris, cut, cuts):
    """Which face of the one body each face of the other, which was cut out of it, is a piece of; and its corners' shares in that one's."""
    a, u, v = pos[tris[:, 0]], pos[tris[:, 1]] - pos[tris[:, 0]], pos[tris[:, 2]] - pos[tris[:, 0]]
    way = np.cross(u, v)
    twice = np.maximum(np.linalg.norm(way, axis=1), 1e-12)
    way /= twice[:, None]
    uu, uv, vv = (u * u).sum(1), (u * v).sum(1), (v * v).sum(1)
    det = np.maximum(uu * vv - uv * uv, 1e-18)
    corners = pos[tris]
    low, high = np.floor((corners.min(1) - 1e-3) / CELL).astype(int), np.floor((corners.max(1) + 1e-3) / CELL).astype(int)
    cells = {}
    for t in range(len(tris)):
        for x in range(low[t, 0], high[t, 0] + 1):
            for y in range(low[t, 1], high[t, 1] + 1):
                for z in range(low[t, 2], high[t, 2] + 1):
                    cells.setdefault((x, y, z), []).append(t)
    theirs = cut[cuts]
    middle = theirs.mean(1)
    looks = np.cross(theirs[:, 1] - theirs[:, 0], theirs[:, 2] - theirs[:, 0])
    size = np.linalg.norm(looks, axis=1)
    looks /= np.maximum(size, 1e-15)[:, None]
    of, shares, off = np.full(len(cuts), -1), np.zeros((len(cuts), 3, 3)), np.zeros(len(cuts))
    for i, key in enumerate(map(tuple, np.floor(middle / CELL).astype(int))):
        near = cells.get(key)
        if near is None:
            continue
        near = np.array(near)
        if size[i] > 1e-9:
            near = near[way[near] @ looks[i] > SAME]
            if not len(near):
                continue
        d = theirs[i][None] - a[near][:, None]  # face, corner, xyz
        du, dv = np.einsum('fcx,fx->fc', d, u[near]), np.einsum('fcx,fx->fc', d, v[near])
        s = (vv[near][:, None] * du - uv[near][:, None] * dv) / det[near][:, None]
        t = (uu[near][:, None] * dv - uv[near][:, None] * du) / det[near][:, None]
        past = np.maximum(0, -np.minimum(np.minimum(s, t), 1 - s - t)) * np.sqrt(twice[near])[:, None]
        miss = (past + np.abs(np.einsum('fcx,fx->fc', d, way[near]))).max(1)
        k = int(np.argmin(miss))
        of[i], off[i] = near[k], miss[k]
        shares[i] = np.stack([1 - s[k] - t[k], s[k], t[k]], 1)
    return of, shares, off


def slips(page, pos, tris, uv):
    """The splinters of a body that go on into nothing about them, each as its faces, and the places and colours along its edge, as they are on the other side of it."""
    n = page.shape[0]
    weld = np.unique(np.round(pos * 1e5).astype(np.int64), axis=0, return_inverse=True)[1].ravel()
    a, b = uv[tris], np.roll(uv[tris], -1, 1)  # each face's edges, from a to b
    share = ((np.arange(ALONG) + 0.5) / ALONG)[None, None, :, None]
    spots = a[:, :, None] * (1 - share) + b[:, :, None] * share
    inward = uv[tris].mean(1)[:, None, None] - spots
    spots = (spots + inward * np.minimum(1, 1.5 / np.maximum(np.linalg.norm(inward, axis=-1, keepdims=True) * n, 1e-6))) * n - 0.5
    told = np.stack([ndimage.map_coordinates(page[..., k], [spots[..., 1].ravel(), spots[..., 0].ravel()], order=1, mode='nearest') for k in range(3)], -1).reshape(*spots.shape[:3], 3)
    ends = weld[np.stack([tris, np.roll(tris, -1, 1)], -1)]
    edges = {}
    for t, k in np.ndindex(len(tris), 3):
        edges.setdefault((min(ends[t, k]), max(ends[t, k])), []).append((t, k))
    up = np.arange(len(tris))

    def root(x):
        while up[x] != x:
            up[x] = up[up[x]]
            x = up[x]
        return x

    beside = []
    for its in edges.values():
        if len(its) != 2:
            continue
        (t, k), (u, m) = its
        other = told[u, m] if ends[t, k, 0] == ends[u, m, 0] else told[u, m, ::-1]
        off = float(np.abs(told[t, k] - other).mean())
        beside.append((t, k, u, m, off))
        if off < SLIP['apart']:
            up[root(t)] = root(u)
    of = np.array([root(t) for t in range(len(tris))])
    size = np.bincount(of, np.linalg.norm(np.cross(pos[tris[:, 1]] - pos[tris[:, 0]], pos[tris[:, 2]] - pos[tris[:, 0]]), axis=1) / 2, len(tris))
    along, amiss = np.zeros(len(tris)), np.zeros(len(tris))
    rims = {}
    for t, k, u, m, off in beside:
        if of[t] == of[u]:
            continue
        long = float(np.linalg.norm(pos[tris[t, k]] - pos[tris[t, (k + 1) % 3]]))
        for mine, its in ((of[t], (u, m)), (of[u], (t, k))):
            along[mine] += long
            amiss[mine] += long * off
            rims.setdefault(mine, []).append(its)
    for mine, rim in rims.items():
        if size[mine] > SLIP['most'] or along[mine] < SLIP['edge'] or amiss[mine] < SLIP['off'] * along[mine]:
            continue
        places = np.concatenate([pos[tris[t, k]] * (1 - share[0, 0]) + pos[tris[t, (k + 1) % 3]] * share[0, 0] for t, k in rim])
        yield np.where(of == mine)[0], places, np.concatenate([told[t, k] for t, k in rim])


def about(at, rim, its, power=3, near=2e-4):
    """What `its` is at the places `rim` goes on so at the places `at`: smoothly, and as it is where it comes as `near` to them as that."""
    out = np.zeros((len(at), its.shape[1]), np.float32)
    for part in np.array_split(np.arange(len(at)), max(1, len(at) // 4000)):
        share = 1 / np.maximum(np.linalg.norm(at[part][:, None] - rim[None], axis=-1), near) ** power
        out[part] = share @ its / share.sum(1, keepdims=True)
    return out


def grafted(page, at, held, place, source):
    """A place on somebody with the skin from elsewhere on them, `source` of each spot of it, its light and its colour brought to what lies about it."""
    (centre, wide), from_there = place, source
    low, high = np.array(centre) - np.array(wide) * ROUND, np.array(centre) + np.array(wide) * ROUND
    ys, xs = np.where(held & np.all((at > low) & (at < high), -1))
    spots = at[ys, xs]
    off = np.sqrt((((spots - np.array(centre)) / np.array(wide)) ** 2).sum(-1))
    there, was = from_there(spots), page[ys, xs]
    plain = np.ones(len(off), bool)
    for its in (was, there):
        plain &= (its.mean(1) > SKIN['light']) & (its[:, 0] - its[:, 1] < SKIN['red'])
    rim = np.where((off > SOFT) & (off < ROUND) & plain)[0]
    rim = rim[:: max(1, len(rim) // 1500)]
    inside = off < 1
    change = about(spots[inside], spots[rim], (was - there)[rim], 2.5, 3e-3)
    k = np.clip((1 - off[inside]) / (1 - SOFT), 0, 1)[:, None]
    k = k * k * (3 - 2 * k)
    page[ys[inside], xs[inside]] = np.clip((there[inside] + change) * k + was[inside] * (1 - k), 0, 1)


def paled(page, at, held, centre, wide):
    """A place on somebody with the blood taken out of it: as light and dark as it is drawn, and of the colour of their skin."""
    off = np.sqrt((((at - np.array(centre)) / np.array(wide)) ** 2).sum(-1))
    ys, xs = np.where(held & (off < ROUND) & (at[..., 2] > 0))
    was, off = page[ys, xs], off[ys, xs]
    red = (was[:, 0] - was[:, 1]) / np.maximum(was[:, 0], 0.04)
    light = was.mean(1)
    skin = was[(off > 0.9) & (red < RED[0]) & (light > SKIN['light'])].mean(0)
    k = np.clip((red - RED[0]) / (RED[1] - RED[0]), 0, 1) * np.clip((1 - off) / (1 - SOFT), 0, 1)
    its = (light * (1 + LIFTED * k))[:, None] * (skin / skin.mean())
    page[ys, xs] = np.clip(was * (1 - k[:, None]) + its * k[:, None], 0, 1)


def mended(who, page, at, held, whose, pos, tris, uv):
    """The page with its splinters closed, and what is no part of them, or is made anew, painted over with their own skin."""
    closed = 0
    for faces, rim, its in list(slips(page, pos, tris, uv)):
        ys, xs = np.where(np.isin(whose, faces))
        if len(ys):
            page[ys, xs] = about(at[ys, xs], rim, its)
            closed += 1
    for centre, wide in PALED.get(who, []):
        paled(page, at, held, centre, wide)
    places = [(centre, wide, lambda p, middle=middle: np.stack([2 * middle - p[:, 0], p[:, 1], p[:, 2]], 1)) for centre, wide, middle in TWINS.get(who, [])]
    places += [(centre, wide, lambda p, by=by: p + np.array(by, np.float32)) for centre, wide, by in HEALED.get(who, [])]
    for centre, wide, go in places:
        near = held & (np.abs(at[..., 1] - centre[1]) < 0.12) & (at[..., 2] > 0)
        spots, colours = at[near], page[near].copy()
        tree = cKDTree(spots)

        def skin(p):
            far, n = tree.query(go(p), 4, workers=2)
            share = 1 / np.maximum(far, 1e-5) ** 2
            return (colours[n] * (share / share.sum(1, keepdims=True))[..., None]).sum(1)

        grafted(page, at, held, (centre, wide), skin)
    return closed


def laid(who, folder):
    """The picture on the page of the films' body, `LAID` texels wide, its first row the page's foot; where on it anything lies; and what there is to say of it."""
    _, _, pos, tris, uv = read(os.path.join(OUT, f'{who}.s7m'))
    meta, b, cut, cuts, at = read(os.path.join(folder, f'{who}.s7m'))
    its = picture(folder, meta, b)
    of, shares, off = faces_of(pos, tris, cut, cuts)
    known = of >= 0
    there = np.zeros((len(cuts), 3, 2))
    there[known] = np.einsum('tcs,tsx->tcx', shares[known], uv[tris[of[known]]]) * LAID - 0.5
    here = at[cuts] * np.array([its.shape[1], its.shape[0]])
    here = np.stack([here[..., 0] - 0.5, its.shape[0] - here[..., 1] - 0.5], -1)
    spot, held = np.zeros((LAID, LAID, 2), np.float32), np.zeros((LAID, LAID), bool)
    place, whose = np.zeros((LAID, LAID, 3), np.float32), np.full((LAID, LAID), -1, np.int32)
    for t in np.where(known)[0]:
        (x0, y0), (x1, y1), (x2, y2) = there[t]
        area = (x1 - x0) * (y2 - y0) - (x2 - x0) * (y1 - y0)
        if abs(area) < 1e-9:
            continue
        a0, a1 = max(0, int(np.ceil(min(x0, x1, x2) - 1e-3))), min(LAID - 1, int(np.floor(max(x0, x1, x2) + 1e-3)))
        b0, b1 = max(0, int(np.ceil(min(y0, y1, y2) - 1e-3))), min(LAID - 1, int(np.floor(max(y0, y1, y2) + 1e-3)))
        if a1 < a0 or b1 < b0:
            continue
        x, y = np.meshgrid(np.arange(a0, a1 + 1), np.arange(b0, b1 + 1))
        v = ((x - x0) * (y2 - y0) - (x2 - x0) * (y - y0)) / area
        w = ((x1 - x0) * (y - y0) - (x - x0) * (y1 - y0)) / area
        ok = (v >= -1e-3) & (w >= -1e-3) & (v + w <= 1.001)
        if not ok.any():
            continue
        share = np.stack([1 - v[ok] - w[ok], v[ok], w[ok]], 1)
        spot[y[ok], x[ok]] = share @ here[t]
        place[y[ok], x[ok]] = share @ cut[cuts[t]]
        whose[y[ok], x[ok]] = of[t]
        held[y[ok], x[ok]] = True
    page = np.zeros((LAID, LAID, 3), np.float32)
    where = spot[held].T[::-1]
    for k in range(3):
        page[held, k] = ndimage.map_coordinates(its[..., k], where, order=3, mode='nearest')
    del spot
    page = np.clip(page, 0, 1)
    closed = mended(who, page, place, held, whose, pos, tris, uv)
    del place, whose
    near = ndimage.distance_transform_edt(~held, return_distances=False, return_indices=True)
    return page[near[0], near[1]], held, {'lost': int((~known).sum()), 'off': float(off[known].max() * 1000), 'of': len(cuts), 'closed': closed}


def bare(who, meta, b, pos, tris, page, uv):
    """Which faces of somebody are their skin and their hair: what goes with the head, and is no hat and no scarf."""
    l = s7m.lod(meta, b, 0)
    names = [j['name'] if isinstance(j, dict) else j for j in meta['bones']]
    of = {n: np.where(l['bi'] == names.index(n), l['bw'], 0).sum(1) for n in ('head', 'hat')}
    low, high = BRIM[1:3]
    face = (np.abs(pos[:, 0] + 0.007) < BRIM[0]) & (pos[:, 1] > low) & (pos[:, 1] < high) & (pos[:, 2] > BRIM[3]) & (pos[:, 2] < BRIM[4])
    goes = (of['head'] + of['hat'] > 0.5) & ((of['hat'] < 0.5) | face)
    at = uv[tris].mean(1) * page.shape[0] - 0.5
    its = page[np.clip(np.round(at[:, 1]), 0, page.shape[0] - 1).astype(int), np.clip(np.round(at[:, 0]), 0, page.shape[0] - 1).astype(int)]
    red = (its[:, 0] - its[:, 1]) / np.maximum(its[:, 0], 0.04)
    hair = (of['hat'][tris].max(1) < 0.02) & (pos[tris][:, :, 2].max(1) < BRIM[3])
    return goes[tris].all(1) & (red < SCARF) & ((red > FELT) | hair)


def within(at, look, held, skin):
    """How far inside of `skin` each texel of a page lies: 0 at its edge, wherever on the page that is, and 1 from `EDGE` on."""
    ys, xs = np.where(held & ndimage.binary_dilation(skin, iterations=12))
    out = np.zeros(skin.shape, np.float32)
    its = tones.spread(np.repeat(skin[ys, xs][:, None], 3, 1).astype(np.float32), at[ys, xs], look[ys, xs], EDGE / 1.5)[:, 0]
    k = np.clip(2 * its - 1, 0, 1)
    out[ys, xs] = k * k * (3 - 2 * k)
    return out


def over(who, page, size, folder):
    """Somebody of `OWN` as they are (the tones and the finer picture of them in `folder`: tools/film/tones.py and people.py), with what is fine in their skin and hair from `page`; and the page they have, as broad as it is."""
    meta, b, pos, tris, uv = read(os.path.join(OUT, f'{who}.s7m'))
    broad = tones.read(os.path.join(folder, f'{who}.tones.bin'))
    off = np.asarray(Image.open(os.path.join(folder, f'{who}.jpg')).convert('RGB')).astype(np.float32)
    was = read_smoothly(broad, size) + (smaller(off, size) - 128) / 255
    at, look, held = tones.lies(meta, b, size)
    skin = np.zeros((size, size), bool)
    for (x0, y0), (x1, y1), (x2, y2) in (uv[tris[bare(who, meta, b, pos, tris, was, uv)]] * size - 0.5):
        area = (x1 - x0) * (y2 - y0) - (x2 - x0) * (y1 - y0)
        if abs(area) < 1e-9:
            continue
        x, y = np.meshgrid(np.arange(int(min(x0, x1, x2)) - 1, int(max(x0, x1, x2)) + 3), np.arange(int(min(y0, y1, y2)) - 1, int(max(y0, y1, y2)) + 3))
        v, w = ((x - x0) * (y2 - y0) - (x2 - x0) * (y - y0)) / area, ((x1 - x0) * (y - y0) - (x - x0) * (y1 - y0)) / area
        past = 0.75 * (abs(x1 - x0) + abs(y1 - y0) + abs(x2 - x0) + abs(y2 - y0)) / abs(area)
        ok = (v > -past) & (w > -past) & (v + w < 1 + past)
        skin[np.clip(y[ok], 0, size - 1), np.clip(x[ok], 0, size - 1)] = True
    ys, xs = np.where(skin & held)
    its = smaller(page, size)[ys, xs]
    spots, ways = at[ys, xs], look[ys, xs]
    fine = its - tones.spread(its, spots, ways, OWN[who])
    fine = MOST * np.tanh(fine / MOST)
    taken = within(at, look, held, skin)[ys, xs][:, None]
    for centre, wide, share in CALM.get(who, []):
        k = np.clip((1.25 - np.sqrt((((spots - np.array(centre)) / np.array(wide)) ** 2).sum(-1))) / 0.5, 0, 1)
        taken *= (1 - (1 - share) * k * k * (3 - 2 * k))[:, None].astype(np.float32)
    there = tones.spread(was[ys, xs], spots, ways, OWN[who]) + fine
    out = was.copy()
    out[ys, xs] = np.clip(was[ys, xs] * (1 - taken) + there * taken, 0, 1)
    return out, broad, skin


def smaller(x, size):
    """A page brought down to so many texels."""
    times = x.shape[0] // size
    if x.shape[0] == size * times:
        x = x.reshape(size, times, size, times, -1).mean((1, 3), dtype=np.float64) if times > 2 else np.stack([np.asarray(Image.fromarray(x[..., k]).resize((size, size), Image.LANCZOS)) for k in range(x.shape[2])], 2)
        return x.astype(np.float32)
    return np.stack([np.asarray(Image.fromarray(x[..., k]).resize((size, size), Image.LANCZOS)) for k in range(x.shape[2])], 2)


def read_smoothly(rgb, size):
    """A page at so many texels, as a shader reads it between its own."""
    n = rgb.shape[0]
    at = np.clip((np.arange(size) + 0.5) * n / size - 0.5, 0, n - 1)
    low = np.minimum(at.astype(int), n - 2)
    part = (at - low).astype(np.float32)
    rows = rgb[low] * (1 - part)[:, None, None] + rgb[low + 1] * part[:, None, None]
    return rows[:, low] * (1 - part)[None, :, None] + rows[:, low + 1] * part[None, :, None]


def main():
    ask = argparse.ArgumentParser()
    ask.add_argument('who', nargs='*')
    ask.add_argument('--from', dest='folder', required=True)
    ask.add_argument('--sheet')
    ask.add_argument('--to', default=OUT)
    ask.add_argument('--over', default=OUT)
    a = ask.parse_args()
    os.makedirs(a.to, exist_ok=True)
    for who in a.who or WHO:
        began = time.time()
        page, held, said = laid(who, a.folder)
        size = FINE.get(who, ELSE)
        if who in OWN:
            fine, broad, skin = over(who, page, size, a.over)
            its = smaller(skin[..., None].astype(np.float32), broad.shape[0]) > 0.02
            broad = np.where(its, smaller(fine, broad.shape[0]), broad)
        else:
            fine, broad = smaller(page, size), smaller(page, tones.body(who)[0]['pages'][0]['size'])
        tones.write(os.path.join(a.to, f'{who}.tones.bin'), broad)
        broad = tones.read(os.path.join(a.to, f'{who}.tones.bin'))
        off = fine - read_smoothly(broad, size)
        told = np.clip(np.round(off * 255) + 128, 0, 255).astype(np.uint8)
        path = os.path.join(a.to, f'{who}.jpg')
        Image.fromarray(told).save(path, quality=90, subsampling=0, optimize=True)
        if a.sheet:
            os.makedirs(a.sheet, exist_ok=True)
            Image.fromarray((np.clip(read_smoothly(broad, size) + (told.astype(np.float32) - 128) / 255, 0, 1) * 255 + 0.5).astype(np.uint8)).save(os.path.join(a.sheet, f'{who}.png'))
        print(f'{who}: {size} x {size}, {os.path.getsize(path) / 1024:.0f} KB; {said["of"]} faces, {said["lost"]} not found, the worst {said["off"]:.2f} mm off; {said["closed"]} splinters closed; {time.time() - began:.0f} s', flush=True)


if __name__ == '__main__':
    sys.exit(main())
