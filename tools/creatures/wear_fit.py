"""
One level of detail of a shipped model fitted to the originals it is to wear (tools/creatures/wear.py): cut along the edges of their islands (wear_cut.py),
each corner placed on its own, and the result held against the originals themselves. Where the colour a triangle now shows is not the one the original has
there (an island's finger that never came to the triangle's rim, a texture that bends within it), the mesh is made finer and cut again. A triangle of the
shipped mesh that no cutting brings right (the generator cut fur and folds into islands smaller than a pixel) is left whole, and has a picture of its own
(`apart`; wear_anew.py): the original's colours, laid out for that triangle.
"""

from __future__ import annotations

import numpy as np
from scipy.ndimage import uniform_filter
from scipy.sparse import coo_matrix
from scipy.sparse.csgraph import connected_components
from scipy.spatial import cKDTree

import s7m
import wear_pelt
from wear_cut import Mesh, cut, faced, welded
from wear_seams import closed

EVERY, HELD = 120, (4, 16)  # dots (wear_source.py, GRAIN) of a triangle to each place in it that is held against the original; and how many places, at the least and the most
OFF = 0.1  # of white to black: a colour farther off than this, meaned over what a pixel of the game covers there, shows,
SLIPS = 8.0, 1.25  # if it is from another island, or from so many dots away on its own, or pixels: a texture that has slid by less shows nothing amiss
GAP = 1.5  # texels: what lies farther than this outside the islands of an original is a plate of one colour, on fur as plain as a patch:
PLAIN = 0.15  # where what is due there is so much lighter or darker than it, as a share of its own light
BESIDE = 0.5  # of a pixel: a colour that lies so near where it is due is not seen to be off
SHOWS = 40, 2.5  # and so many dots of it in one triangle, and pixels, have it cut finer,
FINEST = 300, 10.0  # if it has this many
CLOSE = 0.03  # what is off by so much shows to who looks closely; and a triangle of the shipped mesh
STUBBORN = 0.08, 0.3  # of which so much is, of its own size, and so many pixels, once all is cut, is laid anew;
SPLINTER = 1.0  # and one with a cut piece of so many pixels most of which is;
PAINTED = 0.01  # but none of which so much is the painter's
SPECK = 4.0  # pixels: a triangle no larger, which the passes let be, is asked by itself whether it shows what lies there (a sliver at an island's rim, its corners
BETTER = 0.6  # laid past the end of it), and is laid at the place its middle has, or drawn in toward it, if that brings it so much nearer
WITHIN = np.random.default_rng(4).dirichlet(np.ones(3), 16)  # (where in a triangle it is asked)
EYED = 0.3, 2  # about an eye: how large what may be amiss is against what may be elsewhere, across; and how many passes more it has
SOME = 300  # triangles of a shell by which it is told which original it was cut from
ALL_OVER = 48  # places on a triangle at which it is asked whether any of it is the painter's


def seen_as(tex, wide=5.0):
    """A texture as it is compared: each texel the mean of what a pixel of the game covers about it, `wide` texels across (or five, if that is more), 0..1."""
    by = max(1, int(wide / 5.0))
    tex = np.asarray(tex, np.float32) / 255
    if by > 1:
        h, w = tex.shape[0] // by * by, tex.shape[1] // by * by
        tex = tex[:h, :w].reshape(h // by, by, w // by, by, -1).mean((1, 3))
    return uniform_filter(tex, (*[max(5, int(round(wide / by)))] * 2, 1))


def colour(tex, uv):
    h, w = tex.shape[:2]
    return tex[np.clip(((1.0 - uv[:, 1]) * h).astype(int), 0, h - 1), np.clip((uv[:, 0] * w).astype(int), 0, w - 1)]


def _each(pictures, who, uv):
    """The colours at `uv` (T, K, 2), each triangle's on the picture of the original it is of."""
    out = np.zeros((*uv.shape[:2], 3), np.float32)
    for k in np.unique(who):
        here = who == k
        out[here] = colour(pictures[k], uv[here].reshape(-1, 2)).reshape(-1, uv.shape[1], 3)
    return out


def told(laid, lod):
    """Which original each triangle is of (`shells`); but what hangs on the bones `laid.handmade` (a jar, a stone or a sword in a fist: the fist's skin lies
    nearest to it) is of none, and what hangs on those of `laid.hung` is of the original they carry."""
    whose = shells(laid, lod)
    for source, bones in laid.hung:
        whose[borne(lod['bi'], lod['bw'], bones)[lod['tris']].all(1)] = source
    whose[borne(lod['bi'], lod['bw'], laid.handmade)[lod['tris']].all(1)] = -2
    return whose


def borne(bi, bw, bones):
    """Which points hang by more than half on the bones of these numbers."""
    return (bw * np.isin(bi, bones)).sum(-1) > 0.5 * bw.sum(-1)


def shells(laid, lod):
    """Which original each triangle is of, told shell by shell: -2 for the shells none lies under (a charm, a tongue, a blade: the repository's code made
    them), else the number of the one it lies on, where a creature's pieces stand apart, or -1, whichever is nearest at every place."""
    if laid.parted:
        return laid.parted(lod)
    first, of = welded(lod['pos'])
    f = of[lod['tris']]
    ends = np.concatenate([f[:, 0], f[:, 1]]), np.concatenate([f[:, 1], f[:, 2]])
    count, shell = connected_components(coo_matrix((np.ones(len(ends[0]), np.int8), ends), shape=(len(first), len(first))), directed=False)
    shell = shell[f[:, 0]]
    mid, way = lod['pos'][lod['tris']].mean(1), _unit(lod['nrm'][lod['tris']].mean(1))
    if laid.told:
        said = laid.told(mid) + 2
        votes = np.zeros((count, int(said.max()) + 1))
        np.add.at(votes, (shell, said), 1.0)
        return votes.argmax(1)[shell] - 2
    if laid.apart:
        rough, whose, r = laid.roughly(mid), np.full(count, -2), np.random.default_rng(7)
        slack = np.array([s.rough.apart for s in laid.sources])
        for k in range(count):
            on = np.flatnonzero(shell == k)
            far = np.median(rough[on], 0)
            some = on if len(on) <= SOME else r.choice(on, SOME, replace=False)
            off = {j: float(np.median(laid.sources[j].asked(mid[some], way[some])[0])) for j in np.flatnonzero(far - 2.0 * slack <= far.min())}
            best = min(off, key=off.get)
            if off[best] <= laid.reach:
                whose[k] = best
        return whose[shell]
    far = laid.look(mid, way).far
    return np.array([-2 if np.median(far[shell == k]) > laid.reach else -1 for k in range(count)])[shell]


def _unit(n):
    return n / np.maximum(np.linalg.norm(n, axis=-1, keepdims=True), 1e-9)


def _near(eyes, about):
    """What the cut's measures are times at a place: less about the `eyes`, which a face is known by and is looked at in."""
    tree = cKDTree(np.asarray(eyes, float))
    return lambda p: np.where(tree.query(p)[0] < about, EYED[0], 1.0)


def four(bi, bw, share):
    """The bones of a point between three others: each corner's four by its share, the four heaviest kept and brought to one."""
    n = len(share)
    whole = np.zeros((n, int(bi.max()) + 1))
    np.add.at(whole, (np.repeat(np.arange(n), 12), bi.reshape(-1)), (bw * share[:, :, None]).reshape(-1))
    order = np.argsort(-whole, 1, kind='stable')[:, :4]
    bones, w = np.zeros((n, 4), int), np.zeros((n, 4))
    bones[:, :order.shape[1]], w[:, :order.shape[1]] = order, np.take_along_axis(whole, order, 1)
    bones[w <= 0] = 0
    return bones, w / w.sum(1, keepdims=True)


class Worn:
    """A level cut and placed, corner by corner: `tri` the shipped triangle each lies in, `share` its corners' shares of that one's, `pos`, `nrm`; `source`
    which original it wears (-1: none), `uv` where on it (v up), `old` where on the page it was built with; `way`: what a place is asked for by (`faced`).
    `off`: how far its colours are from the originals', in the mean; `pictures` are those as they are compared (`seen_as`), `own` as they are, `gaps` how far each
    of their texels lies from what is of the body (wear_sheet.py). `pixel`: the
    metres a pixel of the game covers where the level is seen from the nearest. What is of the originals `anew` (their numbers) has a picture of its own
    (`apart`; wear_anew.py) and is left whole, but for what the cut of its neighbour took of it. `whose`: which original a triangle is asked of (-1: the
    nearest). `eyes`: where they are and how far about them the cut is as fine as if it were seen from nearer (`EYED`)."""

    def __init__(self, lod, laid, pictures, own, gaps, least, passes, box, pixel=0.0, anew=(), eyes=None):
        self.lod, self.laid = lod, laid
        self.near = near = _near(*eyes) if eyes and len(eyes[0]) else None
        last, self.gaps = passes - 1 + (EYED[1] if near else 0), gaps
        dot = pixel * laid.dots  # dots to a pixel
        self.slips, self.every = max(SLIPS[0], SLIPS[1] * dot), max(EVERY, dot ** 2)
        self.beside = BESIDE * pixel
        shows, finest = max(SHOWS[0], SHOWS[1] * dot ** 2), max(FINEST[0], FINEST[1] * dot ** 2)
        whose = told(laid, lod)
        left = self._left(whose, anew)
        aside = self._aside(whose, left)
        left[aside] = -1
        theirs, ours = np.flatnonzero((whose > -2) & (left < 0) & ~aside), np.flatnonzero((whose == -2) | (left >= 0) | aside)
        self.off, tri, share, source, uv = 0.0, np.zeros(0, int), np.zeros((0, 3, 3)), np.zeros(0, int), np.zeros((0, 3, 2))
        if len(theirs):
            mesh = Mesh(lod['pos'], lod['nrm'], lod['tris'][theirs], whose[theirs])
            kept, seen, first = None, None, 0
            for go in range(last + 1):
                tri, share, on, of = cut(laid, mesh, least, first, near)
                pos, nrm = self._ask(theirs[tri], share)
                uv = laid.places(on, pos, nrm)
                new = (tri, share, of, uv, *self._held(pictures, own, on, pos, nrm, uv, mesh.of[mesh.F[of, 0]]))
                kept, seen = (new, on) if kept is None else ([np.concatenate(v) for v in zip(kept, new)], seen.and_(on))
                tri, share, of, uv, off, large, amiss, close = kept
                self.off = float((off * large).sum() / max(large.sum(), 1e-9))
                wrong, whole = (np.bincount(of, v, minlength=len(mesh.F)) for v in (amiss, large))
                fine = near(mesh.W[mesh.F].mean(1)) if near else np.ones(len(mesh.F))
                again = np.flatnonzero((wrong > shows * fine ** 2) & (whole > finest * fine ** 2) & ((go < passes - 1) | (fine < 1.0)))
                if not len(again) or go == last:
                    break
                mesh.finer(again)  # (what stayed whole keeps how it was cut: only the rest is asked again)
                first = int(mesh.whole.sum())
                stays, number = mesh.whole[of], np.cumsum(mesh.whole) - 1
                kept, seen = [number[v[stays]] if v is of else v[stays] for v in kept], seen[stays]
            tri = theirs[tri]
            stubborn, whole = self._stubborn(tri, seen.source, large, close, dot, self._painted(seen.source, tri, share))
            stays = ~np.isin(tri, stubborn)
            tri, share, of, uv, large, seen = tri[stays], share[stays], of[stays], uv[stays], large[stays], seen[stays]
            self._specks(pictures, own, seen, *self._ask(tri, share), uv, np.flatnonzero(large < SPECK * dot ** 2), mesh.of[mesh.F[of, 0]])
            source, ours, left[stubborn] = seen.source, np.concatenate([ours, stubborn]), whole
        tri, share = np.concatenate([tri, ours]), np.concatenate([share, np.tile(np.eye(3), (len(ours), 1, 1))])
        apart = np.concatenate([np.zeros(len(source), bool), left[ours] >= 0])
        source, uv = np.concatenate([source, left[ours]]), np.concatenate([uv, np.zeros((len(ours), 3, 2))])
        self.pos, (self.tri, self.source, self.apart, self.share, self.uv) = closed(self._at(tri, share)[0], box, [tri, source, apart, share, uv])
        self.nrm, self.way = self._at(self.tri, self.share)[1], self._ask(self.tri, self.share)[1]
        self.whose = whose[self.tri]
        self.old = np.einsum('tcv,tvd->tcd', self.share, lod['uv'][lod['tris'][self.tri]])

    def _left(self, whose, anew):
        """The original of each triangle that is left whole, -1 for the others."""
        out = np.full(len(whose), -1)
        if len(anew):
            out[:] = whose
            any_ = np.flatnonzero(whose == -1)
            mid = self.lod['tris'][any_]
            out[any_] = self.laid.look(self.lod['pos'][mid].mean(1), _unit(self.lod['nrm'][mid].mean(1))).source
            out[~np.isin(out, anew)] = -1
        rest = np.flatnonzero((whose > -2) & (out < 0))
        of = self.lod['tris'][rest]
        out[rest] = wear_pelt.under(self.laid, self.lod['pos'][of].astype(float), self.lod['nrm'][of].astype(float), whose[rest])
        return out

    def _aside(self, whose, left):
        """Of the triangles that would be `left` whole, those with a place on them that is none of the original's (wear_set.py, `but_for`): the painter has all of
        such a one. (No cut goes round what he did there, and shells of one kind share a picture: what is dark on one dome is not on the others.)"""
        out, some = np.zeros(len(whose), bool), np.flatnonzero(left >= 0)
        if getattr(self.laid, 'ours', None) is None or not len(some):
            return out
        share = np.concatenate([np.eye(3), np.random.default_rng(2).dirichlet(np.ones(3), ALL_OVER)])
        pos, nrm = (np.einsum('sc,tcd->tsd', share, self.lod[v][self.lod['tris'][some]]).reshape(-1, 3) for v in ('pos', 'nrm'))
        none = self.laid.look(pos, _unit(nrm), np.repeat(whose[some], len(share))).source < 0
        out[some] = (none & np.asarray(self.laid.ours(pos), bool)).reshape(len(some), -1).any(1)
        return out

    def _at(self, tri, share):
        of = self.lod['tris'][tri]
        return np.einsum('tcv,tvd->tcd', share, self.lod['pos'][of]), _unit(np.einsum('tcv,tvd->tcd', share, self.lod['nrm'][of]))

    def _ask(self, tri, share):
        """As `_at`, but the ways to ask for them by (wear_cut.py, `faced`)."""
        pos, nrm = self._at(tri, share)
        own = self.lod['pos'][self.lod['tris'][tri]]
        return pos, faced(nrm, np.cross(own[:, 1] - own[:, 0], own[:, 2] - own[:, 0])[:, None])

    def _held(self, pictures, own, on, pos, nrm, uv, whose):
        """For each triangle: how far its colours are from those the original has there, in the mean; how many dots it has; how many of them show it, and how many
        do to who looks closely (`CLOSE`)."""
        large = 0.5 * np.linalg.norm(np.cross(pos[:, 1] - pos[:, 0], pos[:, 2] - pos[:, 0]), axis=1) * self.laid.dots ** 2
        fine = self.near(pos.mean(1)) if self.near else np.ones(len(pos))
        n = np.clip(np.ceil(large / (self.every * fine ** 2)).astype(int), *HELD)
        t = np.repeat(np.arange(len(pos)), n)
        r = np.random.default_rng(1).random((len(t), 2))
        s = np.sqrt(r[:, 0])
        share = np.stack([1 - s, s * (1 - r[:, 1]), s * r[:, 1]], 1)
        way = _unit(np.einsum('nk,nkd->nd', share, nrm[t]))
        there = self.laid.look(np.einsum('nk,nkd->nd', share, pos[t]), way, whose[t])
        mine = np.einsum('nk,nkd->nd', share, uv[t])
        slid = np.linalg.norm(there.uv - mine, axis=1) / on.per[t] * self.laid.dots
        amiss = (there.source >= 0) & (on.source[t] >= 0) & ((there.source != on.source[t]) | (slid > self.slips * fine[t]))
        d = np.zeros(len(t))
        for k in np.unique(on.source[on.source >= 0]):
            for j in np.unique(there.source[there.source >= 0]):
                both = np.flatnonzero((on.source[t] == k) & (there.source == j))
                shown = colour(pictures[k], mine[both])
                d[both] = np.abs(shown - colour(pictures[j], there.uv[both])).mean(1)
                both, shown = both[amiss[both]], shown[amiss[both]]
                for step in self._about(way[both], self.beside * fine[t[both]]):  # (what lies half a pixel off is not seen to)
                    off = there.uv[both] + np.einsum('nij,nj->ni', there.map[both], step)
                    d[both] = np.minimum(d[both], np.abs(shown - colour(pictures[j], off)).mean(1))
        shows, close = (amiss & (d > least) for least in (OFF, CLOSE))
        close |= self._plain(pictures, own, on.source[t], mine, there)
        return np.bincount(t, d, minlength=len(pos)) / n, large, *(np.bincount(t, v, minlength=len(pos)) / n * large for v in (shows, close))

    def _plain(self, pictures, own, whose, uv, there):
        """Which of the places at `uv` lie between the islands of their original, where the body (`there`) has what can be told from one colour: fur, folds, scales.
        However near such a place lies to where it is due, it has none of what is on the body there."""
        out = np.zeros(len(uv), bool)
        for k in np.unique(whose[whose >= 0]):
            here = np.flatnonzero((whose == k) & (there.source >= 0))
            here = here[colour(self.gaps[k], uv[here])[:, 0] > GAP] if self.gaps[k] is not None else here[:0]
            for j in np.unique(there.source[here]):
                some = here[there.source[here] == j]
                due, mean = colour(own[j], there.uv[some]) / 255.0, colour(pictures[j], there.uv[some]).mean(1)
                out[some] = np.abs(colour(own[k], uv[some]) / 255.0 - due).mean(1) > PLAIN * np.maximum(mean, 0.05)
        return out

    @staticmethod
    def _about(way, far):
        """Four steps, each so `far`, along the skin that faces that `way`."""
        a = np.cross(way, np.where(np.abs(way[:, 1:2]) < 0.9, [[0.0, 1.0, 0.0]], [[1.0, 0.0, 0.0]]))
        a = _unit(a) * far[:, None]
        b = np.cross(way, a)
        return a, -a, b, -b

    def _painted(self, source, tri, share):
        """Which cut pieces are the painter's because a creature's module says so (wear_set.py, `but_for`), not because nothing was found under them."""
        out, none = np.zeros(len(source), bool), np.flatnonzero(source < 0)
        if getattr(self.laid, 'ours', None) is not None and len(none):
            out[none] = self.laid.ours(self._at(tri[none], share[none])[0].mean(1))
        return out

    def _stubborn(self, tri, source, large, amiss, dot, painted):
        """The triangles of the shipped level that still show what is not due there, and the original most of each is of. `tri`: which of them each cut piece lies
        in; `large`, `amiss`: how many dots that has, and how many show it. One that has some of the painter's on it (`painted`) stays cut, along its edge."""
        size, count = len(self.lod['tris']), len(self.laid.sources)
        whole, much, of = np.bincount(tri, large, size), np.bincount(tri, amiss, size), source >= 0
        most = np.bincount(tri[of] * count + source[of], large[of], size * count).reshape(size, count)
        dots = (dot * (self.near(self.lod['pos'][self.lod['tris']].mean(1)) if self.near else np.ones(size))) ** 2  # to a pixel
        splinter = (amiss > 0.5 * large) & (large > SPLINTER * dots[tri])
        few = (much > np.maximum(STUBBORN[0] * whole, STUBBORN[1] * dots)) | (np.bincount(tri, splinter, size) > 0)
        few = np.flatnonzero(few & (most.sum(1) > 0.5 * whole) & (np.bincount(tri, large * painted, size) < PAINTED * whole))
        return few, most[few].argmax(1)

    def _specks(self, pictures, own, on, pos, nrm, uv, few, whose):
        """Of the `few` small triangles, those that show something else than what lies at their middle are laid there anew: `uv` and `on` are changed."""
        shown = lambda who, at: _each(own, who, np.einsum('kc,tcd->tkd', WITHIN, at)).mean(1) / 255  # noqa: E731
        few = few[on.source[few] >= 0]
        there = self.laid.look(pos[few].mean(1), _unit(nrm[few].mean(1)), whose[few])
        few, there = few[there.source >= 0], there[there.source >= 0]
        asked = _each(pictures, there.source, there.uv[:, None])[:, 0]
        off = np.abs(shown(on.source[few], uv[few]) - asked).mean(1)
        amiss = off > OFF
        some = np.flatnonzero(amiss)  # (what runs across it, a brow or the rim of an eye, is not amiss: held place by place against what is due there)
        if len(some):
            at, way = (np.einsum('kc,tcd->tkd', WITHIN, v[few[some]]).reshape(-1, 3) for v in (pos, nrm))
            due = self.laid.look(at, _unit(way), np.repeat(whose[few[some]], len(WITHIN)))
            mine = np.einsum('kc,tcd->tkd', WITHIN, uv[few[some]]).reshape(-1, 2)
            have = np.repeat(on.source[few[some]], len(WITHIN))
            d = np.abs(_each(pictures, have, mine[:, None])[:, 0] - _each(pictures, np.maximum(due.source, 0), due.uv[:, None])[:, 0]).mean(1)
            amiss[some] = np.where(due.source >= 0, d, 0.0).reshape(len(some), -1).mean(1) > OFF
        few, there, asked, off = few[amiss], there[amiss], asked[amiss], off[amiss]
        if not len(few):
            return
        laid, mid = self.laid.places(there, pos[few], nrm[few]), there.uv[:, None]
        ways = np.stack([mid + t * (laid - mid) for t in (1.0, 0.5, 0.2)])
        offs = np.stack([np.abs(shown(there.source, at) - asked).mean(1) for at in ways])
        best = offs.argmin(0)
        better = np.flatnonzero(offs.min(0) < BETTER * off)
        uv[few[better]] = ways[best[better], better]
        for k in ('source', 'island', 'uv', 'map', 'per', 'far'):
            getattr(on, k)[few[better]] = getattr(there, k)[better]

    def _parts(self):
        """The part each corner is of: of those of the shipped triangle it lies in, the one it lies nearest to. So a triangle astride a joint still joins the
        two, as the shipped one did: it is what closes the stump once a blade has taken the limb (skinCut in src/render/shaders/skin.ts)."""
        of = self.lod['part'][self.lod['tris'][self.tri]]
        near = np.round(np.einsum('tck,tkj->tcj', self.share, (of[:, :, None] == of[:, None, :]).astype(float)), 3)
        return np.where(near >= near.max(2, keepdims=True), of[:, None, :], of.max() + 1).min(2)

    def vertices(self, uv, morphs, box, was=False):
        """The level as arrays to write, one vertex to every corner that differs in anything the file keeps, in the order the triangles first name them; and
        its morphs' offsets likewise. `was`: with where each corner lay on the page the body was painted on."""
        n = len(self.tri) * 3
        share, of, lod = self.share.reshape(n, 3), np.repeat(self.lod['tris'][self.tri], 3, 0), self.lod
        bi, bw = four(lod['bi'][of], lod['bw'][of], share)
        out = {'pos': self.pos.reshape(n, 3), 'nrm': self.nrm.reshape(n, 3), 'uv': uv.reshape(n, 2), 'ao': (lod['ao'][of] * share).sum(1), 'bi': bi, 'bw': bw,
               'part': self._parts().reshape(n)}
        if was:
            out['was'] = self.old.reshape(n, 2)
        moved = [np.einsum('nk,nkd->nd', share, m[of]) for m in morphs]
        fine = [(out['nrm'], 127), (out['uv'], 65535), (out['ao'][:, None], 255), (bw, 255)] + ([(out['was'], 65535)] if was else []) + [(m, 1e5) for m in moved]
        key = np.concatenate([s7m.quantise_positions(out['pos'], box), bi, out['part'][:, None]] + [np.round(v * by) for v, by in fine], 1).astype(np.int64)
        _, first, corner = np.unique(key, axis=0, return_index=True, return_inverse=True)
        order = np.argsort(first)
        rank = np.empty(len(order), int)
        rank[order] = np.arange(len(order))
        keep = first[order]
        out = {k: v[keep] for k, v in out.items()}
        t = rank[corner.reshape(-1)].reshape(-1, 3)
        out['tris'] = t[(t[:, 0] != t[:, 1]) & (t[:, 1] != t[:, 2]) & (t[:, 0] != t[:, 2])]
        return out, [m[keep] for m in moved]
