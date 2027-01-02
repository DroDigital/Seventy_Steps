"""
One level of detail of a shipped model fitted to the originals it is to wear (tools/creatures/wear.py): cut along the edges of their islands (wear_cut.py),
each corner placed on its own, and the result held against the originals themselves. Where the colour a triangle now shows is not the one the original has
there (an island's finger that never came to the triangle's rim, a texture that bends within it), the mesh is made finer and cut again.
"""

from __future__ import annotations

import numpy as np
from scipy.ndimage import uniform_filter
from scipy.sparse import coo_matrix
from scipy.sparse.csgraph import connected_components
from scipy.spatial import cKDTree

import s7m
from wear_cut import SLACK, Mesh, cut, faced, welded
from wear_seams import closed

EVERY, HELD = 120, 16  # dots (wear_source.py, GRAIN) of a triangle to each place in it that is held against the original, and how many places at the most
OFF = 0.1  # of white to black: a colour farther off than this, meaned over what a pixel of the game covers there, shows,
SLIPS = 8.0, 1.25  # if it is from another island, or from so many dots away on its own, or pixels: a texture that has slid by less shows nothing amiss
VOTED = False
LEAST_HELD = 4  # places of a triangle that are asked at the least
AMISS = 0.03  # what another place than is due counts for beside its colour, of white to black: on black cloth every place has the same colour, and is still wrong
BETTER_SO = 0.85  # (so much less amiss, that a triangle is laid elsewhere than the cut has it)
LEFT = 0.03  # what is off by so much is still seen for what it is by who looks closely,
STUBBORN = 0.08, 0.3  # and a triangle of the shipped mesh that has so much of it once all is cut, of its own size and of a pixel of the game, is laid anew (wear_anew.py)
SHOWS = 40, 2.5  # and so many dots of it in one triangle, and pixels, have it cut finer,
FINEST = 300, 10.0  # if it has this many
SPECK = 4.0  # pixels: a triangle no larger, which the passes let be, is asked by itself whether it shows what lies there (a sliver at an island's rim, its corners
BETTER = 0.6  # laid past the end of it), and is laid at the place its middle has, or drawn in toward it, if that brings it so much nearer
WITHIN = np.random.default_rng(4).dirichlet(np.ones(3), 16)  # (where in a triangle it is asked)
EYED = 0.3, 2  # about an eye: how large what may be amiss is against what may be elsewhere, across; and how many passes more it has
SOME = 300  # triangles of a shell by which it is told which original it was cut from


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
    nearest to it) is of none."""
    whose = shells(laid, lod)
    if laid.handmade:
        held = (lod['bw'] * np.isin(lod['bi'], laid.handmade)).sum(1) > 0.5 * lod['bw'].sum(1)
        whose[held[lod['tris']].all(1)] = -2
    return whose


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
    which original it wears (-1: none), `uv` where on it (v up), `old` where on the page it was built with. `off`: how far its colours are from the
    originals', in the mean; `pictures` are those as they are compared (`seen_as`), `own` as they are. `pixel`: the metres a pixel of the game covers where the level is seen from the nearest. What is of the originals `anew`
    (their numbers) has a picture of its own (`apart`; wear_anew.py) and is left whole, but for what the cut of its neighbour took of it. `whose`: which
    original a triangle is asked of (-1: the nearest). `eyes`: where they are and how far about them the cut is as fine as if it were seen from nearer (`EYED`)."""

    def __init__(self, lod, laid, pictures, own, least, passes, box, pixel=0.0, anew=(), eyes=None):
        self.lod, self.laid = lod, laid
        self.near = near = _near(*eyes) if eyes and len(eyes[0]) else None
        last = passes - 1 + (EYED[1] if near else 0)
        dot = pixel * laid.dots  # dots to a pixel
        self.slips, self.every = max(SLIPS[0], SLIPS[1] * dot), max(EVERY, dot ** 2)
        shows, finest = max(SHOWS[0], SHOWS[1] * dot ** 2), max(FINEST[0], FINEST[1] * dot ** 2)
        whose = told(laid, lod)
        left = self._left(whose, anew)
        theirs, ours = np.flatnonzero((whose > -2) & (left < 0)), np.flatnonzero((whose == -2) | (left >= 0))
        self.off, tri, share, source, uv = 0.0, np.zeros(0, int), np.zeros((0, 3, 3)), np.zeros(0, int), np.zeros((0, 3, 2))
        stubborn, most = np.zeros(0, int), np.zeros((len(lod['tris']), max(len(laid.sources), 1)))
        if len(theirs):
            mesh = Mesh(lod['pos'], lod['nrm'], lod['tris'][theirs], whose[theirs])
            kept, seen, first = None, None, 0
            for go in range(last + 1):
                tri, share, on, of = cut(laid, mesh, least, first, near)
                pos, nrm = self._ask(theirs[tri], share)
                uv = laid.places(on, pos, nrm)
                new = (tri, share, of, uv, *self._held(pictures, on, pos, nrm, uv, mesh.of[mesh.F[of, 0]]))
                kept, seen = (new, on) if kept is None else ([np.concatenate(v) for v in zip(kept, new)], seen.and_(on))
                tri, share, of, uv, off, large, amiss, left_ = kept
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
            whole_, bad = (np.bincount(tri, v, len(lod['tris'])) for v in (large, left_))
            stubborn = np.flatnonzero(bad > np.maximum(STUBBORN[0] * whole_, STUBBORN[1] * dot ** 2))
            most = np.zeros((len(lod['tris']), len(laid.sources)))
            np.add.at(most, (tri[seen.source >= 0], seen.source[seen.source >= 0]), large[seen.source >= 0])
            stubborn = stubborn[most[stubborn].sum(1) > 0.5 * whole_[stubborn]]
            stays = ~np.isin(tri, stubborn)
            tri, share, of, uv, large, seen = tri[stays], share[stays], of[stays], uv[stays], large[stays], seen[stays]
            self._specks(pictures, own, seen, *self._ask(tri, share), uv, np.flatnonzero(large < SPECK * dot ** 2), mesh.of[mesh.F[of, 0]])
            source = seen.source
        ours, whose_ = np.concatenate([ours, stubborn]), np.concatenate([left[ours], most[stubborn].argmax(1)])
        tri, share = np.concatenate([tri, ours]), np.concatenate([share, np.tile(np.eye(3), (len(ours), 1, 1))])
        apart = np.concatenate([np.zeros(len(source), bool), whose_ >= 0])
        source, uv = np.concatenate([source, whose_]), np.concatenate([uv, np.zeros((len(ours), 3, 2))])
        self.pos, (self.tri, self.source, self.apart, self.share, self.uv) = closed(self._at(tri, share)[0], box, [tri, source, apart, share, uv])
        self.nrm = self._at(self.tri, self.share)[1]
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
        return out

    def _at(self, tri, share):
        of = self.lod['tris'][tri]
        return np.einsum('tcv,tvd->tcd', share, self.lod['pos'][of]), _unit(np.einsum('tcv,tvd->tcd', share, self.lod['nrm'][of]))

    def _ask(self, tri, share):
        """As `_at`, but the ways to ask for them by (wear_cut.py, `faced`)."""
        pos, nrm = self._at(tri, share)
        own = self.lod['pos'][self.lod['tris'][tri]]
        return pos, faced(nrm, np.cross(own[:, 1] - own[:, 0], own[:, 2] - own[:, 0])[:, None])

    def _strewn(self, pos, nrm, whose):
        """Places strewn over each triangle and what of the originals lies there: how large each is, in dots; each place's triangle, its corners' shares, what is
        there; and how many places each has."""
        large = 0.5 * np.linalg.norm(np.cross(pos[:, 1] - pos[:, 0], pos[:, 2] - pos[:, 0]), axis=1) * self.laid.dots ** 2
        fine = self.near(pos.mean(1)) if self.near else np.ones(len(pos))
        n = np.clip(np.ceil(large / (self.every * fine ** 2)).astype(int), LEAST_HELD, HELD)
        t = np.repeat(np.arange(len(pos)), n)
        r = np.random.default_rng(1).random((len(t), 2))
        s = np.sqrt(r[:, 0])
        share = np.stack([1 - s, s * (1 - r[:, 1]), s * r[:, 1]], 1)
        there = self.laid.look(np.einsum('nk,nkd->nd', share, pos[t]), _unit(np.einsum('nk,nkd->nd', share, nrm[t])), whose[t])
        return large, fine, n, t, share, there

    def _shown(self, pictures, on, uv, t, share, there, fine):
        """At each of the places strewn over triangles that are laid `on` stretches, at `uv`: how far the colour shown is from the one due there, and whether
        it is another place that is shown."""
        mine, d = np.einsum('nk,nkd->nd', share, uv[t]), np.zeros(len(t))
        for k in np.unique(on.source[on.source >= 0]):
            for j in np.unique(there.source[there.source >= 0]):
                both = (on.source[t] == k) & (there.source == j)
                d[both] = np.abs(colour(pictures[k], mine[both]) - colour(pictures[j], there.uv[both])).mean(1)
        slid = np.linalg.norm(there.uv - mine, axis=1) / on.per[t] * self.laid.dots
        return d, (there.source >= 0) & (on.source[t] >= 0) & ((there.source != on.source[t]) | (slid > self.slips * fine[t]))

    def _voted(self, pictures, on, pos, nrm, uv, strewn):
        """The cut knows only what lies along a triangle's rim. Each that most of its places have on another stretch of the originals than the one it was given
        is laid on that, where it shows more of what is due for it: `on` and `uv` are changed."""
        large, fine, n, t, share, there = strewn
        first = np.cumsum(n) - n
        i = np.repeat(np.arange(len(t)), n[t])  # (every pair of places of one triangle)
        j = first[t[i]] + np.arange(len(i)) - np.repeat(np.cumsum(n[t]) - n[t], n[t])
        step = there.p[j] - there.p[i]
        off = np.linalg.norm(there.uv[i] + np.einsum('nij,nj->ni', there.map[i], step) - there.uv[j], axis=1)
        one = (there.island[i] == there.island[j]) & (there.source[i] >= 0) & (off <= 0.7 * np.linalg.norm(step, axis=1) * there.per[i] + 2 * SLACK)
        votes = np.bincount(i, one, minlength=len(t))
        best = np.lexsort((votes, t))[np.cumsum(n) - 1]  # (the place each triangle has with the most others on its stretch)
        d, amiss = self._shown(pictures, on, uv, t, share, there, fine)
        few = np.flatnonzero((np.bincount(t, amiss, minlength=len(n)) > 0.25 * n) & (votes[best] >= 2) & (on.source >= 0))
        if not len(few):
            return
        mine = np.zeros(len(n), bool)
        mine[few] = True
        where, number = mine[t], np.cumsum(mine) - 1
        new = there[best[few]]
        at = self.laid.places(new, pos[few], nrm[few])
        cost = lambda d, amiss: np.bincount(number[t[where]], d + AMISS * amiss, minlength=len(few))  # noqa: E731
        now = cost(*self._shown(pictures, new, at, number[t[where]], share[where], there[where], fine[few]))
        better = np.flatnonzero(now < BETTER_SO * cost(d[where], amiss[where]))
        uv[few[better]] = at[better]
        for k in ('p', 'source', 'island', 'uv', 'map', 'per', 'far'):
            getattr(on, k)[few[better]] = getattr(new, k)[better]

    def _held(self, pictures, on, pos, nrm, uv, whose):
        """For each triangle: how far its colours are from those the original has there, in the mean; how many dots it has; and how many of them show it.
        (`on` and `uv` are changed where it lies better on another stretch: `_voted`.)"""
        strewn = large, fine, n, t, share, there = self._strewn(pos, nrm, whose)
        if VOTED:
            self._voted(pictures, on, pos, nrm, uv, strewn)
        d, amiss = self._shown(pictures, on, uv, t, share, there, fine)
        much = lambda what: np.bincount(t, what, minlength=len(pos)) / n  # noqa: E731
        return much(d), large, much(amiss & (d > OFF)) * large, much(amiss & (d > LEFT)) * large

    def _specks(self, pictures, own, on, pos, nrm, uv, few, whose):
        """Of the `few` small triangles, those that show something else than what lies at their middle are laid there anew: `uv` and `on` are changed."""
        shown = lambda who, at: _each(own, who, np.einsum('kc,tcd->tkd', WITHIN, at)).mean(1) / 255  # noqa: E731
        few = few[on.source[few] >= 0]
        there = self.laid.look(pos[few].mean(1), _unit(nrm[few].mean(1)), whose[few])
        few, there = few[there.source >= 0], there[there.source >= 0]
        asked = _each(pictures, there.source, there.uv[:, None])[:, 0]
        off = np.abs(shown(on.source[few], uv[few]) - asked).mean(1)
        amiss = off > OFF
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
