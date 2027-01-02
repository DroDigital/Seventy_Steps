"""
Dr. Armitage's beard, hair by hair (2027-01-02, the review of the opening: "his beard reads as bark or lichen, dark cracks between pale lumps"; asked for: "every texture should have way more detail and
sharpness"). His page has two or three millimetres to a texel: what is painted there is light and dark lumps. Here every hair is drawn on his finer page (public/film/people/willett.jpg) as it lies on
him, in metres and not in texels, so that it goes on over the seams of the page: from its root the way a beard is combed (down the cheek and a little forward to the chin, the moustache aside and
down over the lip), over and under others, no two as light. The painted cracks are flattened under them, and past its edge single hairs stand on the skin. It stays as light and as grey as
`greyed` (src/render/film/beard.ts) leaves it, for the two are laid on each other. tools/film/combed.py calls it.
"""

import json
import struct

import numpy as np
from scipy import ndimage
from scipy.spatial import cKDTree

LUM = np.array([0.2126, 0.7152, 0.0722])
MID = 128 / 255  # where his finer page does not differ from his own

# as beard.ts has them: how much of a place goes with the head at the least; metres its colour is evened over, and how often; what is a beard by its colour and by its light; and what that becomes
GOES, ABOUT, ROUNDS = 0.12, 0.008, 2
GREY, PALE = (0.3, 0.39), (0.14, 0.24)
WHITE, KEPT = np.array([0.6, 0.585, 0.555]), 0.85

# ...and as redress.ts has them: the nape's height, metres; what dark wool becomes of a colour; where a waistcoat closes under the nape, and how it widens; and what goes with these is no sleeve and no coat
NAPE, TWEED, VEST = 1.53, np.array([0.4, 0.33, 0.26]), (-0.17, 0.44)
BARE = ('head', 'hat', 'jaw', 'hand', 'palm', 'thumb', 'index', 'middle', 'ring', 'little', 'pinky')

MIDDLE = -0.012  # metres beside the middle of his body the middle of his face is
CHEEK = np.array([  # how high a beard begins on a cheek, by how far before the ears (metres): the line painted on his right side; on his left one half a cheek had gone grey with it
    [-0.01, 1.765], [0.02, 1.745], [0.03, 1.716], [0.036, 1.696], [0.045, 1.677], [0.052, 1.662], [0.06, 1.650], [0.075, 1.640], [0.09, 1.645], [0.105, 1.655], [0.118, 1.657], [0.14, 1.652]])
LIPS = {'aside': 0.030, 'low': 1.602, 'high': 1.6145, 'before': 0.085}  # where his mouth is
EARS = {'right': 0.010, 'left': -0.004, 'low': 1.652}  # ...and behind what an ear is, and no beard, on either side of him

LAYERS = 18  # of hairs over one another
MANY = 1300  # in each
WIDE = [(0.00045, 0.55), (0.0007, 0.33), (0.0011, 0.12)]  # metres across, and how many of them are
LONG = (0.012, 0.027)
STEP = 0.00045  # metres between two points of one
APART = 0.1  # how much lighter or darker one is than the next: the spread of it
LOCKS = {'apart': 0.0085, 'draw': 0.035, 'light': 0.06}  # metres from one lock to the next, how hard its hairs are drawn together toward its end (the share of a step), and how much lighter one is than another
ASTRAY = [(0.03, 0.12), (0.013, 0.13), (0.006, 0.06)]  # radians that the way they lie wanders by, and over how many metres
SOFT, DEEP = 0.00032, 0.85  # metres they run into each other by, and how much of their light and dark is left (it says how they lie as well: more, and a beard is wire)
CRACKS = 1 / 3  # how much is left of the light and dark that is painted there
THIN = 0.010  # metres over which single hairs still stand past its edge


def smooth(x, a, b):
    k = np.clip((x - a) / (b - a), 0, 1)
    return k * k * (3 - 2 * k)


def unit(v):
    return v / (np.linalg.norm(v, axis=-1, keepdims=True) + 1e-12)


def worn(path, who, count):
    """How much of each corner of somebody is of their coat, or of a collar past it (src/render/film/coatNets.ts reads the same file)."""
    data = open(path, 'rb').read()
    long = struct.unpack_from('<I', data, 4)[0]
    at = 8 + long
    for net in json.loads(data[8:at])['nets']:
        p = net['points']
        for block in (p * 6, p * 4, p * 4, p, p, net['meshes'] * 8):
            at += block + (-block & 3)
        its = []
        for _ in range(2):
            its.append(np.frombuffer(data, np.uint8, net['corners'], at) / 255)
            at += net['corners'] + (-net['corners'] & 3)
        if net['who'] == who:
            assert net['corners'] == count, 'a coat cut for another body'
            return np.minimum(1, its[0] + its[1])
    return np.zeros(count)


class Body:
    """What of somebody goes with their head, by its corners: where they are, which way they look, where on the page (texels of one `size` wide), and its faces. `cloth`: how much of each is of a coat."""

    def __init__(self, meta, blob, cloth):
        l = meta['lods'][0]
        lo, hi = np.array(meta['box'][:3]), np.array(meta['box'][3:])
        self.pos = lo + (np.frombuffer(blob, '<i2', l['verts'] * 3, l['pos']).reshape(-1, 3).astype(np.float64) + 32768) / 65535 * (hi - lo)
        self.uv = np.frombuffer(blob, '<u2', l['verts'] * 2, l['uv']).reshape(-1, 2) / 65535
        ids, shares = (np.frombuffer(blob, np.uint8, l['verts'] * 4, l[k]).reshape(-1, 4) for k in ('bi', 'bw'))
        of = np.zeros(256, bool)
        of[[i for i, bone in enumerate(meta['bones']) if bone['name'].startswith(('head', 'hat', 'jaw'))]] = True
        goes = (of[ids] * (shares / 255)).sum(1)
        faces = np.frombuffer(blob, '<u2', l['tris'] * 3, l['idx']).reshape(-1, 3).astype(int)
        self.whole = faces
        self.faces = faces[(goes[faces] > GOES).all(1) & ~(cloth[faces] > 0.5).any(1)]
        self.eyes = np.array(meta['eyes']).reshape(2, 2) / 1000
        x, y, z = self.pos.T
        end = (np.abs(x - MIDDLE) < 0.075) & (z > 0.035) & (y > 1.47) & (y < 1.62)  # (the end of a beard lies on a collar, and was cut with it)
        self.hairy = faces[((goes[faces] > GOES).all(1) | end[faces].all(1)) & (y[faces] < 1.80).all(1)]
        of[[i for i, bone in enumerate(meta['bones']) if bone['name'].startswith(BARE)]] = True
        self.bare = (of[ids] * (shares / 255)).sum(1)
        _, first, self.place = np.unique(np.round(self.pos / 2e-5), axis=0, return_index=True, return_inverse=True)  # (a corner on a seam of the page is there twice)
        self.place = self.place.reshape(-1)
        self.at = self.pos[first]
        t = self.at[self.place[faces]]
        across = np.cross(t[:, 1] - t[:, 0], t[:, 2] - t[:, 0])
        looks = np.zeros_like(self.at)
        for k in range(3):
            np.add.at(looks, self.place[faces[:, k]], across)
        self.looks = unit(looks)

    def spots(self, t, size, reach):
        """The texels a face lies on, or so many past its edge, and its corners' shares in each."""
        (x0, y0), (x1, y1), (x2, y2) = self.uv[t] * size
        area = (x1 - x0) * (y2 - y0) - (x2 - x0) * (y1 - y0)
        if abs(area) < 1e-9:
            return np.zeros(0, int), np.zeros((0, 3))
        box = [int(np.floor(min(x0, x1, x2))) - 1, int(np.ceil(max(x0, x1, x2))) + 1, int(np.floor(min(y0, y1, y2))) - 1, int(np.ceil(max(y0, y1, y2))) + 1]
        xs, ys = (np.arange(max(0, box[k]), min(size - 1, box[k + 1]) + 1) for k in (0, 2))
        px, py = np.meshgrid(xs + 0.5, ys + 0.5)
        u = ((x1 - px) * (y2 - py) - (x2 - px) * (y1 - py)) / area
        v = ((x2 - px) * (y0 - py) - (x0 - px) * (y2 - py)) / area
        past = reach * np.hypot(box[1] - box[0], box[3] - box[2]) / abs(area)
        new = (u >= -past) & (v >= -past) & (u + v <= 1 + past)
        return (ys[:, None] * size + xs[None, :])[new], np.stack([u[new], v[new], 1 - u[new] - v[new]], 1)

    def texels(self, size, reach, faces=None):
        """Of every texel of some faces: its number on the page, the face it lies on, and its shares of that one's corners (`reach`: so many texels past an edge as well, where no other face lies)."""
        faces = self.faces if faces is None else faces
        taken = self.taken(size, faces)
        all_n, all_i, all_s = [], [], []
        for i, t in enumerate(faces):
            n, its = self.spots(t, size, reach)
            new = (its.min(1) >= 0) | ~taken[n]
            all_n.append(n[new])
            all_i.append(np.full(new.sum(), i))
            all_s.append(its[new])
        n, face, shares = np.concatenate(all_n), np.concatenate(all_i), np.concatenate(all_s)
        order = np.lexsort((-np.minimum(shares.min(1), 0), n))  # (the face it lies on, or the nearest; any place in a face is as good as another)
        n, face, shares = n[order], face[order], shares[order]
        first = np.concatenate([[True], n[1:] != n[:-1]])
        return n[first], face[first], shares[first]

    def taken(self, size, faces):
        """Which texels lie on a face, or close beside one that is none of `faces` (redress.ts `repaint`: nobody's margin goes over those)."""
        mine = {tuple(t) for t in faces}
        out = np.zeros(size * size, bool)
        for t in self.whole:
            n, its = self.spots(t, size, 0 if tuple(t) in mine else 0.4)
            out[n] = True
        return out

    def on(self, field, face, shares, faces=None):
        """What a place has of something that is told of corners' places (`at`)."""
        return (field[self.place[(self.faces if faces is None else faces)[face]]] * shares[..., None]).sum(1)


def dressed(page, body):
    """His page as redress.ts leaves it near his head: in tweed, but for his skin, his beard and the linen at his throat."""
    size = page.shape[0]
    out = page.copy()
    its, face, shares = body.texels(size, 1.2, body.whole)
    was = page.reshape(-1, 3)[its]
    x, up, before = (body.pos[body.whole[face]] * shares[..., None]).sum(1).T - np.array([0, NAPE, 0])[:, None]
    light, most, least = was @ LUM, was.max(1), was.min(1)
    drawn = (most - least) / np.maximum(1e-6, most)
    redder = was[:, 0] - was[:, 2]
    flesh = (was[:, 0] > 0.4) & (redder > 0.18) & (redder / np.maximum(1e-6, was[:, 0]) < 0.56) & (was[:, 1] / np.maximum(1e-6, was[:, 0]) > 0.6)
    warm = (was[:, 0] > 0.3) & (redder / np.maximum(1e-6, was[:, 0]) > 0.6)
    aside, tweed = np.abs(x), light[:, None] * TWEED
    bare = (body.bare[body.whole[face]] >= 0.5).any(1)
    # what goes with the trunk
    vest = VEST[1] * (up - VEST[0])
    linen = smooth(light, 0.15, 0.27) * smooth(before, 0, 0.03) * (1 - smooth(aside, np.minimum(0.075, vest - 0.004), np.minimum(0.1, vest + 0.002)))
    cloth = np.where((drawn > 0.27)[:, None], tweed, tweed + (was - tweed) * linen[:, None])
    stays = ((up > -0.1) & (np.hypot(x, before) < 0.09) & flesh) | ((before > 0.075) & (up > -0.035) & (most > 0.35) & (drawn < 0.3))
    # what turns with the head: a collar
    far = np.hypot(aside, before)
    collar = (warm & (up < 0.06)) | (~((before > 0.03) & (up > -0.055) & (aside < 0.078 + 0.1 * np.maximum(0, up))) & (far > 0.075 + 0.25 * np.maximum(0, up)) & (far < 0.3))
    collar &= (up >= -0.14) & (up <= 0.115) & ~flesh
    out.reshape(-1, 3)[its] = np.where(bare[:, None], np.where(collar[:, None], tweed, was), np.where(stays[:, None], was, cloth))
    return out


def greyed(page, body):
    """His page as beard.ts leaves it, and how much of each texel of it is a beard's."""
    size = page.shape[0]
    sums = np.zeros((len(body.at), 4))
    within = body.taken(size, body.faces)
    for t in body.faces:  # (and a texel past the edge of a piece counts for every face it lies beside, as `repaint` goes over them)
        n, shares = body.spots(t, size, 1.2)
        new = ~within[n] | (shares.min(1) >= 0)
        for k in range(3):
            w = np.maximum(shares[new, k], 0)[:, None]
            sums[body.place[t[k]]] += (np.concatenate([page.reshape(-1, 3)[n[new]], np.ones((new.sum(), 1))], 1) * w).sum(0)
    p = body.place[body.faces]
    ends = np.unique(np.sort(np.concatenate([p[:, [0, 1]], p[:, [1, 2]], p[:, [2, 0]]]), axis=1), axis=0)
    ends = ends[ends[:, 0] != ends[:, 1]]
    near = np.exp(-((np.linalg.norm(body.at[ends[:, 0]] - body.at[ends[:, 1]], axis=1) / ABOUT) ** 2) / 2)[:, None]
    for _ in range(ROUNDS):
        now = sums.copy()
        np.add.at(now, ends[:, 0], sums[ends[:, 1]] * near)
        np.add.at(now, ends[:, 1], sums[ends[:, 0]] * near)
        sums = now
    about = sums[:, :3] / np.maximum(1e-6, sums[:, 3:])
    its, face, shares = body.texels(size, 1.2)
    own, near = page.reshape(-1, 3)[its], body.on(about, face, shares)
    light = near @ LUM
    hair = smooth(light, *PALE) * (1 - smooth((near[:, 0] - near[:, 2]) / np.maximum(0.01, near[:, 0]), *GREY))
    strands = np.minimum(1.35, (own @ LUM) / np.maximum(0.05, light)) ** KEPT
    out, its_hair = page.copy(), np.zeros(size * size)
    out.reshape(-1, 3)[its] = np.clip(own + (WHITE * strands[:, None] - own) * hair[:, None], 0, 1)
    its_hair[its] = hair
    return out, its_hair.reshape(size, size)


class Field:
    """Something told of places in a box of space: evened over `wide` metres, or a smooth chance that is as wide."""

    def __init__(self, at, cell=0.002, about=0.03):
        self.cell, self.low = cell, at.min(0) - about
        self.shape = tuple(np.ceil((at.max(0) + about - self.low) / cell).astype(int) + 1)

    def spot(self, at):
        return ((at - self.low) / self.cell).T

    def evened(self, at, its, weight, wide):
        """The mean of `its` (weighed) about each place, `wide` metres of spread; and how much weight there is."""
        n = np.ravel_multi_index(np.round(self.spot(at)).astype(int), self.shape)
        its = its[:, None] if its.ndim == 1 else its
        sums = []
        for k in range(its.shape[1] + 1):
            what = weight if k == its.shape[1] else its[:, k] * weight
            sums.append(ndimage.gaussian_filter(np.bincount(n, what, np.prod(self.shape)).reshape(self.shape), wide / self.cell))
        return lambda to: np.stack([ndimage.map_coordinates(s, self.spot(to), order=1, mode='nearest') for s in sums[:-1]], 1) / np.maximum(1e-30, ndimage.map_coordinates(sums[-1], self.spot(to), order=1, mode='nearest'))[:, None]

    def chance(self, rng, wide):
        noise = ndimage.gaussian_filter(rng.standard_normal(self.shape), wide / self.cell)
        noise /= noise.std()
        return lambda to: ndimage.map_coordinates(noise, self.spot(to), order=1, mode='nearest')


def under_cheek(at):
    """Metres a place lies under the line a beard begins at on a cheek."""
    return np.interp(at[:, 2], *CHEEK.T) - at[:, 1]


def eye_made_anew(at, eyes):
    """How much of what is painted about his eyes the films paint anew themselves (render/film/ownEyes.ts `sockets`): that is not done here as well."""
    much = np.zeros(len(at))
    for x, y in eyes:
        out, up = (at[:, 0] - x) * 1000 * np.sign(x - MIDDLE), (at[:, 1] - y) * 1000
        lid = 1 - smooth(np.hypot((out - 4) / 27, (up + 1) / 10.5), 0.75, 1.05)
        brow = (1 - smooth(np.hypot((out - 3) / 27, (up - 14) / 15), 0.8, 1.05)) * smooth(up, 2, 6)
        much = np.maximum(much, np.maximum(lid, brow) * ((at[:, 0] > MIDDLE) == (x > MIDDLE)) * (at[:, 2] >= 0.03))
    return much


def way(at, looks):
    """Which way a hair lies that has its root there: down a cheek and a little forward, to the chin; aside from under the nose and down over the lip; back over an ear."""
    x, y, z = at[:, 0] - MIDDLE, at[:, 1], at[:, 2]
    side, aside = np.sign(x), np.abs(x)
    front = smooth(z, 0.075, 0.105)
    beard = np.stack([-side * 0.3 * front * smooth(aside, 0, 0.05), -np.ones_like(x), 0.5 - 0.3 * front], 1)
    beard[:, 2] = np.where(y > 1.66, np.minimum(beard[:, 2], 0.5 - 0.38 * smooth(y, 1.66, 1.69)), beard[:, 2])
    turn = np.radians(np.interp(aside, [0, 0.006, 0.02, 0.036, 0.055, 0.07], [8, 34, 60, 52, 24, 10]))
    lip = np.stack([side * np.sin(turn), -np.cos(turn), np.zeros_like(x)], 1)
    upper = smooth(y, np.interp(aside, [0, 0.03, 0.05], [1.606, 1.604, 1.594]), np.interp(aside, [0, 0.03, 0.05], [1.612, 1.612, 1.612])) * smooth(z, 0.072, 0.09) * (1 - smooth(aside, 0.05, 0.068))
    back = np.stack([np.zeros_like(x), np.full_like(x, -0.3), np.full_like(x, -1.0)], 1)
    over = smooth(y, 1.718, 1.74) * (1 - smooth(z, 0.03, 0.06))
    d = unit(unit(beard) * (1 - upper)[:, None] + lip * upper[:, None])
    d = unit(d * (1 - over)[:, None] + unit(back) * over[:, None])
    return unit(d - looks * (d * looks).sum(1, keepdims=True))


def turned(d, looks, by):
    """`d` turned about `looks`, radians."""
    return d * np.cos(by)[:, None] + np.cross(looks, d) * np.sin(by)[:, None]


def strands(rng, tree, at, looks, roots, chances, spread):
    """Where hairs lie that have their roots at the texels `roots`: of each of their points its place and its way; each drawn to its lock."""
    steps = int(LONG[1] / STEP)
    p = at[roots] + rng.normal(0, spread, (len(roots), 3))
    locks = at[rng.choice(roots, max(1, int(len(roots) / 6)), replace=False)]
    _, mine = cKDTree(locks).query(p)
    q = locks.copy()
    path, ways = [], []
    for i in range(steps):
        for k, its in enumerate((p, q)):
            _, n = tree.query(its)
            up = looks[n]
            its -= up * ((its - at[n]) * up).sum(1, keepdims=True)  # (on him)
            d = way(its, up)
            d = turned(d, up, sum(c(its) * much for c, (_, much) in zip(chances, ASTRAY)))
            if k == 0:
                pull = q[mine] - its
                pull -= up * (pull * up).sum(1, keepdims=True)
                pull -= d * (pull * d).sum(1, keepdims=True)
                d = unit(d * STEP + pull * LOCKS['draw'] * (0.3 + 1.4 * i / steps))
                path.append(its.copy())
                ways.append(d.copy())
            its += d * STEP
    return np.stack(path, 1), np.stack(ways, 1), mine


def combed(page, told, body, seed=1928):
    """Draws it on his finer page `told` (its bytes: mid grey where that does not differ from his page), which is as wide as it is to be."""
    size = told.shape[0]
    rng = np.random.default_rng(seed)
    base, hair = greyed(dressed(page, body), body)
    its, face, shares = body.texels(size, 2.5 * size / 4096, body.hairy)
    at, looks = body.on(body.at, face, shares, body.hairy), unit(body.on(body.looks, face, shares, body.hairy))
    x = (its % size + 0.5) / size * page.shape[0] - 0.5
    y = (its // size + 0.5) / size * page.shape[0] - 0.5
    read = lambda f: ndimage.map_coordinates(f, [y, x], order=1, mode='nearest')
    was = np.stack([read(base[..., k]) for k in range(3)], 1)  # as a shader reads it
    shown = was + told.reshape(-1, 3)[its] / 255 - MID
    light = shown @ LUM
    space = Field(at)
    aside = np.abs(at[:, 0] - MIDDLE)
    low = under_cheek(at) + np.where(at[:, 0] < MIDDLE, 0.016 * (1 - smooth(at[:, 2], 0.045, 0.056)), 0) + 0.0017 * space.chance(rng, 0.004)(at) + 0.001 * space.chance(rng, 0.0016)(at)  # (no beard begins in a line)
    left = at[:, 0] > MIDDLE
    ear = at[:, 2] < np.where(left | (at[:, 1] < EARS['low']), EARS['left'], EARS['right'])
    drawn = (shown[:, 0] - shown[:, 2]) / np.maximum(0.01, shown[:, 0])
    close = space.evened(at, np.stack([light, drawn], 1), np.ones(len(at)), 0.002)(at)
    lips = (aside < LIPS['aside']) & (at[:, 1] > LIPS['low']) & (at[:, 1] < LIPS['high']) & (at[:, 2] > LIPS['before']) & (close[:, 1] > 0.27)
    about = space.evened(at, np.stack([light, drawn], 1), np.ones(len(at)), 0.005)(at)
    pale = smooth(about[:, 0], 0.2, 0.3) * (1 - smooth(about[:, 1], 0.24, 0.34))
    chin = (aside < 0.056) & (at[:, 1] < 1.60) & (at[:, 1] > 1.49) & (at[:, 2] > 0.075)
    shirt = (at[:, 2] < 0.075) & (at[:, 1] < 1.603 - 0.75 * (at[:, 2] - 0.005))
    beard = (low > 0) & ~ear & ~lips & ~shirt & ((np.maximum(read(hair), pale) > 0.5) | chin) & (at[:, 1] < 1.765)

    # what is under the hairs: a skin, and hair that is no lump any more
    face = ~ear & ~shirt & (at[:, 1] > 1.60)
    skin = ~beard & face & (close[:, 1] > 0.33) & (drawn > 0.3) & (drawn < 0.62) & (light > 0.25)
    near, wide = space.evened(at, shown, skin + 1e-9, 0.007), space.evened(at, shown, skin + 1e-9, 0.02)
    is_near = np.clip(space.evened(at, skin.astype(float), np.ones(len(at)), 0.007)(at)[:, 0] / 0.08, 0, 1)[:, None]
    flesh = near(at) * is_near + wide(at) * (1 - is_near)
    # (on his left a cheek had gone grey with the beard: that is skin as well)
    gone_grey = left & face & ~beard & ~lips & (low < 0)
    temple = 0.029 - 0.5 * np.clip(at[:, 1] - 1.715, 0, 0.03)  # (behind that is the hair before his ear)
    gone_grey = gone_grey * smooth((flesh[:, 0] - flesh[:, 2]) / flesh[:, 0] - close[:, 1], 0.02, 0.07) * smooth(at[:, 2], temple, temple + 0.005) * (1 - smooth(at[:, 1], 1.75, 1.757)) * (1 - eye_made_anew(at, body.eyes))
    broad = space.evened(at, shown, beard + 1e-7, 0.0055)(at)  # as light as it is there, and of that colour
    broad = (broad @ LUM)[:, None] * WHITE / (WHITE @ LUM)
    lumps = np.clip(light / np.maximum(0.03, broad @ LUM), 0.35, 1.5)
    lumps = space.evened(at, lumps, np.ones(len(at)), 0.0012)(at)[:, 0]
    far = cKDTree(at[beard]).query(at, distance_upper_bound=0.03)[0]  # metres past its edge...
    deep = cKDTree(at[skin | (gone_grey > 0.5)]).query(at, distance_upper_bound=0.03)[0]  # ...and within it, from where skin begins (and not from the hair over his ears)
    deep = np.where(np.isfinite(deep), deep, 0.03)
    tone = broad * (1 + (lumps - 1) * CRACKS)[:, None]
    full = smooth(deep, -0.0005, 0.0045) * beard
    under = flesh * 0.92 * (1 - full)[:, None] + tone * 0.8 * full[:, None]

    # the hairs, one layer on another
    tree = cKDTree(at)
    its_tone, sure = np.ones(len(at)) * 0.8, np.zeros(len(at))  # how light it is there, of its tone; and how much of it is hair
    past = (far < THIN) & face & ~beard & ~lips & (low > -THIN)
    likely = np.where(beard, 0.35 + 0.65 * smooth(deep, 0, 0.004), np.where(past, 0.16 * np.exp(-far / 0.0032), 0))
    area = np.ones(len(at))
    likely /= likely.sum()
    texel = np.median(tree.query(at, k=2)[0][:, 1])
    for layer in range(LAYERS):
        chances = [space.chance(rng, wide) for wide, _ in ASTRAY]
        roots = rng.choice(len(at), MANY, p=likely)
        path, ways, mine = strands(rng, tree, at, looks, roots, chances, texel * 0.3)
        many, steps = path.shape[:2]
        wide = rng.choice([w for w, _ in WIDE], many, p=[m for _, m in WIDE])
        long = rng.uniform(*LONG, many) * np.where(beard[roots], 1, 0.55)
        light_of = np.exp(rng.normal(0, APART, many)) * np.exp(rng.normal(0, LOCKS['light'], mine.max() + 1))[mine]
        gone = (np.arange(steps)[None, :] * STEP) / long[:, None]  # of a hair, from its root to its end
        on = gone <= 1
        who, _ = np.nonzero(on)
        p, d, gone = path[on], ways[on], gone[on]
        off, n = tree.query(p, k=12, distance_upper_bound=0.0016)
        got = np.isfinite(off)
        who, n, p, d, gone = np.repeat(who[:, None], 12, 1)[got], n[got], np.repeat(p[:, None], 12, 1)[got], np.repeat(d[:, None], 12, 1)[got], np.repeat(gone[:, None], 12, 1)[got]
        to = at[n] - p
        along = (to * d).sum(1)
        across = np.linalg.norm(to - d * along[:, None], axis=1)
        half = wide[who] / 2 * (1 - 0.55 * smooth(gone, 0.6, 1))
        cover = np.clip((half + texel / 2 - across) / texel, 0, 1) * np.minimum(1, 2 * half / texel + 0.25) * (np.abs(along) < STEP) * (1 - smooth(gone, 0.75, 1)) * smooth(gone, 0, 0.08)
        cover *= np.where(beard[n], 1, np.exp(-np.maximum(0, far[n] - 0.002) / np.where(lips[n], 0.0012, 0.004))) * ~ear[n] * ~shirt[n]
        round_ = 1 - 0.1 * np.minimum(1, across / np.maximum(half, 1e-6)) ** 2
        its_light = light_of[who] * round_ * (0.94 + 0.08 * smooth(gone, 0, 0.5))
        order = np.argsort(cover)
        best, tones = np.zeros(len(at)), np.zeros(len(at))
        best[n[order]], tones[n[order]] = cover[order], its_light[order]
        shade = space.evened(at, best, np.ones(len(at)), 0.0009)(at)[:, 0]  # (what lies under a hair, and beside it, is in its shadow)
        its_tone *= 1 - 0.14 * np.clip(shade - best * 0.5, 0, 1)
        its_tone += (tones - its_tone) * best
        sure += (1 - sure) * best
    off, n = tree.query(at, k=9)
    w = np.exp(-((off / SOFT) ** 2) / 2)
    its_tone = (its_tone[n] * w).sum(1) / w.sum(1)
    mean = space.evened(at, its_tone, beard + 1e-7, 0.006)(at)[:, 0]
    its_tone = 1 + (its_tone / np.maximum(0.2, mean) - 1) * DEEP
    hairs = np.where(beard[:, None], tone, broad) * its_tone[:, None]
    wanted = under + (hairs - under) * sure[:, None]
    there = beard | (sure > 0.01)
    now = shown.copy()
    now[there] = wanted[there]
    there = gone_grey > 0.01  # the cheek that had gone grey is the skin that is beside it, with what is painted on the other one
    other = cKDTree(at).query(np.stack([2 * MIDDLE - at[there, 0], at[there, 1], at[there, 2]], 1))[1]
    pores = np.where(skin[other, None], np.clip(light[other] / np.maximum(0.05, flesh[other] @ LUM), 0.8, 1.2)[:, None], 1)
    now[there] += (flesh[there] * pores - now[there]) * (gone_grey * (1 - sure))[there, None]
    off = now - was
    off[(now == shown).all(1)] = np.nan
    new = ~np.isnan(off[:, 0])
    told.reshape(-1, 3)[its[new]] = np.clip(np.round((off[new] + MID) * 255), 0, 255).astype(np.uint8)
    return at, looks, shown, now, beard


def seen(at, looks, tone, side, wide=0.3, size=900):
    """His head as it is painted, looked at from his left (1) or his right (-1) and a little from before, without any light: a picture (0..1) `wide` metres across."""
    turn = np.radians(58) * side
    right, to = np.array([np.cos(turn), 0, -np.sin(turn)]), np.array([np.sin(turn), 0, np.cos(turn)])
    faces = looks @ to > 0.05
    p, tone = at[faces], tone[faces]
    x, y = ((p @ right + wide / 2) / wide * size).astype(int), ((1.76 - p[:, 1]) / wide * size).astype(int)
    on = (x >= 0) & (x < size) & (y >= 0) & (y < size)
    order = np.argsort((p @ to)[on])  # (what is nearest is put there last)
    out, there = np.zeros((size, size, 3)), np.zeros((size, size))
    out[y[on][order], x[on][order]] = tone[on][order]
    there[y[on], x[on]] = 1
    near = ndimage.distance_transform_edt(there == 0, return_indices=True)
    return np.where((near[0] < 2.5)[..., None], out[tuple(near[1])], 0)
