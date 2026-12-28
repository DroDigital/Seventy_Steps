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

import paint  # noqa: E402
import repaint  # noqa: E402
import s7m  # noqa: E402
import wear_bodies  # noqa: E402
import wear_paint  # noqa: E402
from wear_anew import Anew  # noqa: E402
from wear_file import morphs_of, written  # noqa: E402
from wear_fit import Worn, seen_as  # noqa: E402
from wear_kept import Kept  # noqa: E402
from wear_lit import alight  # noqa: E402
from wear_match import Match  # noqa: E402
from wear_sheet import FULL, Sheet, beside, laid_out, original, rooms, shipped, shrunk, under  # noqa: E402

PIXEL = (0.0072, 0.034, 0.072)  # metres a pixel of the game covers at its sharpest, 960 by 540, where each level is seen from the nearest: 3 m, 14 m and 30 m
LEAST = 0.4  # of a pixel: under this a sliver of an island is let go,
FILLED = 2.5  # and under so many texels: the generator fills its texture some way past its islands' edges
PASSES = (3, 3, 2)  # how often each level is cut, finer where it showed
STAND_IN = 256  # the side of the page a model keeps for the moment before its pictures are in
RICHER = 1.25  # an original that is not the body's chief one is given so many times its texels to the metre at the most: more is never seen beside it
SEEN = 300  # (but this many wherever it has them, two to a pixel of the game from 3 m: a giant's face and hands are looked at from near)
DENSEST = 1100  # and none of a body of several more than so many (eight to a pixel of the game from 3 m), if that leaves it no more than
WORTH = 0.6  # so much of its side: a leg made alone has a whole picture to itself, on a beast as high as a knee


def level(meta, blob, k, shift):
    """A level of detail as shipped (repaint.level reads the first alone)."""
    return repaint.level({**meta, 'lods': [meta['lods'][k]]}, blob, shift)


def spread(lod, uv):
    """How much of a page a level's triangles take, and how much of the body: areas."""
    p, t = lod['pos'][lod['tris']], uv[lod['tris']]
    e, f = t[:, 1] - t[:, 0], t[:, 2] - t[:, 0]
    return 0.5 * np.abs(e[:, 0] * f[:, 1] - e[:, 1] * f[:, 0]), 0.5 * np.linalg.norm(np.cross(p[:, 1] - p[:, 0], p[:, 2] - p[:, 0]), axis=1)


def dense(pos, at):
    """The texels a body has to the metre, in the mean: `pos` (T, 3, 3) where its triangles' corners are, `at` (T, 3, 2) where on the sheet."""
    e, f = at[:, 1] - at[:, 0], at[:, 2] - at[:, 0]
    large = np.linalg.norm(np.cross(pos[:, 1] - pos[:, 0], pos[:, 2] - pos[:, 0]), axis=1)
    return float(np.sqrt(np.abs(e[:, 0] * f[:, 1] - e[:, 1] * f[:, 0]).sum() / large.sum()))


def sheet_of(body, worn, anew=None, below=None):
    """The originals the body wears, each at the grain the chief one has or as fine as can be seen, or its own if that is coarser: the sheet, and which piece
    of it each source is. `anew`: the picture of what is laid anew, the last piece of it. `below`: the height to be left under them, for a width."""
    sources = body.laid.sources
    area = 0.5 * np.linalg.norm(np.cross(worn.pos[:, 1] - worn.pos[:, 0], worn.pos[:, 2] - worn.pos[:, 0]), axis=1)
    much = np.bincount(np.maximum(worn.source, 0), area * ((worn.source >= 0) & ~worn.apart), minlength=len(sources))
    names = [n for n in dict.fromkeys(s.sheet for s in sources) if sum(much[k] for k, s in enumerate(sources) if s.sheet == n) > 0]
    per = {}  # how much of its picture's side each has to the metre, in the mean over all that is cut from it
    for n in names:
        of = [k for k, s in enumerate(sources) if s.sheet == n]
        per[n] = sum(much[k] * sources[k].per for k in of) / sum(much[k] for k in of)
    chief = max(names, key=lambda n: sum(much[k] for k, s in enumerate(sources) if s.sheet == n)) if names else None

    def enough(n):
        """The side of the picture an original is given."""
        most = min(per[chief] * FULL, DENSEST) if DENSEST < per[chief] * FULL * WORTH and len(names) > 1 else per[chief] * FULL
        share = min((most if n == chief else max(most * RICHER, SEEN)) / (per[n] * FULL), 1.0)
        return FULL if n == chief and share > WORTH else int(np.clip(np.ceil(FULL * share / 64) * 64, 128, FULL))
    side = {n: body.sides.get(n) or enough(n) for n in names}
    while (laid := laid_out([(side[n], side[n]) for n in names], anew and anew.wide_as, below)) is None:  # (more than one sheet holds: the finest of it a little coarser)
        finest = 0.97 * max([per[n] * side[n] for n in names] + ([anew.per] if anew else []))
        side = {n: int(np.floor(v * 0.94 / 64) * 64) if per[n] * v > finest else v for n, v in side.items()}
        if anew and anew.per > finest:
            anew.per *= 0.94
    at, size, free = laid
    pieces = [{'texture': shipped(n, side[n]), 'at': list(a), 'size': [side[n], side[n]]} for n, a in zip(names, at)]
    if anew:
        anew.drawn(free)
        pieces.append({'texture': anew.texture, 'at': list(at[-1]), 'size': list(anew.size)})
    return Sheet(size, pieces), np.array([names.index(s.sheet) if s.sheet in names else 0 for s in sources])


def placed(worn, sheet, piece, anew):
    """Each level's corners on the sheet, in texels right and down: those of the originals, and of what is laid anew."""
    places = []
    for i, w in enumerate(worn):
        at = np.zeros((len(w.tri), 3, 2))
        for k in range(len(sheet.pieces)):
            on = (w.source >= 0) & ~w.apart & (piece[np.maximum(w.source, 0)] == k)
            at[on] = sheet.texels(k, w.uv[on])
        if anew:
            at[w.apart] = anew.places[i] + sheet.pieces[-1]['at']
        places.append(at)
    return places


class CodeMade:
    """What of a body the repository's code made, painted at a finer grain than its page had: its patches, to be laid where the originals leave room, or
    beside them. `sizes`: theirs."""

    def __init__(self, mod, sk, meta, lods, worn, skins):
        page = meta['pages'][0]['size']
        grain = min(4 * page, FULL)
        self.mod, self.own, self.skins = mod, [np.flatnonzero(w.source < 0) for w in worn], skins
        self.old = [np.stack([w.old[o][..., 0], 1.0 - w.old[o][..., 1]], -1) * grain for w, o in zip(worn, self.own)]
        self.every = {k: np.concatenate([l[k][l['tris'][w.tri[o]]] for l, w, o in zip(lods, worn, self.own)]) for k in (*wear_paint.ASKED, *getattr(mod, 'ASKS', ()))}
        self.every['was'] = np.concatenate([w.old[o] for w, o in zip(worn, self.own)])
        self.patches, self.inks, self.on = wear_paint.painted(mod, sk, lods[0], self.every, np.concatenate(self.old), (grain, grain), skins)
        self.sizes = [(w, h) for _, _, w, h in self.patches]

    def room(self, sheet, worn, places):
        """Where on the sheet they lie, which is made larger if it must be; None if there is no room."""
        used = np.zeros((sheet.size[1], sheet.size[0]), bool)
        for w, at in zip(worn, places):
            used |= wear_paint.covered(at[w.source >= 0], sheet.size)
        spots = rooms(used, self.sizes)
        if spots is None:
            found = beside(sheet.size, self.sizes)
            if not found:
                return None
            spots, sheet.size = found
        return spots

    def lay(self, meta, blob, worn, places, sheet, spots):
        """Their colours brought to the originals' (wear_match.py; a painter that says `MATCHED` has done that itself), and they and the corners that are
        on them laid at `spots`."""
        old = np.concatenate(self.old)
        for skin in [] if getattr(self.mod, 'MATCHED', False) else self.skins:
            match = Match(meta, blob, skin, worn[0], places[0], sheet.composed(skin))
            for k, (x, y, _, _) in enumerate(self.patches):
                mine = self.on == k
                self.inks[k][skin] = match.brought(self.inks[k][skin], old[mine] - [x, y], self.every['pos'][mine].mean(1))
        for spot, ink in zip(spots, self.inks):
            sheet.patch(spot, ink)
        by = np.array([(sx - x, sy - y) for (sx, sy), (x, y, _, _) in zip(spots, self.patches)], float)[self.on]
        first = 0
        for o, at, was in zip(self.own, places, self.old):
            at[o] = was + by[first:first + len(o), None]
            first += len(o)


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


def fitted(name, meta, blob, body, skins, shift, mod=None, sk=None, pixels=PIXEL, lods=None, was=False):
    """A model wearing its originals (`body`: wear_bodies.Body): (its meta, its blob, what there is to say of it). `mod`, `sk`: the creature's module and
    skeleton, whose painter paints what is none of the generator's; none for a model all of which is. `pixels`: as PIXEL says. `lods`: its levels, where
    they are at hand with more to them than the file keeps. `was`: the file also says where each vertex lay on the page it was painted on."""
    sources = body.laid.sources
    lods = lods or [level(meta, blob, k, shift) for k in range(len(meta['lods']))]
    box = [v - shift[i % 3] for i, v in enumerate(meta['box'])]
    fill, worn, own = FILLED / FULL / body.laid.finest, [], {s.sheet: original(s.sheet) for s in sources}
    for lod, pixel, passes in zip(lods, pixels, PASSES):
        tex = {s.sheet: seen_as(own[s.sheet], pixel * s.per * FULL) for s in sources}
        worn.append(Worn(lod, body.laid, [tex[s.sheet] for s in sources], [own[s.sheet] for s in sources], max(fill, LEAST * pixel), passes, box, pixel, [k for k, s in enumerate(sources) if s.sheet in body.anew]))

    anew = Anew(name, body.laid, worn, pixels[0]) if any(w.apart.any() for w in worn) else None
    made = CodeMade(mod, sk, meta, lods, worn, skins) if mod and any((w.source < 0).any() for w in worn) else None
    sheet, piece = sheet_of(body, worn[0], anew)
    places = placed(worn, sheet, piece, anew)
    if made and (spots := made.room(sheet, worn, places)) is None:
        sheet, piece = sheet_of(body, worn[0], anew, under(made.sizes))
        places = placed(worn, sheet, piece, anew)
        spots = made.room(sheet, worn, places)
    metre = dense(worn[0].pos, places[0])
    if made:
        made.lay(meta, blob, worn, places, sheet, spots)
    if mod:
        alight(mod, sk, meta, blob, lods, worn, places, sheet, skins, meta['height'])
    assert mod or not any((w.source < 0).any() for w in worn), f'{name}: some of it is none of its original\'s, and nothing is said to paint it'

    levels = [w.vertices(sheet.uv(at), morphs_of(meta, blob, k), box, was) for k, (w, at) in enumerate(zip(worn, places))]
    whole = {s: sheet.composed(s) for s in skins}
    page = meta['pages'][0]['size']
    there, here = spread(lods[0], lods[0]['uv'])
    old = float(np.sqrt(there.sum() / here.sum())) * page  # texels its page had to the metre: what goes texel by texel in the game (a death, the grit) keeps that grain
    meta, blob = written(meta, blob, levels, shift, sheet, {s: stand_in(whole[s]) for s in skins})
    meta['sheet']['grain'] = [int(round(v * old / metre)) for v in sheet.size]
    say = lambda k: '/'.join(str(n) for n in k)  # noqa: E731
    lost = sorted({s.sheet for s in sources} - {sources[k].sheet for w in worn for k in np.unique(w.source[w.source >= 0])})
    return meta, blob, levels, whole, (
        f'{", ".join(p["texture"] for p in sheet.pieces)} on {say(sheet.size)}, {len(sheet.patches)} patches, {len(sheet.glows)} glows; triangles {say(len(l["tris"]) for l in lods)} -> '
        f'{say(len(m["tris"]) for m, _ in levels)}, {np.mean(worn[0].source < 0) * 100:.1f}% of them code\'s; colours off {worn[0].off:.3f}; {metre:.0f} texels to the metre '
        f'(were {old:.0f})' + (f'; {np.mean(worn[0].apart) * 100:.0f}% of them laid anew, {anew.per:.0f} to the metre' if anew else '')
        + (f'; NOT FOUND ON IT: {", ".join(lost)}' if lost else ''))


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
