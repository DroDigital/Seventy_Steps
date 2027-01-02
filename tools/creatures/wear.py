"""
A creature given the textures the generator made for it, as they were made (the author, 2026-12-27: "Please apply the original Tripo textures to all in-game
enemies without baking them. Instead, apply minor optimizations only where necessary, as the in-game retro filter will handle the remaining stylistic
processing"; docs/CREATURE_MODELS.md §6):

    python3 -I tools/creatures/wear.py <id> [<id> ...] [--from <dir>] [--clips] [--out <dir>] [--tidy]

It takes the model build.py wrote (public/creatures/models, or `--from`; it refuses one whose clips are older than the shipped model's, but for `--clips`) and
leaves its shape, bones, clips and self-hit record as they are. `--out`: a try elsewhere, its pictures under `<dir>/textures`; `--tidy`: afterwards
the pictures no shipped model wears are taken away. What it
changes is where its triangles lie: not on a page baked for the mesh, but on the generator's own unwrap, so that the original picture is worn texel for
texel. The mesh is cut along the edges of that unwrap's islands and each corner placed where it lies on the original (wear_fit.py), whose dense body each
creature lays as it did when it was built (wear_bodies.py). The pictures go to public/creatures/textures, untouched; the model keeps a small page of the same
layout for the moment before they are in, and patches of what is not the generator's (wear_paint.py, wear_sheet.py). Last, the skin's weights are spread where
its clips would draw the picture out (wear_ease.py). A creature that was built in code has no
original: its own painter's picture is as fine as one (wear_plain.py).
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
from scipy.ndimage import distance_transform_edt, maximum_filter  # noqa: E402

import last_build  # noqa: E402
import paint  # noqa: E402
import repaint  # noqa: E402
import s7m  # noqa: E402
import wear_bodies  # noqa: E402
import wear_ease  # noqa: E402
import wear_paint  # noqa: E402
import wear_sheet  # noqa: E402
from wear_anew import Anew  # noqa: E402
from wear_cast import outlined  # noqa: E402
from wear_file import morphs_of, written  # noqa: E402
from wear_fit import Worn, borne, seen_as  # noqa: E402
from wear_kept import Kept  # noqa: E402
from wear_levels import told  # noqa: E402
from wear_lit import alight  # noqa: E402
from wear_match import Match  # noqa: E402
from wear_plain import BUILT, plain  # noqa: E402
from wear_sheet import FULL, Sheet, beside, gaps, laid_out, original, rooms, shipped, shrunk, under  # noqa: E402
from wear_skins import second  # noqa: E402

PIXEL = (0.0072, 0.034, 0.072)  # metres a pixel of the game covers at its sharpest, 960 by 540, where each level is seen from the nearest: 3 m, 14 m and 30 m
LARGEST = 250  # of them, or fewer, are a creature's height: one smaller than a man is shown as large as he is in the bestiary
LEAST = 0.4  # of a pixel: under this a sliver of an island is let go,
FILLED = 2.5  # and under so many texels: the generator fills its texture some way past its islands' edges
EYES = 0.03  # of a creature's height: how far about each of its eyes the nearest level is cut finer (wear_fit.py, EYED)
PASSES = (3, 3, 2)  # how often each level is cut, finer where it showed
STAND_IN = 256  # the side of the page a model keeps for the moment before its pictures are in
LIT = 0.25  # how far a texel is lit of itself to be one of a mark on that page,
MARK = 0.35, 0.03  # and how much of a texel of that page the mark must cover to have it: so much, or so much if none beside it is covered more
RICHER = 1.25  # an original that is not the body's chief one is given so many times its texels to the metre at the most: more is never seen beside it
SEEN = 300  # (but this many wherever it has them, two to a pixel of the game from 3 m: a giant's face and hands are looked at from near)
DENSEST = 1100  # and none of a body of several more than so many (eight to a pixel of the game from 3 m), if that leaves it no more than
WORTH = 0.6  # so much of its side: a leg made alone has a whole picture to itself, on a beast as high as a knee


def level(meta, blob, k, shift):
    """A level of detail as shipped (repaint.level reads the first alone)."""
    return repaint.level({**meta, 'lods': [meta['lods'][k]]}, blob, shift)


def areas(pos):
    """How large triangles (T, 3, 3) are."""
    return 0.5 * np.linalg.norm(np.cross(pos[:, 1] - pos[:, 0], pos[:, 2] - pos[:, 0]), axis=1)


def spread(lod, uv):
    """How much of a page a level's triangles take, and how much of the body: areas."""
    t = uv[lod['tris']]
    e, f = t[:, 1] - t[:, 0], t[:, 2] - t[:, 0]
    return 0.5 * np.abs(e[:, 0] * f[:, 1] - e[:, 1] * f[:, 0]), areas(lod['pos'][lod['tris']])


def dense(pos, at):
    """The texels a body has to the metre, in the mean: `pos` (T, 3, 3) where its triangles' corners are, `at` (T, 3, 2) where on the sheet."""
    e, f = at[:, 1] - at[:, 0], at[:, 2] - at[:, 0]
    return float(np.sqrt(0.5 * np.abs(e[:, 0] * f[:, 1] - e[:, 1] * f[:, 0]).sum() / areas(pos).sum()))


def sheet_of(body, worn, anew=None, below=None):
    """The originals the body wears, each at the grain the chief one has or as fine as can be seen, or its own if that is coarser: the sheet, and which piece
    of it each source is. `anew`: the picture of what is laid anew, the last piece of it. `below`: the height to be left under them, for a width."""
    sources = body.laid.sources
    much = np.bincount(np.maximum(worn.source, 0), areas(worn.pos) * ((worn.source >= 0) & ~worn.apart), minlength=len(sources))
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


def held(at, low, high):
    """Triangles' corners (T, 3, 2), in texels, held within a rectangle from `low` to `high` ((2,), or one to each): one that runs past its edge is drawn in
    toward its middle until it does not. Past the edge lies bare sheet, or the picture beside it."""
    low, high = (np.broadcast_to(np.asarray(v, float), (len(at), 2))[:, None] for v in (np.add(low, 0.5), np.subtract(high, 0.5)))
    mid = np.clip(at.mean(1, keepdims=True), low, high)
    off = at - mid
    room = np.where(off > 0, high - mid, mid - low) / np.maximum(np.abs(off), 1e-9)
    return mid + off * np.minimum(room.min((1, 2), keepdims=True), 1.0)


def placed(worn, sheet, piece, anew):
    """Each level's corners on the sheet, in texels right and down: those of the originals, and of what is laid anew."""
    places = []
    for i, w in enumerate(worn):
        at = np.zeros((len(w.tri), 3, 2))
        for k, p in enumerate(sheet.pieces):
            on = (w.source >= 0) & ~w.apart & (piece[np.maximum(w.source, 0)] == k)
            at[on] = held(sheet.texels(k, w.uv[on]), p['at'], np.add(p['at'], p['size']))
        if anew:
            at[w.apart] = anew.places[i] + sheet.pieces[-1]['at']
        places.append(at)
    return places


def side_by_side(places, whose, side):
    """Shells of one kind share their places on the page a body was built with (four domes, eight mouths), and what the painter changes on one of them is not
    so on the others: where triangles that go by different originals (`whose`; each level's) lie over one another, each such original's are moved to a page
    beside it. `places`: each level's corners, in texels of a page of `side`. Returns those, and how many pages there are now."""
    at, of = np.concatenate(places), np.concatenate(whose)
    used, moved, pages = np.zeros((side, side), bool), np.zeros(len(at)), 1
    for k in np.unique(of):
        mine = of == k
        on = wear_paint.covered(at[mine], (side, side))
        if (on & used).any():
            moved[mine], pages = pages * side, pages + 1
        else:
            used |= on
    cuts = np.cumsum([0] + [len(p) for p in places])
    return [p + np.stack([moved[i:j], np.zeros(j - i)], -1)[:, None] for p, i, j in zip(places, cuts, cuts[1:])], pages


class CodeMade:
    """What of a body the repository's code made, painted at a finer grain than its page had: its patches, to be laid where the originals leave room, or
    beside them. `sizes`: theirs. `handmade`: the numbers of the bones that carry a thing, which is of no flesh and keeps its painter's colours."""

    def __init__(self, mod, sk, meta, lods, worn, skins, handmade):
        page = meta['pages'][0]['size']
        grain = min(4 * page, FULL)
        self.mod, self.own, self.skins = mod, [np.flatnonzero(w.source < 0) for w in worn], skins
        places = [np.stack([w.old[o][..., 0], 1.0 - w.old[o][..., 1]], -1) * grain for w, o in zip(worn, self.own)]
        self.old, pages = side_by_side(places, [w.whose[o] for w, o in zip(worn, self.own)], grain)
        told = [wear_paint.corners_of(w, l, o, getattr(mod, 'ASKS', ())) for l, w, o in zip(lods, worn, self.own)]
        self.every = {k: np.concatenate([t[k] for t in told]) for k in told[0]}
        self.every['level'] = np.repeat(np.arange(len(told)), [len(o) for o in self.own])
        self.apart = borne(self.every['bi'], self.every['bw'], handmade).all(1)
        self.patches, self.inks, self.on = wear_paint.painted(mod, sk, lods[0], self.every, np.concatenate(self.old), (grain * pages, grain), skins)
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
                self.inks[k][skin] = match.brought(self.inks[k][skin], old[mine] - [x, y], self.every['pos'][mine].mean(1), self.apart[mine])
        for spot, ink in zip(spots, self.inks):
            sheet.patch(spot, ink)
        spot, size = np.array(spots, float)[self.on], np.array(self.sizes, float)[self.on]
        by = spot - np.array([(x, y) for x, y, _, _ in self.patches], float)[self.on]
        first = 0
        for o, at, was in zip(self.own, places, self.old):
            some = slice(first, first + len(o))
            at[o] = held(was + by[some, None], spot[some], spot[some] + size[some])
            first += len(o)


def skin_of(levels, size):
    """Where on a sheet of `size` (w, h) the skin of any of a body's levels lies."""
    on = np.zeros((size[1], size[0]), bool)
    for m, _ in levels:
        on |= wear_paint.covered(np.stack([m['uv'][:, 0], 1.0 - m['uv'][:, 1]], 1)[m['tris']] * size, size)
    return on


def stand_in(whole, on):
    """The small page of the same layout: (palette, texels). A texel of it stands for some hundreds, and a flame or an eye may be a few: what is brightly lit of
    itself has a texel to itself where it takes a good share of one, or more of it than of those about it, with the light and the colour it has. `on`: where the
    body's skin lies: what is between is none of it (it was black on some, and stood on the body in shards), and where there is none the nearest skin is."""
    small = lambda c: np.asarray(Image.fromarray(np.asarray(c, np.float32)).resize((STAND_IN, STAND_IN), Image.BOX), float)  # noqa: E731
    here = small(on)
    lit = (whole[..., 3] > LIT * 255) & on
    share = small(lit) / np.maximum(here, 1e-6)
    marks = (share > MARK[0]) | ((share > MARK[1]) & (share >= maximum_filter(share, 3)))
    much = np.where(marks, share, 1.0 - share) * here  # (of what a texel shows: its lit part, or the rest)
    seen = [small(np.where(lit, c, 0)) if marks.any() else 0.0 for c in np.moveaxis(whole, 2, 0)]
    rest = [small(np.where(on & ~lit, c, 0)) for c in np.moveaxis(whole, 2, 0)]
    page = np.stack([np.where(marks, a, b) / np.maximum(much, 1e-6) for a, b in zip(seen, rest)], -1) / 255
    page = page[tuple(distance_transform_edt(much < 1e-4, return_distances=False, return_indices=True))]
    return paint.to_palette(page[..., :3], page[..., 3], colours=repaint.COLOURS, faint=LIT)


def matter(lod, whole):
    """The colour the body is made of as the sheet has it, meaned over what a triangle has on it (paint.matter)."""
    area, small = spread(lod, lod['uv'])[1], shrunk(whole, 8)
    mid, (h, w) = lod['uv'][lod['tris']].mean(1), small.shape[:2]
    rgb = small[np.clip(((1 - mid[:, 1]) * h).astype(int), 0, h - 1), np.clip((mid[:, 0] * w).astype(int), 0, w - 1), :3] / 255.0
    order = np.argsort(rgb @ [0.299, 0.587, 0.114])
    middle = order[len(order) // 4: len(order) * 3 // 4]
    return [round(float(v), 3) for v in (rgb[middle] * area[middle, None]).sum(0) / area[middle].sum()]


def fitted(name, meta, blob, body, skins, shift, mod=None, sk=None, pixels=PIXEL, lods=None, was=False, says=None, moved=False):
    """A model wearing its originals (`body`: wear_bodies.Body): (its meta, its blob, what there is to say of it). `mod`, `sk`: the creature's module and
    skeleton, whose painter paints what is none of the generator's; none for a model all of which is. `pixels`: as PIXEL says. `lods`: its levels, where
    they are at hand with more to them than the file keeps. `was`: the file also says where each vertex lay on the page it was painted on. `says`: the
    creature's `<id>_wear.py`, if it has one; one that names a `COAT` keeps that page of the model besides, as `coat`, for what grows by it
    (src/render/models/colossusFur.ts), and one that has `EYED`, places on the body, has the nearest level cut as finely there as about the eyes the
    file names. `moved`: its eyes are not where its page has them."""
    sources, coat = body.laid.sources, getattr(says, 'COAT', None)
    lods = lods or [level(meta, blob, k, shift) for k in range(len(meta['lods']))]
    box = [v - shift[i % 3] for i, v in enumerate(meta['box'])]
    pixels = (min(pixels[0], meta['height'] / LARGEST), *pixels[1:])
    fill, worn, own = FILLED / FULL / body.laid.finest, [], {s.sheet: original(s.sheet) for s in sources}
    eyes = [np.subtract(a['at'], shift) for a in meta.get('anchors', []) if a['name'].startswith('eye')] + [np.asarray(at, float) for at in getattr(says, 'EYED', ())]
    for k, (lod, pixel, passes) in enumerate(zip(lods, pixels, PASSES)):
        tex = {s.sheet: seen_as(own[s.sheet], pixel * s.per * FULL) for s in sources}
        worn.append(Worn(lod, body.laid, [tex[s.sheet] for s in sources], [own[s.sheet] for s in sources], [gaps(s.sheet) for s in sources], max(fill, LEAST * pixel), passes, box, pixel,
                         [i for i, s in enumerate(sources) if s.sheet in body.anew], (eyes, EYES * meta['height']) if k == 0 else None))

    anew = Anew(name, body.laid, worn, pixels[0]) if any(w.apart.any() for w in worn) else None
    made = CodeMade(mod, sk, meta, lods, worn, skins, body.laid.handmade) if mod and any((w.source < 0).any() for w in worn) else None
    sheet, piece = sheet_of(body, worn[0], anew)
    places = placed(worn, sheet, piece, anew)
    if made and (spots := made.room(sheet, worn, places)) is None:
        sheet, piece = sheet_of(body, worn[0], anew, under(made.sizes))
        places = placed(worn, sheet, piece, anew)
        spots = made.room(sheet, worn, places)
    metre = dense(worn[0].pos, places[0])
    others = second(mod, sk, lods, worn, places, sheet, piece, skins, says) if len(skins) > 1 else []
    if made:
        made.lay(meta, blob, worn, places, sheet, spots)
    if mod:
        alight(mod, sk, meta, blob, lods, worn, places, sheet, skins, meta['height'], says, moved)
    assert mod or not any((w.source < 0).any() for w in worn), f'{name}: some of it is none of its original\'s, and nothing is said to paint it'

    levels = [w.vertices(sheet.uv(at), morphs_of(meta, blob, k), box, was or bool(coat)) for k, (w, at) in enumerate(zip(worn, places))]
    old = grain_of(meta, lods[0])
    meta, blob, whole = sheeted(meta, blob, levels, shift, sheet, skins, old / metre, {'coat': coat} if coat else {})
    say = lambda k: '/'.join(str(n) for n in k)  # noqa: E731
    large = areas(worn[0].pos)
    share = lambda some: f'{100 * large[some].sum() / large.sum():.1f}%'  # noqa: E731
    lost = sorted({s.sheet for s in sources} - {sources[k].sheet for w in worn for k in np.unique(w.source[w.source >= 0])})
    return meta, blob, levels, whole, (
        f'{", ".join(p["texture"] for p in sheet.pieces if "skins" not in p)}{" and for its other skin " + ", ".join(others) if others else ""} on {say(sheet.size)}, {len(sheet.patches)} patches, {len(sheet.glows)} glows; triangles {say(len(l["tris"]) for l in lods)} -> '
        f'{say(len(m["tris"]) for m, _ in levels)}, {share(worn[0].source < 0)} of it code\'s; colours off {worn[0].off:.3f}; {metre:.0f} texels to the metre '
        f'(were {old:.0f})' + (f'; {share(worn[0].apart)} of it laid anew, {anew.per:.0f} to the metre' if anew else '')
        + (f'; NOT FOUND ON IT: {", ".join(lost)}' if lost else ''))


def grain_of(meta, lod):
    """The texels a model's page has to the metre."""
    there, here = spread(lod, lod['uv'])
    return float(np.sqrt(there.sum() / here.sum())) * meta['pages'][0]['size']


def sheeted(meta, blob, levels, shift, sheet, skins, by, besides=None):
    """The model with its sheet, and the sheet as each skin has it. `by`: how much coarser its page was; what goes texel by texel in the game (a death, the
    grit) keeps that grain. `besides`: pages it had that it keeps under another name ({that: its own})."""
    whole, before = {s: sheet.composed(s) for s in skins}, (meta, blob)
    on = skin_of(levels, sheet.size)
    meta, blob = written(meta, blob, levels, shift, sheet, {s: stand_in(whole[s], on) for s in skins}, besides or {})
    if meta['clips']:  # (a person casts by the coarsest of its levels: src/render/personCast.ts)
        meta, blob = outlined(*before, meta, blob)
    meta['sheet']['grain'] = [int(round(v * by)) for v in sheet.size]
    return meta, blob, whole


def painted_anew(name, meta, blob, skins, shift, mod, sk):
    """A model that was built in code, wearing its own painter's picture (wear_plain.py): the same as `fitted` gives."""
    lods = [level(meta, blob, k, shift) for k in range(len(meta['lods']))]
    old = grain_of(meta, lods[0])
    sheet, levels, metre = plain(name, meta, blob, mod, sk, skins, lods, old)
    meta, blob, whole = sheeted(meta, blob, levels, shift, sheet, skins, old / metre)
    return meta, blob, levels, whole, f'painted, on {sheet.size[0]}/{sheet.size[1]}, {len(sheet.glows)} glows; {metre:.0f} texels to the metre (were {old:.0f})'


def eyes_of(meta, mod, shift):
    """The model's eyes named where its module has them now (build.py writes them): one that was named beside where the generator's picture has it is set right
    in the module, and its lit mark and its glint from afar go with it. Returns which of them have moved."""
    now = {n: [round(float(v), 5) for v in np.add(at, shift)] for n, (_, at) in mod.ANCHORS.items() if n.startswith('eye')}
    moved = [a['name'] for a in meta['anchors'] if a['name'] in now and np.abs(np.subtract(a['at'], now[a['name']])).max() > 1e-4]
    meta['anchors'] = [{**a, 'at': now[a['name']]} if a['name'] in moved else a for a in meta['anchors']]
    return moved


def clips_of(meta, blob):
    """Each clip of a model by its name: what it is made of, wherever in the file its keys lie."""
    b, out = bytes(blob), {}
    for c in meta['clips']:
        keys = [[{k: v for k, v in t.items() if k not in ('times', 'values')}, b[t['times']:t['times'] + 2 * t['keys']], b[t['values']:t['values'] + 2 * t['keys'] * s7m.WIDE[t['kind']]]] for t in c['tracks']]
        out[c['name']] = repr([{k: v for k, v in c.items() if k != 'tracks'}, keys])
    return out


def older(name, meta, blob):
    """The clips of the shipped model that the one it is to be dressed from has not, or has otherwise: made since (reclip.py, foley.py, weigh.py), and lost if
    it took the shipped one's place."""
    path = os.path.join(repaint.MODELS, f'{name}.s7m')
    if not os.path.exists(path):
        return []
    now, then = clips_of(*s7m.unpack(open(path, 'rb').read())), clips_of(meta, blob)
    return sorted(c for c in now if now[c] != then.get(c))


def wear(name, source=None, out=None, clips=False):
    began = time.time()
    was = open(os.path.join(source or repaint.MODELS, f'{name}.s7m'), 'rb').read()
    meta, blob = s7m.unpack(was)
    if 'sheet' in meta:
        raise SystemExit(f'{name}: it wears its originals already: give the model build.py wrote (--from; docs/CREATURE_MODELS.md says where the last ones lie)')
    if 'globes' in meta or not meta['lods']:
        raise SystemExit(f'{name}: no picture lies on it: the film on its globes is reckoned for every pixel (src/render/shaders/globes.ts), or it has no body at all')
    if source and not out and not clips and (lost := older(name, meta, blob)):
        raise SystemExit(f'{name}: the shipped model has other clips than the one in {source} ({", ".join(lost)}): build it anew (build.py), or say --clips to have the older ones back')
    says = importlib.import_module(f'{name}_wear') if importlib.util.find_spec(f'{name}_wear') else None
    kept = getattr(says, 'KEPT', False)
    mod = Kept(name, meta, blob) if kept else importlib.import_module(name)
    if getattr(says, 'MATCHED', False):
        mod.MATCHED = True  # (its painter asks its module)
    sk, skins = None if kept else mod.skeleton(), getattr(mod, 'SKINS', ['base'])
    shift = np.asarray(getattr(mod, 'SHIFT', (0.0, 0.0, 0.0)), float)
    if not kept:
        last_build.read_back(name, [level(meta, blob, k, shift) for k in range(len(meta['lods']))])
    moved = [] if kept else eyes_of(meta, mod, shift)
    if name in BUILT:
        meta, blob, made, whole, said = painted_anew(name, meta, blob, skins, shift, mod, sk)
    else:
        meta, blob, made, whole, said = fitted(name, meta, blob, wear_bodies.of(name, mod, sk), skins, shift, mod, sk, says=says, moved=bool(moved))
    meta['matter'] = matter(made[0][0], whole[skins[0]])
    said += f'; {told([m for m, _ in made], whole)}'
    meta['selfHit'] = {**meta['selfHit'], 'digest': hashlib.sha256(blob.bytes()).hexdigest()[:16]}
    now, eased = wear_ease.ease(name, s7m.pack(meta, blob))
    said += f'; {eased}'
    os.makedirs(out or repaint.MODELS, exist_ok=True)
    with open(os.path.join(out or repaint.MODELS, f'{name}.s7m'), 'wb') as f:
        f.write(now)
    said += f'; MOVED: {", ".join(moved)}' if moved else ''
    if not out and not repaint.rehashed(name, was, now):
        said += f'; ITS HURT SHAPE is yet to be baked: hurt_bake.mjs {name}'
    print(f'{name}: {said}; {len(was) // 1000} -> {len(now) // 1000} kB; matter {meta["matter"]}; {time.time() - began:.0f} s', flush=True)


def tidied():
    """The pictures that none of the shipped models names taken away: an earlier run wrote them, for a body that has them at another size now."""
    named = set()
    for f in sorted(os.listdir(repaint.MODELS)):
        if f.endswith('.s7m'):
            with open(os.path.join(repaint.MODELS, f), 'rb') as model:
                named |= {p['texture'] for p in s7m.unpack(model.read())[0].get('sheet', {}).get('pieces', [])}
    spare = sorted(f for f in os.listdir(wear_sheet.TEXTURES) if f.endswith('.jpg') and f[:-4] not in named)
    for f in spare:
        os.remove(os.path.join(wear_sheet.TEXTURES, f))
    print(f'{len(spare)} pictures no model wears are gone; {len(named)} are worn')


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('creatures', nargs='*')
    ap.add_argument('--from', dest='source')
    ap.add_argument('--out')
    ap.add_argument('--clips', action='store_true')
    ap.add_argument('--tidy', action='store_true')
    a = ap.parse_args()
    if a.out:
        if a.tidy:
            ap.error('--tidy is for the pictures the game ships: not with --out')
        wear_sheet.TEXTURES = os.path.join(a.out, 'textures')
        os.makedirs(wear_sheet.TEXTURES, exist_ok=True)
    for name in a.creatures:
        wear(name, a.source, a.out, a.clips)
    if a.tidy:
        tidied()


if __name__ == '__main__':
    main()
