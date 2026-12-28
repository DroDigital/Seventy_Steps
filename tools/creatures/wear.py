"""
A creature given the textures the generator made for it, as they were made (the author, 2026-12-27: "Please apply the original Tripo textures to all in-game
enemies without baking them. Instead, apply minor optimizations only where necessary, as the in-game retro filter will handle the remaining stylistic
processing"; docs/CREATURE_MODELS.md §6):

    python3 -I tools/creatures/wear.py <id> [<id> ...] [--from <dir>] [--out <dir>]

It takes the model build.py wrote (public/creatures/models, or `--from`) and leaves its shape, bones, weights, clips and self-hit record as they are. What it
changes is where its triangles lie: not on a page baked for the mesh, but on the generator's own unwrap, so that the original picture is worn texel for
texel. The mesh is cut along the edges of that unwrap's islands and each corner placed where it lies on the original (wear_fit.py), whose dense body each
creature lays as it did when it was built (wear_bodies.py). The pictures go to public/creatures/textures, untouched; the model keeps a small page of the same
layout for the moment before they are in, and patches of what is not the generator's (wear_paint.py, wear_sheet.py).
"""

from __future__ import annotations

import argparse
import hashlib
import importlib.util
import os
import sys
import time

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path[:0] = [HERE, os.path.join(HERE, 'creatures')]

import bpy  # noqa: E402,F401  (several creatures' modules cut and close their pieces with its mathutils)
import numpy as np  # noqa: E402
from PIL import Image  # noqa: E402
from scipy.ndimage import binary_fill_holes, label, maximum_filter  # noqa: E402

import paint  # noqa: E402
import repaint  # noqa: E402
import s7m  # noqa: E402
import wear_bodies  # noqa: E402
import wear_paint  # noqa: E402
from wear_file import morphs_of, written  # noqa: E402
from wear_fit import Worn, seen_as  # noqa: E402
from wear_kept import Kept  # noqa: E402
from wear_match import Match  # noqa: E402
from wear_sheet import FULL, Sheet, laid_out, original, rooms, rows, shipped, shrunk  # noqa: E402

PIXEL = (0.0072, 0.034, 0.072)  # metres a pixel of the game covers at its sharpest, 960 by 540, where each level is seen from the nearest: 3 m, 14 m and 30 m
LEAST = 0.4  # of a pixel: under this a sliver of an island is let go,
FILLED = 2.5  # and under so many texels: the generator fills its texture some way past its islands' edges
PASSES = (3, 3, 2)  # how often each level is cut, finer where it showed
STAND_IN = 256  # the side of the page a model keeps for the moment before its pictures are in
FAINT = (0.35, 0.60)  # how brightly a place must be lit of itself to take its painter's colour: under the first it keeps the original's, lit
RICHER = 1.25  # an original that is not the body's chief one is given so many times its texels to the metre at the most: more is never seen


def level(meta, blob, k, shift):
    """A level of detail as shipped (repaint.level reads the first alone)."""
    return repaint.level({**meta, 'lods': [meta['lods'][k]]}, blob, shift)


def spread(lod, uv):
    """How much of a page a level's triangles take, and how much of the body: areas."""
    p, t = lod['pos'][lod['tris']], uv[lod['tris']]
    e, f = t[:, 1] - t[:, 0], t[:, 2] - t[:, 0]
    return 0.5 * np.abs(e[:, 0] * f[:, 1] - e[:, 1] * f[:, 0]), 0.5 * np.linalg.norm(np.cross(p[:, 1] - p[:, 0], p[:, 2] - p[:, 0]), axis=1)


def sheet_of(body, worn):
    """The originals the body wears, each at the grain the chief one has, or its own if that is coarser: the sheet, and which piece of it each source is."""
    sources = body.laid.sources
    area = 0.5 * np.linalg.norm(np.cross(worn.pos[:, 1] - worn.pos[:, 0], worn.pos[:, 2] - worn.pos[:, 0]), axis=1)
    much = np.bincount(np.maximum(worn.source, 0), area * (worn.source >= 0), minlength=len(sources))
    names = [n for n in dict.fromkeys(s.sheet for s in sources) if sum(much[k] for k, s in enumerate(sources) if s.sheet == n) > 0]
    per = {n: max(s.per for k, s in enumerate(sources) if s.sheet == n and much[k] > 0) for n in names}
    chief = max(names, key=lambda n: sum(much[k] for k, s in enumerate(sources) if s.sheet == n))
    side = {n: body.sides.get(n, FULL if n == chief else int(np.clip(np.ceil(FULL * RICHER * min(per[chief] / per[n], 1.0) / 64) * 64, 128, FULL))) for n in names}
    at, size = laid_out([(side[n], side[n]) for n in names])
    sheet = Sheet(size, [{'texture': shipped(n, side[n]), 'at': list(a), 'size': [side[n], side[n]]} for n, a in zip(names, at)])
    return sheet, np.array([names.index(s.sheet) if s.sheet in names else 0 for s in sources]), per[chief] * FULL


def code_made(mod, sk, meta, blob, lods, worn, places, sheet, skins):
    """What the repository's code made, painted at a finer grain than its page had, its colours brought to the originals' (wear_match.py), and laid where
    those leave room, or below them."""
    page = meta['pages'][0]['size']
    grain = min(4 * page, FULL)
    own = [np.flatnonzero(w.source < 0) for w in worn]
    if not any(len(o) for o in own):
        return
    old = [np.stack([w.old[o][..., 0], 1.0 - w.old[o][..., 1]], -1) * grain for w, o in zip(worn, own)]
    every = {k: np.concatenate([l[k][l['tris'][w.tri[o]]] for l, w, o in zip(lods, worn, own)]) for k in ('pos', 'nrm', 'ao', 'bi', 'bw', 'part')}
    every['was'] = np.concatenate([w.old[o] for w, o in zip(worn, own)])
    patches, inks, on = wear_paint.painted(mod, sk, lods[0], every, np.concatenate(old), (grain, grain), skins)
    for skin in skins:
        match = Match(meta, blob, skin, worn[0], places[0], sheet.composed(skin))
        for k, (x, y, _, _) in enumerate(patches):
            mine = on == k
            inks[k][skin] = match.brought(inks[k][skin], np.concatenate(old)[mine] - [x, y], every['pos'][mine].mean(1))
    sizes = [(w, h) for _, _, w, h in patches]
    used = np.zeros((sheet.size[1], sheet.size[0]), bool)
    for w, at in zip(worn, places):
        used |= wear_paint.covered(at[w.source >= 0], sheet.size)
    spots = rooms(used, sizes)
    if spots is None:
        low, tall = rows(sizes, sheet.size[0])
        spots = [(x, y + sheet.size[1]) for x, y in low]
        sheet.size = (sheet.size[0], sheet.size[1] + tall + -tall % 4)
    for spot, ink in zip(spots, inks):
        sheet.patch(spot, ink)
    by = np.array([(sx - x, sy - y) for (sx, sy), (x, y, _, _) in zip(spots, patches)], float)[on]
    first = 0
    for o, at, was in zip(own, places, old):
        at[o] = was + by[first:first + len(o), None]
        first += len(o)


def whole_marks(shows):
    """Lit marks with the small holes in them (a pupil, the dark in a rune's loop), which are the mark's too: none is larger than what is lit about it."""
    holes, count = label(binary_fill_holes(shows) & ~shows)
    if not count:
        return shows
    lit, _ = label(shows, np.ones((3, 3)))
    about = np.bincount(lit.ravel())
    about[0] = 0
    ring = maximum_filter(lit, 3)
    size, near = np.bincount(holes.ravel()), np.zeros(count + 1, int)
    np.maximum.at(near, holes.ravel(), about[ring.ravel()])
    small = size <= near
    small[0] = False
    return shows | small[holes]


def alight(mod, sk, meta, blob, lods, worn, places, sheet, skins):
    """What is lit of itself on the generator's part of the body: the shipped page says where anything is, the painter paints it at the sheet's grain, and
    what it lights is laid over the original: an eye or a flame in the painter's own colour, a face that is only faintly pale in the original's."""
    w = worn[0]
    for skin in skins:
        some = np.flatnonzero(wear_paint.lit(meta, blob, lods[0], skin)[w.tri] & (w.source >= 0))
        if not len(some):
            continue
        l, share = lods[0], w.share[some]
        of = l['tris'][w.tri[some]]
        heavy = share.argmax(2)  # (a corner between others takes the bones of the one it is nearest)
        nearest = np.take_along_axis(of, heavy, 1)
        corners = {'pos': w.pos[some], 'nrm': w.nrm[some], 'ao': np.einsum('tcv,tv->tc', share, l['ao'][of]), 'was': w.old[some], **{k: l[k][nearest] for k in ('bi', 'bw', 'part')}}
        patches, inks, _ = wear_paint.painted(mod, sk, l, corners, places[0][some], sheet.size, [skin])
        under = sheet.composed(skin)
        for (x, y, pw, ph), ink in zip(patches, inks):
            shows = whole_marks(ink[skin][..., 3] > 5)
            for bx, by, bw, bh in wear_paint.boxes(shows, 2) if shows.any() else []:
                here = (slice(by, by + bh), slice(bx, bx + bw))
                there = under[y + by:y + by + bh, x + bx:x + bx + bw]
                mine = ink[skin][here]
                k = np.clip((mine[..., 3:] / 255.0 - FAINT[0]) / (FAINT[1] - FAINT[0]), 0.0, 1.0)
                laid = np.concatenate([np.round(there[..., :3] * (1.0 - k) + mine[..., :3] * k).astype(np.uint8), mine[..., 3:]], -1)
                sheet.patches.append({'at': [x + bx, y + by], 'rgba': np.where(shows[here][..., None], laid, there), **({'skins': [skin]} if len(skins) > 1 else {})})


def stand_in(whole):
    """The small page of the same layout: (palette, texels)."""
    small = [np.asarray(Image.fromarray(c).resize((STAND_IN, STAND_IN), Image.BOX), float) / 255 for c in (whole[..., :3], whole[..., 3])]
    return paint.to_palette(*small, colours=repaint.COLOURS)


def matter(lod, whole):
    """The colour the body is made of as the sheet has it, meaned over what a triangle has on it (paint.matter)."""
    area, small = spread(lod, lod['uv'])[1], shrunk(whole, 8)
    mid, (h, w) = lod['uv'][lod['tris']].mean(1), small.shape[:2]
    rgb = small[np.clip(((1 - mid[:, 1]) * h).astype(int), 0, h - 1), np.clip((mid[:, 0] * w).astype(int), 0, w - 1), :3] / 255.0
    order = np.argsort(rgb @ [0.299, 0.587, 0.114])
    middle = order[len(order) // 4: len(order) * 3 // 4]
    return [round(float(v), 3) for v in (rgb[middle] * area[middle, None]).sum(0) / area[middle].sum()]


def fitted(name, meta, blob, body, skins, shift, mod=None, sk=None):
    """A model wearing its originals (`body`: wear_bodies.Body): (its meta, its blob, what there is to say of it). `mod`, `sk`: the creature's module and
    skeleton, whose painter paints what is none of the generator's; none for a model all of which is."""
    sources = body.laid.sources
    lods = [level(meta, blob, k, shift) for k in range(len(meta['lods']))]
    fill, worn = FILLED / FULL / body.laid.finest, []
    for lod, pixel, passes in zip(lods, PIXEL, PASSES):
        tex = {s.sheet: seen_as(original(s.sheet), pixel * s.per * FULL) for s in sources}
        worn.append(Worn(lod, body.laid, [tex[s.sheet] for s in sources], max(fill, LEAST * pixel), passes, pixel))

    sheet, piece, metre = sheet_of(body, worn[0])
    places = []  # each level's corners, in texels of the sheet right and down
    for w in worn:
        at = np.zeros((len(w.tri), 3, 2))
        for k in range(len(sheet.pieces)):
            on = (w.source >= 0) & (piece[np.maximum(w.source, 0)] == k)
            at[on] = sheet.texels(k, w.uv[on])
        places.append(at)
    if mod:
        code_made(mod, sk, meta, blob, lods, worn, places, sheet, skins)
        alight(mod, sk, meta, blob, lods, worn, places, sheet, skins)
    assert mod or not any((w.source < 0).any() for w in worn), f'{name}: some of it is none of its original\'s, and nothing is said to paint it'

    box = [v - shift[i % 3] for i, v in enumerate(meta['box'])]
    made = [w.vertices(sheet.uv(at), morphs_of(meta, blob, k), box) for k, (w, at) in enumerate(zip(worn, places))]
    whole = {s: sheet.composed(s) for s in skins}
    page = meta['pages'][0]['size']
    there, here = spread(lods[0], lods[0]['uv'])
    old = float(np.sqrt(there.sum() / here.sum())) * page  # texels its page had to the metre: what goes texel by texel in the game (a death, the grit) keeps that grain
    meta, blob = written(meta, blob, made, shift, sheet, {s: stand_in(whole[s]) for s in skins})
    meta['sheet']['grain'] = [int(round(v * old / metre)) for v in sheet.size]
    say = lambda k: '/'.join(str(n) for n in k)  # noqa: E731
    lost = sorted({s.sheet for s in sources} - {sources[k].sheet for w in worn for k in np.unique(w.source[w.source >= 0])})
    return meta, blob, made, whole, (
        f'{", ".join(p["texture"] for p in sheet.pieces)} on {say(sheet.size)}, {len(sheet.patches)} patches; triangles {say(len(l["tris"]) for l in lods)} -> '
        f'{say(len(m["tris"]) for m, _ in made)}, {np.mean(worn[0].source < 0) * 100:.1f}% of them code\'s; colours off {worn[0].off:.3f}; {metre:.0f} texels to the metre '
        f'(were {old:.0f})' + (f'; NOT FOUND ON IT: {", ".join(lost)}' if lost else ''))


def last_build(name, meta, blob, shift):
    """What build.py leaves of a creature's last build beside its originals, read back from the model where it is not here: some painters ask it."""
    path = os.path.join(HERE, 'build', name, 'mesh.npz')
    if os.path.exists(path):
        return
    os.makedirs(os.path.dirname(path), exist_ok=True)
    lods = [level(meta, blob, k, shift) for k in range(len(meta['lods']))]
    np.savez(path, **{f'{k}{i}': v for i, lod in enumerate(lods) for k, v in lod.items()}, levels=len(lods))


def wear(name, source=None, out=None):
    began = time.time()
    was = open(os.path.join(source or repaint.MODELS, f'{name}.s7m'), 'rb').read()
    meta, blob = s7m.unpack(was)
    if 'sheet' in meta:
        raise SystemExit(f'{name}: it wears its originals already: give the model build.py wrote (--from)')
    kept = importlib.util.find_spec(f'{name}_wear') and getattr(importlib.import_module(f'{name}_wear'), 'KEPT', False)
    mod = Kept(name, meta, blob) if kept else importlib.import_module(name)
    sk, skins = None if kept else mod.skeleton(), getattr(mod, 'SKINS', ['base'])
    shift = np.asarray(getattr(mod, 'SHIFT', (0.0, 0.0, 0.0)), float)
    if not kept:
        last_build(name, meta, blob, shift)
    meta, blob, made, whole, said = fitted(name, meta, blob, wear_bodies.of(name, mod, sk), skins, shift, mod, sk)
    meta['matter'] = matter(made[0][0], whole[skins[0]])
    meta['selfHit'] = {**meta['selfHit'], 'digest': hashlib.sha256(blob.bytes()).hexdigest()[:16]}
    now = s7m.pack(meta, blob)
    os.makedirs(out or repaint.MODELS, exist_ok=True)
    with open(os.path.join(out or repaint.MODELS, f'{name}.s7m'), 'wb') as f:
        f.write(now)
    if not out:
        repaint.rehashed(name, was, now)
    print(f'{name}: {said}; {len(was) // 1000} -> {len(now) // 1000} kB; matter {meta["matter"]}; {time.time() - began:.0f} s', flush=True)


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('creatures', nargs='+')
    ap.add_argument('--from', dest='source')
    ap.add_argument('--out')
    a = ap.parse_args()
    for name in a.creatures:
        wear(name, a.source, a.out)


if __name__ == '__main__':
    main()
