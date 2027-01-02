"""
The skin's give, spread over the length of skin that has to give it (2027-01-02; the last step of tools/creatures/wear.py). Where a limb bends, a skeleton's
weights go from the one bone to the next within a hand's breadth, and that band takes all of it: as the gug lifts his arms, the fur under them was drawn out
seven times, and in his crouch the knees' three times. On a page of large dull squares nobody saw it. On the generator's own picture every hair of it becomes
a streak. An animal's hide slides: the whole flank goes up with the arm. So the clips are gone through, and wherever one of them draws an edge of the mesh
out past GIVES the weights of its two ends are brought nearer one another, the more so the further it is drawn, until what is left is even over as much of
the body as it takes. Nothing that is not drawn out changes: a head, a hand and a blade ride their bones as they did.

What lies on the skin goes with it: a tooth, a claw or a buckle, all of it on the same bones, takes what the skin about its root has come to (the game blends
turns as turns: shaders/skin.ts, so it stays as stiff as it was); a coat over a shirt is held to what it lies on. The further levels take what the nearest
came to. Only the weights are written, in their places in the file: a model is eased once, and says so (`eased` in its meta); `--again` after it was given
other clips (reclip.py), for what those draw out.

    python3 -I tools/creatures/wear_ease.py <id> [more ids] [--again] [--from dir] [--out dir]     models that wear their pictures, in place or to another place
"""

from __future__ import annotations

import hashlib
import os
import sys
import time

HERE = os.path.dirname(os.path.abspath(__file__))
if HERE not in sys.path:
    sys.path[:0] = [HERE]
os.environ.setdefault('OPENBLAS_NUM_THREADS', '2')

import numpy as np  # noqa: E402
from scipy.sparse import coo_matrix, diags  # noqa: E402
from scipy.sparse.csgraph import connected_components  # noqa: E402
from scipy.sparse.linalg import splu  # noqa: E402
from scipy.spatial import cKDTree  # noqa: E402

import rehit  # noqa: E402
import repaint  # noqa: E402
import s7m  # noqa: E402

GIVES = 1.45  # an edge may be drawn out so many times: less is not seen
ROUNDS = 48  # times the clips are gone through, at the most
ALL = 6  # and every pose of them in one of so many; in the others, those alone that drew some edge out the furthest
GROWS = 1.6  # how sharply an edge drawn out further than that holds its ends together in the next round
LOOSE, FAST = 1e-3, 3e3  # how little and how much the ends of an edge may be held together, against their own weights
OWN = 0.02  # of the body's height: over so much of it a place is held to the weights it had
EVEN = 2.0  # how much what changes at a place is held to what changes about it, against that: no corner is left behind
FINE = 0.0015  # of its height: an edge much shorter than this is not measured by itself
UNDER = -0.03  # of its height: what a clip has sunk so far under the ground is not seen
EVERY = 18  # frames between two looks at a clip
TOUCH = 0.012  # of its height: so near another piece a piece lies on it,
ALIKE = 0.15  # if no bone has more than so much more of the one than of the other
SMALL = 0.03  # of its height: a stiff piece no larger (a tooth, a button) goes with the skin it stands in; the skin stays with one that is larger (a hand of wax)
LOST = 0.002  # of the whole skin: so much less than that a body may keep
KEEPS, ENDS = 0.5, 0.9  # how much of the skin that was a bone's own stays its own; and of a limb's end: a hand goes where it is sent
LEAST = 0.012  # the least share of a bone that is kept
BACK, ABOUT = 0.2, 0.03  # where parts come to pass into each other the skin goes back by so much of the way, and how far about there, of its height
TRIES, WIDER = 16, 1.35  # how often it does, and how much further about a place where all the way back was not enough
NEAR = 6  # places of the nearest level a place of a further one goes by


def sampled(meta, b, clip, frame, rest):
    """A clip at a frame, as src/render/models/modelPose.ts has it: each bone's matrix, rest point to where it is (B, 3, 4), and each morph's weight."""
    n = len(rest)
    rot, pos, scl, soft = np.tile([0.0, 0.0, 0.0, 1.0], (n, 1)), np.zeros((n, 3)), np.ones((n, 3)), np.zeros(len(meta.get('morphs', ())))
    for t in clip['tracks']:
        wide = s7m.WIDE[t['kind']]
        times = np.frombuffer(b, '<u2', t['keys'], t['times'])
        v = np.frombuffer(b, '<i2', t['keys'] * wide, t['values']).reshape(-1, wide).astype(float)
        hi = int(np.clip(np.searchsorted(times, frame, 'right'), 1, max(len(times) - 1, 1))) if len(times) > 1 else 0
        lo = max(hi - 1, 0)
        span = float(times[hi]) - float(times[lo])
        k = min(max((frame - times[lo]) / span, 0.0), 1.0) if span > 0 else 0.0
        if t['kind'] == 'rot':
            q = v[lo] + (np.sign(v[lo] @ v[hi] + 1e-9) * v[hi] - v[lo]) * k
            rot[t['bone']] = q / max(np.linalg.norm(q), 1e-9)
        elif t['kind'] == 'morph':
            soft[t['bone']] = float(v[lo, 0] + (v[hi, 0] - v[lo, 0]) * k) * t['scale'] / 32767.0
        else:
            (pos if t['kind'] == 'pos' else scl)[t['bone']] = (v[lo] + (v[hi] - v[lo]) * k) * t['scale'] / 32767.0
    x, y, z, w = rot.T
    turn = np.stack([1 - 2 * (y * y + z * z), 2 * (x * y - z * w), 2 * (x * z + y * w), 2 * (x * y + z * w), 1 - 2 * (x * x + z * z), 2 * (y * z - x * w),
                     2 * (x * z - y * w), 2 * (y * z + x * w), 1 - 2 * (x * x + y * y)], 1).reshape(n, 3, 3)
    ways, at, out = np.empty((n, 3, 3)), np.empty((n, 3)), np.empty((n, 3, 4))
    for i, bone in enumerate(meta['bones']):
        p = bone['parent']
        ways[i] = turn[i] if p < 0 else ways[p] @ turn[i]
        at[i] = rest[i] + pos[i] if p < 0 else at[p] + ways[p] @ (rest[i] - rest[p] + pos[i])
        out[i, :, :3] = ways[i] * scl[i]
        out[i, :, 3] = at[i] - out[i, :, :3] @ rest[i]
    return out, soft


def poses(meta, blob):
    """The bones' matrices at every look at every clip (K, B, 3, 4), and the morphs' weights (K, M)."""
    b, out = bytes(blob), []
    rest = np.array([bone['at'] for bone in meta['bones']], float)
    for clip in meta['clips']:
        looks = int(np.clip(round(clip['frames'] / EVERY), 3, 12))
        out += [sampled(meta, b, clip, clip['frames'] * (i + 0.5) / looks, rest) for i in range(looks)]
    return np.array([ways for ways, _ in out], np.float32), np.array([soft for _, soft in out], np.float32)


def offsets(meta, blob):
    """What each morph moves each corner of the nearest level by, as src/render/models/modelMorphs.ts has it (M, V, 3)."""
    b, verts = bytes(blob), meta['lods'][0]['verts']
    out = np.zeros((len(meta.get('morphs', ())), verts, 3))
    for to, morph in zip(out, meta.get('morphs', ())):
        l = morph['lods'][0]
        to[np.frombuffer(b, '<u2' if verts < 65536 else '<u4', l['n'], l['idx'])] = np.frombuffer(b, '<i2', l['n'] * 3, l['d']).reshape(-1, 3) * (l['scale'] / 32767.0)
    return out


def _spring(c, i, j, n):
    """What holds the places `i` and `j` together, each pair as strongly as its `c` says."""
    off = coo_matrix((c, (i, j)), (n, n)).tocsr()
    off = off + off.T
    return diags(np.asarray(off.sum(1)).ravel()) - off


def ends(meta, was, area):
    """Which bones are the end of a limb: those past which there is less skin than they have themselves."""
    own = (was * area[:, None]).sum(0)
    past = np.zeros(len(own))
    for i in range(len(own) - 1, -1, -1):
        p = meta['bones'][i]['parent']
        if p >= 0:
            past[p] += past[i] + own[i]
    return past < own


class Skin:
    """A level's places, each once however many corners lie there; the edges between them; and what lies on what."""

    def __init__(self, lod, height, bones, soft):
        pos = np.asarray(lod['pos'], float)
        _, first, of = np.unique(np.round(pos / (2e-5 * height)).astype(np.int64), axis=0, return_index=True, return_inverse=True)
        self.of, self.p, self.height, self.soft = of.reshape(-1), pos[first], height, soft[:, first].astype(np.float32)
        self.was = np.zeros((len(first), bones))
        np.add.at(self.was, (np.repeat(np.arange(len(first)), 4), np.asarray(lod['bi'], int)[first].reshape(-1)), np.asarray(lod['bw'], float)[first].reshape(-1))
        self.was /= self.was.sum(1, keepdims=True)
        F = self.of[np.asarray(lod['tris'], int)]
        F = F[(F[:, 0] != F[:, 1]) & (F[:, 1] != F[:, 2]) & (F[:, 2] != F[:, 0])]
        self.area = np.zeros(len(first))
        size = np.linalg.norm(np.cross(self.p[F[:, 1]] - self.p[F[:, 0]], self.p[F[:, 2]] - self.p[F[:, 0]]), axis=1) / 2
        np.add.at(self.area, F.reshape(-1), np.repeat(size / 3, 3))
        edges, share = [], []
        for i, j, k in ((0, 1, 2), (1, 2, 0), (2, 0, 1)):  # (each edge by how much skin lies across it: its opposite corners' cotangents)
            u, v = self.p[F[:, i]] - self.p[F[:, k]], self.p[F[:, j]] - self.p[F[:, k]]
            edges.append(np.sort(F[:, [i, j]], 1))
            share.append(np.clip((u * v).sum(1) / np.maximum(4 * size, 1e-12), 0.05, 5.0))
        self.edges, back = np.unique(np.concatenate(edges), axis=0, return_inverse=True)
        self.across = np.bincount(back.reshape(-1), np.concatenate(share))
        self.long = np.linalg.norm(self.p[self.edges[:, 0]] - self.p[self.edges[:, 1]], axis=1)
        self._laid()

    def _laid(self):
        """Which piece each place is of, which pieces are stiff, and the places of two pieces that lie on one another and go the same way."""
        n = len(self.p)
        _, self.piece = connected_components(coo_matrix((np.ones(len(self.edges)), self.edges.T), (n, n)), directed=False)
        count = self.piece.max() + 1
        low, high = np.full((count, 3), np.inf), np.full((count, 3), -np.inf)
        np.minimum.at(low, self.piece, self.p)
        np.maximum.at(high, self.piece, self.p)
        least, most = np.full((count, self.was.shape[1]), np.inf), np.full((count, self.was.shape[1]), -np.inf)
        np.minimum.at(least, self.piece, self.was)
        np.maximum.at(most, self.piece, self.was)
        stiff = (most - least).max(1) < 0.02
        small = np.linalg.norm(high - low, axis=1) < SMALL * self.height
        d, j = cKDTree(self.p).query(self.p, k=min(12, n), distance_upper_bound=TOUCH * self.height)
        i = np.repeat(np.arange(n), d.shape[1])
        j = j.reshape(-1)
        on = (j < n) & np.isfinite(d.reshape(-1))
        i, j = i[on], j[on]
        on = (self.piece[i] != self.piece[j]) & (np.abs(self.was[i] - self.was[j]).max(1) < ALIKE)
        i, j = i[on], j[on]
        rides, lies = stiff[self.piece[i]] & ~stiff[self.piece[j]], ~stiff[self.piece[i]] & ~stiff[self.piece[j]]
        go = rides & small[self.piece[i]]
        self.rides = self.piece[i[go]], j[go]  # (a stiff piece, a place of the skin it stands in)
        self.held = np.unique(j[rides & ~small[self.piece[i]]])  # places of the skin that stay with a large stiff piece
        self.glued = np.stack([i[lies], j[lies]], 1)

    def drawn(self, weights, looks):
        """How many times each edge is drawn out by the bones in the pose that draws it furthest, and which pose that is. What a morph has drawn out already is
        not the bones' doing, and what one has put away is not seen."""
        ways, much = looks
        k, e = len(ways), self.edges
        m = (weights.astype(np.float32) @ ways.transpose(1, 0, 2, 3).reshape(ways.shape[1], -1)).reshape(len(weights), k, 3, 4)
        fine, out, which = FINE * self.height, np.empty(len(e)), np.empty(len(e), int)
        shape = self.p[:, None].astype(np.float32) + np.einsum('km,mvc->vkc', much, self.soft)
        at = np.einsum('vkrc,vkc->vkr', m[..., :3], shape) + m[..., 3]
        for s in range(0, len(e), 20000):
            i, j = e[s:s + 20000].T
            long = np.linalg.norm(at[i] - at[j], axis=2)
            long[(at[i, :, 1] < UNDER * self.height) & (at[j, :, 1] < UNDER * self.height)] = 0.0
            own = self.long[s:s + 20000, None]
            if len(self.soft):
                own = np.maximum(own, np.linalg.norm(shape[i] - shape[j], axis=2))
            long = (long + fine) / (own + fine)
            which[s:s + 20000] = long.argmax(1)
            out[s:s + 20000] = long.max(1)
        return out, which

    def ridden(self, weights):
        """What stands in the skin, on the bones the skin about it is on now."""
        piece, place = self.rides
        if not len(piece):
            return weights
        count = self.piece.max() + 1
        n = np.bincount(piece, minlength=count)
        mean = np.zeros((count, weights.shape[1]))
        np.add.at(mean, piece, weights[place] - self.was[place])
        goes = n[self.piece] > 0
        weights[goes] = np.clip(self.was[goes] + mean[self.piece[goes]] / n[self.piece[goes], None], 0.0, None)
        weights[goes] /= weights[goes].sum(1, keepdims=True)
        return weights

    def eased(self, looks, end):
        """The weights it comes to, and how far its edges were drawn out. `end`: which bones are the end of a limb."""
        n, e = len(self.p), self.edges
        own = np.maximum(self.area, 0.02 * self.area.mean()) / (OWN * self.height) ** 2
        own[self.held] *= 1e6
        whose = self.was.argmax(1)
        theirs = np.where(whose[:, None] == np.arange(len(end)), self.was * self.area[:, None], 0.0)  # what skin is a bone's own, and how much so
        least_of = np.where(end, ENDS, KEEPS) * theirs.sum(0)
        kept = lambda w: (np.minimum(w / np.maximum(self.was, 1e-9), 1.0) * theirs).sum(0)  # noqa: E731
        even = _spring(EVEN * self.across, e[:, 0], e[:, 1], n)
        weights, g = self.was.copy(), self.glued
        now, which = self.drawn(weights, looks)
        before, best, least, hold = now, weights, np.inf, np.full(len(e), LOOSE)
        for turn in range(ROUNDS + 1):
            if turn % ALL == 0:  # (between two looks at every pose only those that draw some edge out the furthest are gone through)
                if turn:
                    now, which = self.drawn(weights, looks)
                worse = float((self.long * self.across.clip(0, 1) * np.maximum(now / GIVES - 1, 0) ** 2).sum())
                lost = float(np.maximum(least_of - kept(weights), 0.0).sum() / self.area.sum())
                if worse < least and lost < LOST:
                    best, least = weights, worse
                if now.max() <= GIVES:
                    break
                hard = [v[np.unique(which[now > GIVES])] for v in looks]
            hold = np.clip(hold * (now / GIVES) ** GROWS, LOOSE, FAST)
            i, j = np.concatenate([e[:, 0], g[:, 0]]), np.concatenate([e[:, 1], g[:, 1]])
            pull = _spring(np.concatenate([np.where(hold > LOOSE, hold, 0.0) * self.across, np.full(len(g), 2.0)]), i, j, n)
            due = -(pull @ self.was)
            some = np.flatnonzero(np.abs(due).max(0) > 1e-9)
            change = np.zeros_like(self.was)
            change[:, some] = splu((diags(own) + pull + even).tocsc()).solve(due[:, some])
            weights = self.was + change
            weights = self.ridden(np.clip(weights, 0.0, None))
            own = own * np.where(kept(weights) < least_of, 2.5, 1.0)[whose]
            now, _ = self.drawn(weights, hard)
        return best, before


def four(weights):
    """The four bones that have most of each place, and their shares."""
    top = np.argsort(-weights, 1)[:, :4]
    w = np.take_along_axis(weights, top, 1)
    w[w < LEAST] = 0.0
    return top, w / w.sum(1, keepdims=True)


def dense(lod, bones):
    w = np.zeros((len(lod['bi']), bones))
    np.add.at(w, (np.repeat(np.arange(len(w)), 4), np.asarray(lod['bi'], int).reshape(-1)), np.asarray(lod['bw'], float).reshape(-1))
    return w / w.sum(1, keepdims=True)


def carried(skin, change, lod, bones):
    """A further level's weights: its own, and what those of the places of the nearest level about each, on the same bones, have changed by."""
    was, pos = dense(lod, bones), np.asarray(lod['pos'], float)
    d, i = cKDTree(skin.p).query(pos, k=min(NEAR, len(skin.p)))
    apart = np.abs(skin.was[i] - was[:, None]).max(2)
    w = np.exp(-apart / 0.08) / np.maximum(d, 2e-3 * skin.height) ** 2 + 1e-12
    w = np.clip(was + np.einsum('vk,vkb->vb', w / w.sum(1, keepdims=True), change[i]), 0.0, None)
    return w / w.sum(1, keepdims=True)


class Easing:
    """A model whose skin is eased once, and given back (`done`) as often as it is asked for with more of it as it was."""

    def __init__(self, raw):
        self.meta, self.blob = s7m.unpack(raw)
        bones = len(self.meta['bones'])
        self.lods = [repaint.level({**self.meta, 'lods': [l]}, self.blob, 0.0) for l in self.meta['lods']]
        self.skin = Skin(self.lods[0], self.meta['height'], bones, offsets(self.meta, self.blob))
        self.looks = poses(self.meta, self.blob)
        self.eased, self.before = self.skin.eased(self.looks, ends(self.meta, self.skin.was, self.skin.area))

    def done(self, stay=None):
        """The model's bytes with its skin eased. `stay` (N, 5): places of the rest pose, how far about each (metres) and how much of the way the skin goes back."""
        skin, self.weights = self.skin, self.eased
        if stay is not None and len(stay):
            self.weights = skin.ridden(self.eased + gone_back(stay, skin.p)[:, None] * (skin.was - self.eased))
        b, bones = bytearray(bytes(self.blob)), len(self.meta['bones'])
        for k, (at, lod) in enumerate(zip(self.meta['lods'], self.lods)):
            bi, bw = four(self.weights[skin.of] if k == 0 else carried(skin, self.weights - skin.was, lod, bones))
            changed = np.abs(self.weights - skin.was).max(1)[skin.of] > LEAST if k == 0 else np.ones(len(bi), bool)
            old = [np.frombuffer(b, np.uint8, at['verts'] * 4, at[of]).reshape(-1, 4).copy() for of in ('bi', 'bw')]
            for of, new, was in zip(('bi', 'bw'), (bi.astype(np.uint8), s7m.quantise_weights(bw)), old):
                b[at[of]:at[of] + at['verts'] * 4] = np.where(changed[:, None], new, was).tobytes()
        meta = {**self.meta, 'eased': 1, 'selfHit': {**self.meta['selfHit'], 'digest': hashlib.sha256(bytes(b)).hexdigest()[:16]}}
        return s7m.pack(meta, b)

    def said(self):
        long, after = self.skin.long, self.skin.drawn(self.weights, self.looks)[0]
        much = lambda d: '/'.join(f'{100 * long[d > v].sum() / long.sum():.1f}%' for v in (2, 3, 5))  # noqa: E731
        return (f'skin drawn out over 2, 3 and 5 times by its clips: {much(self.before)} -> {much(after)} of its edges; '
                f'{100 * (np.abs(self.weights - self.skin.was).max(1) > 0.02).mean():.0f}% of it on other shares of its bones')


def may(raw, again=False):
    """Whether a model is to be eased: one that has a skin and clips, and has not been."""
    meta, _ = s7m.unpack(raw)
    return bool((again or not meta.get('eased')) and meta['clips'] and meta['lods'] and 'globes' not in meta)


def gone_back(stay, at):
    """How much of the way back to the weights it had the skin has gone at each of these points: 0 to 1, dying away past a place's reach."""
    out = np.zeros(len(at))
    for reach, much in np.unique(stay[:, 3:], axis=0):
        of = stay[(stay[:, 3] == reach) & (stay[:, 4] == much), :3]
        far = cKDTree(of).query(at)[0] / reach
        out = np.maximum(out, much * np.exp(-4.0 * np.maximum(far - 1.0, 0.0) ** 2))
    return out


def further(stay, places, about):
    """The places where the skin goes back (N, 5), with those added where parts still meet: BACK further than it has gone there, and where that is all the way
    and not enough, WIDER about."""
    if not len(places):
        return stay
    much, reach = gone_back(stay, places), np.full(len(places), about)
    if len(stay):
        far, which = cKDTree(stay[:, :3]).query(places, k=min(16, len(stay)))
        far, which = far.reshape(len(places), -1), which.reshape(len(places), -1)
        by = far <= np.maximum(stay[which, 3], about)
        reach = np.maximum(reach, np.where(by, stay[which, 3] * np.where(stay[which, 4] > 0.99, WIDER, 1.0), 0.0).max(1))
    return np.concatenate([stay, np.c_[places, reach.round(4), np.minimum(much + BACK, 1.0).round(2)]])


def ease(name, raw, again=False):
    """A model's bytes with its skin eased, and what there is to say of it. The bulge of a thigh that gives more softly may come to lie in the arm that swings
    past it: so what is eased is held to the self-hit gate (rehit.py), and where two parts pass into each other the skin goes back towards the weights it had,
    by a little each time and no further than until they do not."""
    if not may(raw, again):
        return raw, 'as it was'
    e, stay, clips = Easing(raw), np.zeros((0, 5)), set()
    about, before, now = ABOUT * e.meta['height'], rehit.Gate(name, raw), e.done()
    for _ in range(TRIES):
        gate = rehit.Gate(name, now, before, clips)  # (first those alone that failed before: most of the time that settles it)
        if not gate.bad and clips:
            gate = rehit.Gate(name, now, before)
        if not gate.bad:
            back = f'; gone back by {100 * stay[:, 4].min():.0f} to {100 * stay[:, 4].max():.0f}% about {len(stay)} places, where parts met' if len(stay) else ''
            return s7m.pack({**gate.meta, 'selfHit': gate.record(e.meta['selfHit'])}, gate.blob), e.said() + back
        clips |= set(gate.bad)
        stay = further(stay, gate.places(), about)
        now = e.done(stay)
    print('\n'.join('  FAIL ' + line for line in gate.said()), flush=True)
    return raw, 'LEFT AS IT WAS: eased, its parts pass into each other (above)'


def main():
    args, places = sys.argv[1:], {}
    for flag in ('--from', '--out'):
        if flag in args:
            i = args.index(flag)
            places[flag] = args[i + 1]
            del args[i:i + 2]
    again = '--again' in args
    args = [a for a in args if a != '--again']
    source = places.get('--from', repaint.MODELS)
    for name in args:
        began, path = time.time(), os.path.join(source, f'{name}.s7m')
        was = open(path, 'rb').read()
        now, said = ease(name, was, again)
        out = os.path.join(places.get('--out', source), f'{name}.s7m')
        with open(out + '.new', 'wb') as f:
            f.write(now)
        os.replace(out + '.new', out)
        if os.path.abspath(os.path.dirname(out)) == os.path.abspath(repaint.MODELS) and now != was and not repaint.rehashed(name, was, now):
            said += f'; ITS HURT SHAPE is yet to be baked: hurt_bake.mjs {name}'
        print(f'{name}: {said}; {time.time() - began:.0f} s', flush=True)


if __name__ == '__main__':
    main()
