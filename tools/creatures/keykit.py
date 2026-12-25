"""
Keying a creature's clips (docs/CREATURE_MODELS.md §8). A clip is channels keyed over 60 Hz frames (a hand's place, a spine's
bend, a jaw's gape), layers that add what never rests, and a solver (jointed.py for limbed bodies) that turns the channels of
one frame into each bone's rotation. Baking samples every frame, checks what the brief asks (a planted limb slides under 2 cm
and sinks under 1 cm, no joint snaps), reduces each bone's track to the keys it needs and quantises them (s7m.py).

    c = Clip('idle', frames=150, loop=True)
    c.key(0, hips=(0, 0, 0), head=(4, 0, 0))            # values are tuples: metres, or degrees (pitch x, yaw y, roll z)
    c.key(75, head=(9, -6, 0), ease='smooth')
    c.layer(lambda f, ch: ch.add('chest', (1.5 * sin(tau * f / 150), 0, 0)))
    c.mark(cry=12)                                      # the game's markers: strike frames, contacts, a cry's start
"""

from __future__ import annotations

import os
import pickle

import numpy as np

import motion
import s7m
from rig import IDENT, qmul, qinv, qnorm, slerp

ROT_TOL = np.radians(0.45)  # a reduced track strays from the solved one by less than this
POS_TOL = 0.0015
MORPH_TOL = 0.01  # a morph's weight
POP = np.radians(75)

EASE = {
    'linear': lambda t: t,
    'smooth': lambda t: t * t * (3 - 2 * t),
    'in': lambda t: t * t,
    'out': lambda t: 1 - (1 - t) * (1 - t),
    'snap': lambda t: 1 - (1 - t) ** 4,
    'hold': lambda t: 0.0,
}


class Channels(dict):
    """One frame's values by channel name."""

    def add(self, name, value):
        self[name] = np.asarray(self.get(name, 0.0), float) + np.asarray(value, float)
        return self

    def v(self, name, default=(0.0, 0.0, 0.0)):
        return np.asarray(self.get(name, default), float)


class Clip:
    def __init__(self, name, frames, loop=False, stride=0.0, base=None):
        self.name, self.frames, self.loop, self.stride = name, int(frames), loop, float(stride)
        self.keys: dict[str, list] = {}  # channel -> [(frame, value, ease)]
        self.layers = []
        self.markers: dict[str, list[int]] = {}
        self.contacts: list[tuple[str, int, int]] = []  # (anchor, from frame, to frame): the limb is planted, and is checked
        self.base = dict(base or {})  # the channels' values where nothing is keyed (the carried pose)

    def key(self, frame, ease='cr', **values):
        for name, value in values.items():
            self.keys.setdefault(name, []).append((float(frame), np.asarray(value, float), ease))
        return self

    def layer(self, fn):
        self.layers.append(fn)
        return self

    def mark(self, **frames):
        for name, f in frames.items():
            self.markers[name] = sorted(int(v) for v in (f if isinstance(f, (list, tuple)) else [f]))
        return self

    def plant(self, anchor, start, end):
        self.contacts.append((anchor, int(start), int(end)))
        return self

    def at(self, f) -> Channels:
        ch = Channels({k: np.asarray(v, float) for k, v in self.base.items()})
        for name, keys in self.keys.items():
            ch[name] = _sample(sorted(keys, key=lambda k: k[0]), f, self.frames if self.loop else 0)
        for fn in self.layers:
            fn(f, ch)
        return ch


def _sample(keys, f, period):
    if len(keys) == 1:
        return keys[0][1]
    times = [k[0] for k in keys]
    if period:
        f = f % period
        if f < times[0] or f >= times[-1]:  # between the last key and the first, round the loop
            a, b = keys[-1], keys[0]
            span = times[0] + period - times[-1]
            t = ((f - times[-1]) % period) / span
            return _between(keys, len(keys) - 1, 0, t, b[2], period)
    if f <= times[0]:
        return keys[0][1]
    if f >= times[-1]:
        return keys[-1][1]
    i = int(np.searchsorted(times, f, side='right')) - 1
    t = (f - times[i]) / (times[i + 1] - times[i])
    return _between(keys, i, i + 1, t, keys[i + 1][2], period)


def _between(keys, i, j, t, ease, period):
    a, b = keys[i][1], keys[j][1]
    if ease != 'cr':
        u = EASE[ease](t)
        return a + (b - a) * u
    n = len(keys)
    before = keys[(i - 1) % n][1] if (period or i > 0) else a
    after = keys[(j + 1) % n][1] if (period or j < n - 1) else b
    m0, m1 = 0.5 * (b - before), 0.5 * (after - a)  # Catmull-Rom: speed carried through the keys
    t2, t3 = t * t, t * t * t
    return (2 * t3 - 3 * t2 + 1) * a + (t3 - 2 * t2 + t) * m0 + (-2 * t3 + 3 * t2) * b + (t3 - t2) * m1


def solve_clip(mod, sk, clip, apart=False):
    """Every frame's local rotations (F+1, B, 4) and offsets (F+1, B, 3), with what the solver had to say. A creature that opts in
    (`CHAIN_APART`) has its chains pushed apart after its solver on every frame (chainapart.py); `apart` may hand in the pusher made. One
    that opts in to `SELF_PUSH` then has its hands and chains pushed out of its body, smoothed over the clip (selfpush.py)."""
    import chainapart
    import selfpush
    push = chainapart.of(mod, sk) if apart is False else apart
    rot, pos, notes = _frames(mod, sk, clip, push)
    fix = selfpush.of(mod, sk)
    if fix:
        n = clip.frames + 1
        w, own = fix.weights(clip, n, mod)
        hands = {s: np.zeros((n, 3)) for s in fix.sides}
        tips = {}
        for _ in range(selfpush.ROUNDS):
            got_hands, got_tips = fix.pushes(rot, pos)
            for s, v in got_hands.items():
                hands[s] += fix.smooth(v, clip.loop) * (w * own[s])[:, None]
                size = np.linalg.norm(hands[s], axis=1, keepdims=True)
                hands[s] *= np.minimum(1.0, selfpush.REACH_MOST / np.maximum(size, 1e-9))
            for i, v in got_tips.items():
                tips[i] = tips.get(i, np.zeros((n, 3))) + fix.smooth(v, clip.loop) * w[:, None]
            rot, pos, notes = _frames(mod, sk, clip, push, fix, hands, tips)
    return rot, pos, notes


def _frames(mod, sk, clip, push, fix=None, hands=None, tips=None):
    """Every frame solved (with the self-push's hand and chain moves, given them)."""
    n = clip.frames + 1
    rot = np.tile(IDENT, (n, len(sk.names), 1))
    pos = np.zeros((n, len(sk.names), 3))
    notes = set()
    worst = {}  # what the solver could not reach, by limb: the furthest it fell short, and when
    for f in range(n):
        ch = motion.channels(mod, clip, f)  # (with its follow-through, motion.py)
        for s, v in (hands or {}).items():
            key = 'hang' + s if 'hang' + s in ch else 'hand' + s
            if key in ch:
                ch[key] = ch.v(key) + v[f]
        r, p, said = mod.solve(sk, ch)
        if push:
            r = push.push(r, p)
        for text in said:
            limb, _, rest = text.partition(' is ')
            short = float(rest.split(' ')[0])
            if short > worst.get(limb, (0.0, 0))[0]:
                worst[limb] = (short, f)
        for name, q in r.items():
            rot[f, sk.index(name)] = qnorm(q)
        for name, v in p.items():
            pos[f, sk.index(name)] = v
        if tips:
            rot[f] = fix.turn_chains(rot[f], pos[f], {i: t[f] for i, t in tips.items()})
    for b in range(len(sk.names)):  # one sign of each quaternion through the clip
        for f in range(1, n):
            if rot[f, b] @ rot[f - 1, b] < 0:
                rot[f, b] = -rot[f, b]
    if push:
        push.settle(rot, loop=clip.loop)
    if getattr(mod, 'STEADY', None):
        import steadylimbs
        rot, pos = steadylimbs.steady(mod, sk, rot, pos, clip.loop)
    if getattr(mod, 'EASED', None):
        import easeturns
        easeturns.ease(mod, sk, rot, clip.loop)
    notes |= {f'{clip.name}: {limb} is {short * 100:.1f} cm out of reach at its worst (frame {f})' for limb, (short, f) in worst.items()}
    if clip.loop:
        gap = np.minimum(np.abs(rot[-1] - rot[0]).max(-1), np.abs(rot[-1] + rot[0]).max(-1)).max()  # (a bone that has gone once round is where it was, its sign turned)
        if gap > 2e-3 or np.abs(pos[-1] - pos[0]).max() > 1e-3:
            notes.add(f'{clip.name}: the loop does not close')
    return rot, pos, notes


def qa(mod, sk, clip, rot, pos):
    """What the brief holds a clip to: no snap of a joint, a planted limb neither sliding nor sinking."""
    said = []
    for b, name in enumerate(sk.names):
        d = np.abs(np.einsum('fi,fi->f', rot[1:, b], rot[:-1, b])).clip(0, 1)
        turn = 2 * np.arccos(d)
        if turn.max() > POP:
            said.append(f'{clip.name}: {name} turns {np.degrees(turn.max()):.0f} degrees in a frame (frame {int(turn.argmax()) + 1})')
    for anchor, start, end in clip.contacts:
        bone, at = mod.ANCHORS[anchor]
        b = sk.index(bone)
        where = []
        for f in range(start, end + 1):
            fr = f % clip.frames if clip.loop else min(f, clip.frames)
            wq, wp = sk.world({n: rot[fr, i] for i, n in enumerate(sk.names)}, {n: pos[fr, i] for i, n in enumerate(sk.names)})
            from rig import qrot
            p = wp[b] + qrot(wq[b], np.asarray(at) - sk.head[b])
            p = p + np.array([0.0, 0.0, clip.stride * f / clip.frames])  # the ground it has covered by then
            where.append(p)
        where = np.array(where)
        slide = float(np.linalg.norm((where - where[0])[:, [0, 2]], axis=1).max())
        sink = float(-where[:, 1].min())
        lift = float(where[:, 1].max())
        if slide > 0.02:
            said.append(f'{clip.name}: {anchor} slides {slide * 100:.1f} cm while planted (frames {start}..{end})')
        if sink > 0.01 or lift > 0.03:
            said.append(f'{clip.name}: {anchor} is {where[:, 1].min() * 100:.1f}..{lift * 100:.1f} cm off the ground while planted (frames {start}..{end})')
    return said


def _span(values, error, a, b):
    """(The worst error of what lies between two keys, its frame.)"""
    worst, at = 0.0, -1
    for f in range(a + 1, b):
        e = error(values[a], values[b], (f - a) / (b - a), values[f])
        if e > worst:
            worst, at = e, f
    return worst, at


def reduce(times_all, values, error, tol):
    """The fewest keys whose interpolation stays within `tol` of every sample: the ends, then the worst frame until none is over."""
    keep = [0, len(values) - 1]
    found = {}  # each span's worst error and its frame: a new key changes only the span it falls in
    while True:
        worst, at = 0.0, -1
        for a, b in zip(keep, keep[1:]):
            if (a, b) not in found:
                found[a, b] = _span(values, error, a, b)
            if found[a, b][0] > worst:
                worst, at = found[a, b]
        if worst <= tol or at < 0:
            return keep
        keep = sorted(keep + [at])


def _rot_error(a, b, t, true):
    q = slerp(a, b, t)
    return 2 * np.arccos(min(1.0, abs(float(q @ true))))


def _pos_error(a, b, t, true):
    return float(np.linalg.norm(a + (b - a) * t - true))


def bake(mod, sk, work, redo=False):
    """The creature's clips, solved and checked: [{name, frames, loop, stride, markers, rot, pos}]."""
    cache = os.path.join(work, 'clips.pkl')
    if not redo and os.path.exists(cache):
        return pickle.load(open(cache, 'rb'))
    if not hasattr(mod, 'clips'):
        clips = [Clip('idle', 1, loop=True)]
    else:
        clips = mod.clips(sk)
    out, said = [], []
    import solvepool  # the clips solved across the cores, the same numbers one process gives (2026-12-19: the solving was one core's)
    solved = solvepool.solve(mod, sk, clips)
    for c, (rot, pos, notes) in zip(clips, solved):
        said += sorted(notes) + qa(mod, sk, c, rot, pos)
        out.append({'name': c.name, 'frames': c.frames, 'loop': c.loop, 'stride': c.stride, 'markers': c.markers, 'rot': rot, 'pos': pos})
        if getattr(mod, 'MORPHS', None):  # a soft body's surface: its morphs' weights on every frame (morphs.py)
            import morphs
            out[-1]['morph'] = morphs.weights(mod, c, c.frames + 1)
        if getattr(mod, 'SCALES', None):  # a bone's own swell (scales.py): (F, B, 3) on every frame
            import scales
            out[-1]['scale'] = scales.of(mod, sk, c, c.frames + 1)
    for line in said:
        print('  WARN', line, flush=True)
    print(f'  clips: {len(out)}, {sum(c["frames"] for c in out)} frames, {len(said)} warnings', flush=True)
    pickle.dump(out, open(cache, 'wb'))
    return out


def clip_block(blob, sk, c):
    """A clip's tracks, key-reduced and quantised into the blob."""
    tracks = []
    n = c['frames'] + 1
    times = np.arange(n)
    # A long limb can amplify a small joint error into visible slip at its planted end.
    tolerances = getattr(sk, 'rot_tolerance', {})
    near = getattr(sk, 'pos_tolerance', POS_TOL)  # (a colossus of parts each carried metres at a time names its own: Yog-Sothoth's globes)
    for b in range(len(sk.names)):
        r = c['rot'][:, b]
        if np.abs(r - IDENT).max() > 1e-4:
            keep = reduce(times, r, _rot_error, tolerances.get(sk.names[b], ROT_TOL))
            tracks.append(s7m.track_block(blob, b, 'rot', keep, r[keep]))
        p = c['pos'][:, b]
        if np.abs(p).max() > 1e-5:
            keep = reduce(times, p, _pos_error, near)
            tracks.append(s7m.track_block(blob, b, 'pos', keep, p[keep]))
        sc = None if c.get('scale') is None else c['scale'][:, b]
        if sc is not None and np.abs(sc - 1.0).max() > 1e-4:  # a bone's own swell (scales.py): kind `scale`, three values a key
            keep = reduce(times, sc, _pos_error, near)
            tracks.append(s7m.track_block(blob, b, 'scale', keep, sc[keep]))
    w = c.get('morph')
    for m in range(0 if w is None else w.shape[1]):  # a morph's weight: kind `morph`, its `bone` the morph's index
        if np.abs(w[:, m]).max() > 1e-3:
            keep = reduce(times, w[:, m:m + 1], _pos_error, MORPH_TOL)
            tracks.append(s7m.track_block(blob, m, 'morph', keep, w[keep, m:m + 1]))
    return {'name': c['name'], 'frames': c['frames'], 'loop': bool(c['loop']), 'stride': c['stride'], 'markers': c['markers'], 'tracks': tracks}
