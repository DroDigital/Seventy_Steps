"""
A great body's blows given the time its mass needs (2026-12-24; docs/BOSS_WEIGHT.md, src/data/heft.ts). A body k times taller moves
naturally at the root of k times the speed: what falls faster than it would be let go, sets off or stops harder than its weight allows, or
passes the speed a man's mass has in his blows at that scale, reads as a miniature. No pose is changed: a clip's own path, as its maker keyed
it, is gone along at another pace. So nothing new touches, no planted foot leaves its place and no hand turns otherwise; only when each
pose is reached is another matter, and the blow lands in the pose it landed in.

    python3 -I tools/creatures/weigh.py --need [ids] [--write] [--base REV]   what each great body's blows ask for; --write: into src/data/heft.ts
    python3 -I tools/creatures/weigh.py --measure [ids] [--base REV [--md]]    how fast their mass goes as the game now plays them, or at REV as keyed; --md: both, a row a body
    python3 -I tools/creatures/weigh.py --lay ids [--base REV]                their shipped clips laid out on the game's frames (after --write and export_data.mjs)

`--base`: a git revision whose models still lie on the frames they were keyed to, when the shipped ones have been laid out already.

build.py and reclip.py lay what they solve out the same way (`laid`), for a creature's module goes on keying to the blows as they are
written (build/game.json `moves`), and the game plays them with their weight (`played`). Run export_data.mjs for the ids first.
"""

from __future__ import annotations

import argparse
import json
import os
import re
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path[:0] = [HERE, os.path.join(HERE, 'creatures')]
os.environ.setdefault('OPENBLAS_NUM_THREADS', '1')  # (a creature a core)

import numpy as np  # noqa: E402

import capfit  # noqa: E402
import s7m  # noqa: E402

GAME = os.path.join(HERE, 'build', 'game.json')
TABLE = os.path.join(HERE, '..', '..', 'src', 'data', 'heft.ts')
G = 9.81
UNHELD = {  # who has no mass to hold, or keeps a time of its own
    'yog_sothoth': 'globes of light',
    'colour_out_of_space': 'a light',
    'azathoth': 'keeps the time of the music about it (src/render/courtTime.ts)',
}
SHARED = {'summon'}  # a blow of the shared library, which bodies of every size have
QUICK = {'yig_strike', 'yig_fangs'}  # a serpent's strike is among the quickest motions in nature: held to its gathering alone
REELS = ('stagger', 'death')  # what is held to the falls alone, and given the frames for them (src/data/heft.ts REEL)
STEADY = {('father_dagon', 'phase'), ('shub_niggurath', 'summon'), ('shub_niggurath', 'summon@1')}  # what must keep its frames (a change of phase, a blow of the shared library): gone through at a better pace within them
BEATS = {'shantak': re.compile(r'^(scap|wing|web|sail)')}  # what a body flies by: a wing is driven down on the air, over and over, and never falls
MARGIN = 0.9  # a clip is laid out this far under the limits, for what its smoothing and its key reduction give back
KEEP = 0.8  # what is slow in a clip already (it hangs, it gathers) may be gone through at most this much quicker to make room for its fall...
KEEP_AFTER = 0.7  # ...and as it takes itself up again after
THROWN = ('hit', 'sweep', 'barrage', 'wave', 'marks')  # what a body does with its weight: it gathers for them as long as its size asks (a cry, a spit, a gaze or a drawing-in is no weight thrown)
FALL = 0.1  # a drop of less than this share of its height is no fall
SNAP = np.radians(62)  # the most a bone turns in one frame where a clip is hurried on between two stops (seams.py stops a build at 75 degrees)
BLEND = 1.6  # frames over which one pace passes into the next


def weights():
    """The rules' numbers, as the game has them (src/data/heft.ts WEIGHT)."""
    text = open(TABLE).read()
    block = re.search(r'export const WEIGHT = \{(.*?)\n\}', text, re.S).group(1)
    return {k: float(v) for k, v in re.findall(r'^\s*(\w+): ([\d.]+)', block, re.M)}


W = weights()


# --- the body's mass, and how fast it goes ---------------------------------------------------------------------------------------------


def masses(meta, lod):
    """Each bone's share of the body's bulk, and where that bulk's middle is at rest: from the skin that rides it (the volume its
    triangles close about their own middle; a sheet of skin, which closes none, by its area and a hide's thickness)."""
    pos, tris = np.asarray(lod['pos'], float), np.asarray(lod['tris']).reshape(-1, 3)
    bi, bw = np.asarray(lod['bi']).reshape(-1, 4), np.asarray(lod['bw'], float).reshape(-1, 4)
    bw = bw / np.maximum(bw.sum(1, keepdims=True), 1e-9)
    n = len(meta['bones'])
    a, b, c = pos[tris[:, 0]], pos[tris[:, 1]], pos[tris[:, 2]]
    normal, middle = np.cross(b - a, c - a) / 2, (a + b + c) / 3
    share = np.zeros((len(tris), n))
    for k in range(3):
        for j in range(4):
            np.add.at(share, (np.arange(len(tris)), bi[tris[:, k], j]), bw[tris[:, k], j] / 3)
    area = np.linalg.norm(normal, axis=1)
    skin = (share * area[:, None]).sum(0)
    centre = (share * area[:, None]).T @ middle / np.maximum(skin, 1e-9)[:, None]
    hide = 0.004 * meta['height'] / W['man']
    bulk = np.array([max(((middle - centre[i]) * normal).sum(1) @ share[:, i] / 3, hide * skin[i]) if skin[i] > 1e-9 else 0.0 for i in range(n)])
    return bulk / bulk.sum(), centre


def qmul(a, b):
    ax, ay, az, aw = np.moveaxis(a, -1, 0)
    bx, by, bz, bw = np.moveaxis(b, -1, 0)
    return np.stack([aw * bx + ax * bw + ay * bz - az * by, aw * by - ax * bz + ay * bw + az * bx,
                     aw * bz + ax * by - ay * bx + az * bw, aw * bw - ax * bx - ay * by - az * bz], -1)


def turn(q, v):
    u, w = q[..., :3], q[..., 3:]
    v = np.broadcast_to(v, u.shape)
    t = 2 * np.cross(u, v)
    return v + w * t + np.cross(u, t)


def middles(meta, rot, pos, centre):
    """Where each bone's bulk is on every frame (F, B, 3), in the model's metres."""
    at = np.array([b['at'] for b in meta['bones']], float)
    wq, wp = np.zeros_like(rot), np.zeros_like(pos)
    for i, bone in enumerate(meta['bones']):
        p = bone['parent']
        step = at[i] - (at[p] if p >= 0 else 0.0) + pos[:, i]
        wq[:, i] = rot[:, i] if p < 0 else qmul(wq[:, p], rot[:, i])
        wp[:, i] = step if p < 0 else wp[:, p] + turn(wq[:, p], step)
    return wp + turn(wq, (centre - at)[None])


def share_of(t, rise=0.0, brake=0.0):
    """src/data/heft.ts `travelled`."""
    u = np.clip(np.asarray(t, float), 0.0, 1.0)
    whole = 1 - rise / 2 - brake / 2
    out = (u - rise / 2) / whole
    if rise > 0:
        out = np.where(u < rise, u * u / (2 * rise) / whole, out)
    if brake > 0:
        out = np.where(u > 1 - brake, 1 - (1 - u) ** 2 / (2 * brake) / whole, out)
    return out


def carried(move, frames):
    """How far ahead the game has carried the body by each of these frames of its move, metres."""
    m = (move or {}).get('motion')
    if not m or m['dir'] == 'input':
        return np.zeros(len(frames))
    a, b = m['window']
    return m['distance'] * (-1 if m['dir'] == 'back' else 1) * share_of((np.asarray(frames, float) - a) / (b - a), m.get('rise', 0.0), m.get('brake', 0.0))


def speeds(points, bulk, q):
    """The speed that `q` of the body's bulk does not pass, between each frame and the next, m/s."""
    v = np.linalg.norm(np.diff(points, axis=0), axis=2) * 60
    order = np.argsort(v, axis=1)
    k = (np.cumsum(bulk[order], 1) >= q - 1e-9).argmax(1)
    rows = np.arange(len(v))
    return v[rows, order[rows, k]]


def strike(move):
    """The frames a move strikes, or looses what it looses: (from, to, what)."""
    for k in ('hit', 'sweep', 'barrage', 'effect', 'pull', 'sanity'):
        if k in move:
            return (*move[k]['window'], k)
    for k in ('volley', 'marks', 'wave', 'cloud', 'pool', 'shot'):
        if k in move:
            return move[k]['frame'], move[k]['frame'] + 1, k
    return None


def shipped_at(name, base=None):
    """A shipped model as it lies here, or as it lay at a git revision: (meta, blob)."""
    path = os.path.join(capfit.MODELS, f'{name}.s7m')
    if not base:
        return s7m.unpack(open(path, 'rb').read())
    import subprocess
    return s7m.unpack(subprocess.run(['git', '-C', HERE, 'show', f'{base}:public/creatures/models/{name}.s7m'], check=True, capture_output=True).stdout)


class Body:
    """A creature's model as it is measured: its bulk, its size in the game, and its moves as they are keyed and as they are played."""

    def __init__(self, name, meta=None, blob=None, lod=None, base=None):
        self.name = name
        if meta is None:
            meta, blob = shipped_at(name, base)
            lod = s7m.lod(meta, blob, 0)
        self.meta, self.blob, self.lod = meta, blob, lod
        game = json.load(open(GAME))[name]
        self.keyed, self.played, self.height, self.recovers = game['moves'], game['played'], game['height'], game['recovers']
        self.scale = self.height / meta['height']
        self.bulk, self.centre = masses(meta, lod)
        beats = BEATS.get(name)
        self.falling = np.array([not (beats and beats.match(b['name'])) for b in meta['bones']])[self.bulk > 0]
        self.root = float(np.sqrt(G * self.height))
        self.great = self.height >= W['great'] and name not in UNHELD

    def limits(self, held=True):
        """The speeds its half and its quarter may reach, m/s."""
        return [k * self.root * (MARGIN if held else 1.0) for k in (W['half'], W['quarter'])]

    def points(self, c):
        """Where its bulk goes through a clip, bone by bone, metres in the game."""
        return middles(self.meta, c['rot'], c['pos'], self.centre)[:, self.bulk > 0] * self.scale

    def path(self, points, move):
        """The speeds of its half and its quarter over the ground through a clip played as `move` has it."""
        points = points.copy()
        points[:, :, 2] += carried(move, np.arange(len(points)))[:, None]
        return [speeds(points, self.bulk[self.bulk > 0], q) for q in (0.5, 0.75)]

    def falls(self, points, when=None):
        """How hard its mass comes down through a clip, in g: what a quarter of it passes, each part from the top of its fall (1: let go);
        and the frames that fall is made over. `when`: the frames of the move its poses are reached on, if not one after another."""
        when = np.arange(len(points)) if when is None else when
        y, bulk = points[:, self.falling, 1], self.bulk[self.bulk > 0][self.falling]
        bulk = bulk / bulk.sum()
        sinks = np.concatenate([y[1:] <= y[:-1] + 1e-9, np.zeros((1, y.shape[1]), bool)])
        top = sinks & np.concatenate([np.ones((1, y.shape[1]), bool), ~sinks[:-1]])  # (it has only sunk since)
        hard, span = np.zeros(y.shape[1]), np.zeros((y.shape[1], 2), int)
        for i, k in zip(*np.nonzero(top)):
            stop = i + int(np.argmin(sinks[i:, k]))
            drop = y[i, k] - y[i + 1:stop + 1, k]
            far = np.nonzero(drop > FALL * self.height)[0]
            if len(far):
                g = 2 * drop[far] / (G * ((when[i + 1 + far] - when[i]) / 60) ** 2)
                j = int(g.argmax())
                if g[j] > hard[k]:
                    hard[k], span[k] = g[j], (i, i + far[j] + 1)
        order = np.argsort(hard)
        k = order[(np.cumsum(bulk[order]) >= 0.75 - 1e-9).argmax()]
        return float(hard[k]), tuple(int(f) for f in span[k])


# --- a pace its weight allows ----------------------------------------------------------------------------------------------------------


def held(body, points):
    """The least frames each step of a clip may take for its mass to fall no faster than its weight brings it down."""
    w = np.full(len(points) - 1, 0.01)
    for _ in range(200):
        g, (top, foot) = body.falls(points, np.concatenate([[0.0], np.cumsum(np.maximum(w, 1.0))]))
        if g <= W['drive'] * 0.86:
            break
        w[top:foot] = np.maximum(w[top:foot], 1.0) * max(1.02, np.sqrt(g / (W['drive'] * 0.84)))
    return w


def pace(paths, limits, least, drive, start=0.6, floor=None):
    """Frames to give each step of a path, none under `least` (nor under `floor`, step by step): so that the mass never goes past its limits, nor gathers speed harder than
    `drive` (m/s²) from what it had. And the speeds it ends with."""
    w = np.full(len(paths[0]), float(least)) if floor is None else np.maximum(floor, least)
    ends = []
    for v, most in zip(paths, limits):
        now = start
        for i, u in enumerate(v):
            if u < 1e-6:
                now = 0.6
                continue
            cap = min(most, float(np.sqrt(now * now + 2 * drive * u / 60)))
            w[i] = max(w[i], u / cap)
            now = max(0.6, u / w[i])
        ends.append(now)
    return w, max(ends)


def fitted(paths, limits, frames, drive, start=0.6, floor=None):
    """The pace over a path that takes exactly `frames`: what is slow gives way first; where even that is too little the limits do."""
    if not len(paths[0]):
        return np.zeros(0)
    loosen = 1.0
    while True:
        lo, hi = 0.35, 6.0
        most = [k * loosen for k in limits]
        if pace(paths, most, lo, drive * loosen, start, None if floor is None else floor / loosen)[0].sum() <= frames:
            break
        loosen *= 1.05
    for _ in range(40):
        mid = (lo + hi) / 2
        if pace(paths, most, mid, drive * loosen, start, None if floor is None else floor / loosen)[0].sum() > frames:
            hi = mid
        else:
            lo = mid
    w = pace(paths, most, lo, drive * loosen, start, None if floor is None else floor / loosen)[0]
    return w * frames / w.sum()


def smoothed(w, frames):
    """A pace whose changes are eased over BLEND frames, its whole length kept."""
    if len(w) < 4:
        return w
    k = np.arange(-6, 7)
    kernel = np.exp(-0.5 * (k / BLEND) ** 2)
    padded = np.pad(np.log(w), 6, mode='edge')
    out = np.exp(np.convolve(padded, kernel / kernel.sum(), 'valid'))
    return out * frames / out.sum()


def floors(body, points, move, paths):
    """The least frames each step of a clip may take, by what `pace` does not see from one step to the next: its falls, and, where the game
    carries it, the braking of its whole weight at the end of its way."""
    slow = held(body, points)
    go = move.get('motion')
    if go and go['dir'] == 'facing':
        a, b = go['window']
        back = pace([v[a:b][::-1] for v in paths], body.limits(), 0.01, W['brake'] * G * MARGIN)[0][::-1]
        slow[a:b] = np.maximum(slow[a:b], back)
    return slow


def eased(when, move, go, done):
    """The way a body is carried in the game, as near as it can be to a clip's own at another pace: the shares it gets up its speed and brakes over."""
    a, b = move['motion']['window']
    t = (when[a:b + 1] - go) / (done - go)
    part = np.arange(b - a + 1) / (b - a)
    tries = [(float(np.abs(share_of(t, r, k) - part).max()), r, k) for r in np.arange(0.05, 0.66, 0.05) for k in np.arange(0.05, 0.96 - r, 0.05)]
    _, rise, brake = min(tries)
    return round(float(rise), 2), round(float(brake), 2)


def quick(paths, body, slow, a, b):
    """Whether a step of these passes what the body's weight allows, played as they are: its limits, or its drive by more than a sixth."""
    cut = [v[a:b] for v in paths]
    if any(len(v) and v.max() > m for v, m in zip(cut, body.limits(False))) or (slow[a:b] > 1).any():
        return True
    return len(cut[0]) > 0 and pace(cut, body.limits(False), 1.0, W['drive'] * G * 1.15)[0].sum() > (b - a) * 1.06


def turning(move):
    """Whether a blow goes on moving through its active frames (a sweep, a charge, a beam), and is not a fall that ends as it lands."""
    a, b, kind = strike(move)
    return b - a > 1 and (kind != 'hit' or 45 < abs(move['hit']['arc'][0] - move['hit']['arc'][1]) < 360)  # (all the way round it is a landing)


def lands(body, points, move):
    """The frame of a clip its blow truly lands on. Its maker often had the strike begin a few frames before the weight was down; a fall given
    its time would make those a long while, so it is the end of that fall that is laid on the game's strike."""
    a, b, kind = strike(move)
    if turning(move) or (b - a > 8 and 'motion' in move):  # (nor does a charge land)
        return a
    slow, most = held(body, points) > 1.0, b - 1 if kind == 'hit' else min(a + 8, move['frames'] - 1)
    if not slow[a - 1:a + 1].any():
        return a
    foot = a
    while foot < most and slow[foot]:
        foot += 1
    return foot


def needed(body, name, points, link):
    """The frames a clip's blow asks for (src/data/heft.ts `Heft`), or none; `link`: it follows another, whose gathering is its own."""
    move = body.keyed[name]
    at = strike(move)
    if at is None:
        return {}
    a, b, kind = at
    frames = move['frames']
    floor = 0 if link or kind not in THROWN else round(W['windup'] * np.sqrt(body.height / W['man']) * 60)
    if name in QUICK:
        return {'windup': floor} if floor > a else {}
    paths = body.path(points, move)
    limits, drive = body.limits(), W['drive'] * G * MARGIN
    bare = held(body, points)
    row, spent, way = {}, 0, move.get('motion')
    down = lands(body, points, move)

    def takes(i, j, least, start, slow):
        w, end = pace([v[i:j] for v in paths], limits, least, drive, start, slow[i:j])
        return float(w.sum()), end
    if way and way['dir'] == 'facing' and quick(paths, body, bare, max(0, a - 20), b):
        slow = floors(body, points, move, paths)
        go = way['window'][0]
        before, end = takes(0, go, KEEP, 0.6, slow)
        lead, end = takes(go, down, 1.0, end, slow)
        after, end = takes(down, b, 1.0, end, slow)
        before, lead, after = max(int(np.ceil(before)), 1 if go else 0), int(np.ceil(lead)), int(np.ceil(after))
        active = b - a if way['distance'] < 0.6 * body.height else max(b - a, int(round(after * 0.75)))
        when = np.concatenate([np.zeros(go), before + np.concatenate([[0], np.cumsum(pace([v[go:b] for v in paths], limits, 1.0, drive, 0.6, slow[go:b])[0])])])
        when[go:] = before + (when[go:] - before) * (lead + after) / (when[-1] - before)
        rise, brake = eased(when, move, before, before + lead + after)
        row.update(windup=before + lead, travel={'lead': lead, 'trail': max(0, after - active), 'rise': rise, 'brake': brake})
        if active > b - a:
            row['active'] = active
        spent = row['travel']['trail']
        rest = takes(b, frames, KEEP_AFTER, 0.6, slow)[0]
    else:
        gather, end = takes(0, down, KEEP, 0.6, bare)
        if quick(paths, body, bare, 0, down):
            row['windup'] = int(np.ceil(gather))
        if turning(move):
            strikes, end = takes(a, b, 1.0, end, bare)
            if quick(paths, body, bare, a, b):
                row['active'] = int(np.ceil(strikes))
            rest = takes(b, frames, KEEP_AFTER, end, bare)[0]
        else:
            rest = takes(down, frames, KEEP_AFTER, end, bare)[0] - (b - a)
    if quick(paths, body, bare, b if turning(move) else down, frames) and rest + spent > frames - b:
        row['recovery'] = int(np.ceil((rest + spent) / body.recovers.get(name, 1)))
    elif spent:
        row['recovery'] = int(np.ceil((frames - b + spent) / body.recovers.get(name, 1)))
    if floor > max(a, row.get('windup', 0)):
        row['windup'] = floor
    return {k: v for k, v in row.items() if not (k in ('windup', 'active') and v <= (a if k == 'windup' else b - a))}


def as_played(body, name, row):
    """The numbers of a move as the game makes them with a row of the table laid over it (src/data/attacks.ts)."""
    move = json.loads(json.dumps(body.keyed[name]))
    a, b, kind = strike(move)
    one = kind in ('volley', 'marks', 'wave', 'cloud', 'pool', 'shot')
    windup, active = max(a, row.get('windup', 0)), max(b - a, row.get('active', 0))
    rest = max(move['frames'] - b, int(round(row.get('recovery', 0) * body.recovers.get(name, 1))))
    move['frames'] = windup + active + rest
    if one:
        move[kind]['frame'] = windup
    for k in ('hit', 'sweep', 'barrage', 'effect', 'pull', 'sanity'):
        if k in move:
            move[k]['window'] = [windup, windup + active]
    go = move.get('motion')
    if go and go['dir'] == 'facing':
        r = row.get('travel', {'lead': a - go['window'][0], 'trail': 0})
        go['window'] = [windup - r['lead'], windup + active + r['trail']]
        go.update({k: r[k] for k in ('rise', 'brake') if k in r})
    elif go and go['dir'] == 'back':
        go['window'] = [f - b + windup + active for f in go['window']]
    return move


def settled(body, name, c, link, have=None):
    """The row a clip needs, tried: laid out on it, whatever still goes too quick is given more until nothing does."""
    points = body.points(c)
    row = needed(body, name, points, link)
    for k, v in (have or {}).items():
        row[k] = max(row.get(k, v), v, key=lambda t: t['lead'] + t['trail']) if k == 'travel' else max(row.get(k, 0), v)
    was = body.keyed[name]
    if strike(was) is None or name in QUICK:
        return row
    most = body.limits(False)
    for _ in range(16):
        now = as_played(body, name, row)
        tried = points
        if differs(was, now):
            at = places(clock(body, name, points, was, now), now['frames'])
            tried = along(points, at)
            tried[:, :, 2] += (carried(was, at) - carried(now, np.arange(len(tried))))[:, None]
        over = np.max([v / (m * 0.97) for v, m in zip(body.path(tried, now), most)], axis=0)
        hard, (top, foot) = body.falls(tried)
        hard /= W['drive'] * 0.9  # (its turns are eased one by one when it is laid out, which gives a little back)
        if over.max() <= 1 and hard <= 1:
            break
        a, b, _ = strike(now)
        lead, trail = (row.get('travel', {}).get(k, 0) for k in ('lead', 'trail'))
        ends = {'before': (0, a - lead), 'lead': (a - lead, a), 'active': (a, b if turning(was) or lead else a), 'trail': (b, b + trail), 'after': (b + trail if turning(was) or lead else a, now['frames'])}
        span = (int(over.argmax()), int(over.argmax()) + 1) if over.max() > hard ** 0.5 else (top, foot)
        part = max(ends, key=lambda k: min(ends[k][1], span[1]) - max(ends[k][0], span[0]))
        grow = int(np.ceil((ends[part][1] - ends[part][0]) * min(0.3, max(0.03, float(over.max()) - 1, hard ** 0.5 - 1)))) + 1
        held_for = lambda n: int(np.ceil(n / body.recovers.get(name, 1)))  # noqa: E731
        if part in ('before', 'lead'):
            row['windup'] = a + grow
        elif part == 'active':
            row['active'] = b - a + grow
        else:
            row['recovery'] = held_for(now['frames'] - b + grow)
        if part in ('lead', 'trail'):
            row['travel'] = {**row['travel'], part: row['travel'][part] + grow}
    else:
        print(f'{body.name} {c["name"]}: still {over.max():.2f} of what its weight allows, its fall {hard:.2f}', file=sys.stderr)
    if 'travel' in row:  # (its way in the game as near its own as can be, so that it is carried and drawn in one place)
        now = as_played(body, name, row)
        go, done = now['motion']['window']
        row['travel']['rise'], row['travel']['brake'] = eased(clock(body, name, points, was, now), was, go, done)
    return row


def snaps(rot):
    """The least frames each step of a clip may take for no bone to turn further in one frame than a seam may (seams.py: 75 degrees)."""
    q = upright(rot)
    return 2 * np.arccos(np.clip(np.abs((q[1:] * q[:-1]).sum(-1)), 0, 1)).max(axis=1) / SNAP


def clock(body, name, points, was, now, least=0.0):
    """When each step of a clip is reached as the game plays its move: for the clip's frames 0..F, the frames of the move they fall on.
    `was`: the numbers it was keyed to; `now`: those it is to lie on. Part by part: what comes before it sets off, its way until it
    strikes, its strike until it stands, and after. `least`: the least frames a step may take besides (`snaps`)."""
    paths = body.path(points, was)
    limits, drive = body.limits(), W['drive'] * G * MARGIN
    go, go2 = was.get('motion'), now.get('motion')
    rides = bool(go and go2 and go['dir'] == 'facing' and list(go['window']) != list(go2['window']))
    slow = floors(body, points, was, paths) if rides else held(body, points)
    if name in QUICK:
        limits, drive, slow = [1e9, 1e9], 1e9, slow * 0
    slow = np.maximum(slow, least)
    if strike(was) is None:
        return paced(body, name, points, paths, [(0, 0), (was['frames'], now['frames'])], limits, drive, slow, now['frames'])
    (a, b, _), (a2, b2, _) = strike(was), strike(now)
    stops = [(0, 0), (lands(body, points, was) if name not in QUICK else a, a2), (was['frames'], now['frames'])]
    if turning(was) or rides:
        stops.insert(2, (b, go2['window'][1] if rides else b2))
    if rides and go['window'][0] > 0 and go2['window'][0] > 0:
        stops.insert(1, (go['window'][0], go2['window'][0]))
    return paced(body, name, points, paths, stops, limits, drive, slow, now['frames'])


def paced(body, name, points, paths, stops, limits, drive, slow, frames):
    """The pace between the frames of a clip that must fall on given frames of its move (`stops`), so that nothing falls faster than its weight."""
    for _ in range(12):
        when, speed = [np.zeros(1)], 0.6
        for (i, i2), (j, j2) in zip(stops, stops[1:]):
            w = fitted([v[i:j] for v in paths], limits, j2 - i2, drive, speed, slow[i:j])
            speed = max(0.6, max(float(v[j - 1]) / w[-1] for v in paths)) if len(w) else speed
            when.append(i2 + np.cumsum(smoothed(w, j2 - i2)))
        when = np.concatenate(when)
        if name in QUICK:
            break
        at = places(when, frames)
        hard, (top, foot) = body.falls(along(points, at))
        if hard <= W['drive'] * 0.86:
            break
        i, j = int(at[top]), int(np.ceil(at[foot]))  # (what the easing between its frames gave back)
        slow[i:j] = np.maximum(slow[i:j], np.diff(when)[i:j]) * max(1.03, np.sqrt(hard / (W['drive'] * 0.84)))
    return when


# --- the clip laid out -----------------------------------------------------------------------------------------------------------------


def upright(q):
    """Quaternions of one bone through a clip, each on the side of the one before it."""
    q = np.array(q, float)
    flip = np.where((q[1:] * q[:-1]).sum(-1) < 0, -1.0, 1.0)
    q[1:] *= np.cumprod(flip, axis=0)[..., None]
    return q


def along(values, at):
    """A track's values at places between its frames, eased from one to the next without passing either (monotone cubic)."""
    from scipy.interpolate import PchipInterpolator
    values = np.asarray(values, float)
    if np.ptp(values, axis=0).max() < 1e-9:
        return np.repeat(values[:1], len(at), 0)
    return PchipInterpolator(np.arange(len(values)), values, axis=0)(at)


def places(when, frames):
    """Where in a clip each frame of the move it is laid out on falls."""
    when = np.array(when)
    when[-1] = frames
    return np.interp(np.arange(frames + 1), np.maximum.accumulate(when + np.arange(len(when)) * 1e-9), np.arange(len(when)))


def relaid(body, c, was, now):
    """A clip (as keykit.bake gives it: name, frames, markers, rot, pos and what else it has) from the move `was` onto the move `now`."""
    name = c['name'].split('@')[0]
    when = clock(body, name, body.points(c), was, now, snaps(c['rot']))
    at = places(when, now['frames'])
    out = {**c, 'frames': now['frames']}
    rot = along(upright(c['rot']), at)
    out['rot'] = rot / np.linalg.norm(rot, axis=-1, keepdims=True)
    out['pos'] = along(c['pos'], at)
    for k in ('morph', 'scale'):
        if c.get(k) is not None and np.size(c[k]):
            out[k] = along(c[k], at)
    # carried by the game on other frames than it was: the body stays over the ground its maker had it on
    slip = (carried(was, at) - carried(now, np.arange(now['frames'] + 1))) / body.scale
    if np.abs(slip).max() > 1e-6:
        for i, bone in enumerate(body.meta['bones']):
            if bone['parent'] < 0:
                out['pos'][:, i, 2] += slip
    out['slip'] = float(np.abs(slip).max() * body.scale)
    moved = lambda f: int(np.clip(round(float(np.interp(f, np.arange(len(when)), when))), 0, now['frames']))  # noqa: E731
    out['markers'] = {k: [moved(f) for f in v] for k, v in c['markers'].items()}
    a, b, _ = strike(now) or (0, 0, '')
    for k, f in (('hit0', a), ('hit1', b), ('loose', a)):
        if k in c['markers'] and b:
            out['markers'][k] = [f]
    out['when'] = moved
    return out


def laid(body, clips):
    """The clips a creature's module solved, each blow whose move its weight has changed laid out on the game's frames (build.py, reclip.py)."""
    out = []
    for c in clips:
        was, now = moves_of(body, c)
        out.append(relaid(body, c, was, now) if differs(was, now) or steady(body, c) else c)
    return out


def laid_out(name, meta, blob, clips):
    """`laid`, for what build.py and reclip.py have in hand: the model as far as it is written, and its solved clips. What a body never seen
    whole shows of itself through them (meta `unseen`) is laid with them. A creature the export does not know is left as it is keyed."""
    if not os.path.exists(GAME) or name not in json.load(open(GAME)):
        return clips
    body = Body(name, meta, bytes(blob.bytes() if hasattr(blob, 'bytes') else blob), s7m.lod(meta, blob.bytes() if hasattr(blob, 'bytes') else blob, 0))
    if not body.great:
        return clips
    out = laid(body, clips)
    for c in out:
        if 'when' in c:
            shown(meta, c['name'], c['when'])
    return out


def moves_of(body, clip):
    """The move a clip was keyed to, and as it is played; a change of phase has none, and keeps its frames."""
    name = clip['name'].split('@')[0]
    own = {'frames': clip['frames']} if steady(body, clip) else None
    return body.keyed.get(name, own), body.played.get(name, own)


def steady(body, clip):
    return (body.name, clip['name']) in STEADY


def differs(was, now):
    timing = lambda m: (m['frames'], strike(m), json.dumps(m.get('motion')))  # noqa: E731
    return bool(was and now and timing(was) != timing(now))


def shown(meta, name, moved):
    """What a body never seen whole shows of itself through a clip (render/models/modelShows.ts), on the clip's new frames."""
    seen = meta.get('unseen')
    if not seen:
        return
    for row in seen.get('shows', {}).get(name, []):
        row[1:5] = [moved(f) for f in row[1:5]]
    for row in seen.get('lapses', {}).get(name, []):
        row[:] = [moved(f) for f in row]


# --- the shipped files -----------------------------------------------------------------------------------------------------------------


def shipped(body, clip, sk_names):
    """A shipped clip's frames, as keykit.bake gives a solved one's."""
    import reclip
    rot, pos, morph, scale = reclip.tracks(body.meta, body.blob, sk_names, clip)
    return {'name': clip['name'], 'frames': clip['frames'], 'loop': clip['loop'], 'stride': clip['stride'], 'markers': clip['markers'], 'rot': rot, 'pos': pos,
            **({'morph': morph} if morph.shape[1] else {}), **({'scale': scale} if scale is not None else {})}


class Names:
    def __init__(self, meta):
        self.names = [b['name'] for b in meta['bones']]


def blows(body):
    for clip in body.meta['clips']:
        name = clip['name'].split('@')[0]
        if not clip['loop'] and name in body.keyed and strike(body.keyed[name]):
            yield name, clip


def need(name, base=None):
    body = Body(name, base=base)
    if not body.great:
        return {}, {}
    links = {m.get('then') for m in body.keyed.values()}
    out, reels = {}, {}
    for blow, clip in blows(body):
        if clip['frames'] != body.keyed[blow]['frames']:
            raise SystemExit(f'{name}: {clip["name"]} no longer lies on the frames it was keyed to: name the revision it does with --base')
        out.setdefault(blow, []).append(shipped(body, clip, Names(body.meta)))
    rows = {}
    for blow, clips in out.items():
        if blow in SHARED:
            continue
        row = {}
        for c in clips * (2 if len(clips) > 1 else 1):  # (a blow of several phases is one blow: long enough for each)
            row = settled(body, blow, c, blow in links, row)
        rows[blow] = row
    for clip in body.meta['clips']:
        base = clip['name'].split('@')[0]
        if base in REELS:
            c = shipped(body, clip, Names(body.meta))
            points = body.points(c)
            slow = held(body, points)
            if (slow > 1.0).any():
                n = int(np.ceil(np.maximum(slow, 1.0).sum()))
                while body.falls(along(points, places(clock(body, base, points, {'frames': clip['frames']}, {'frames': n}), n)))[0] > W['drive']:
                    n += 2
                reels[base] = max(reels.get(base, 0), n)
    return {k: v for k, v in rows.items() if v}, reels


def measure(name, base=None):
    """Each blow's delivery as the game plays it now, or, at a revision `base`, as it was keyed: [(clip, half, quarter, the g it falls at,
    its gathering, a man's seconds, whether that is too short: an opening blow made with its weight)]."""
    body = Body(name, base=base)
    links = {m.get('then') for m in body.keyed.values()}
    out = []
    for blow, clip in blows(body):
        move = (body.keyed if base else body.played)[blow]
        a, b, kind = strike(move)
        c = shipped(body, clip, Names(body.meta))
        points = body.points(c)
        paths = body.path(points, move)
        out.append((clip['name'], *[float(v.max()) / body.root for v in paths], body.falls(points)[0], a / 60 / np.sqrt(body.height / W['man']),
                    kind in THROWN and blow not in links and blow not in SHARED and round(a / 60 / np.sqrt(body.height / W['man']), 2) < W['windup']))
    return out


def quicker(name, row):
    """Whether a measured blow is quicker than its mass allows (tests/bossWeight.test.ts allows a drive of 2.9 g, for what the keys give back)."""
    clip, half, quarter, fall, _, short = row
    fast = clip.split('@')[0] not in QUICK and (half > W['half'] or quarter > W['quarter'] or fall > 2.9)
    return fast or short


def summary(ids, was, now):
    """The bodies' measures as a table of markdown: how many of each one's blows are too quick, and its quickest, before and after."""
    game = json.load(open(GAME))
    out = ['| Body | H (m) | Blows | Too quick | Half | Quarter | Falls (g) | Gathers (s) |', '|---|---|---|---|---|---|---|---|']
    for n, a, b in zip(ids, was, now):
        pair = lambda f, d=1: f'{f(a):.{d}f} → {f(b):.{d}f}'  # noqa: E731
        peak = lambda i: lambda rows: max(r[i] for r in rows if r[0].split('@')[0] not in QUICK)  # noqa: E731
        least = lambda rows: min((r[4] for r in rows if thrown(game[n]['played'][r[0].split('@')[0]], r[0], game[n]['played'])), default=0)  # noqa: E731
        out.append(f'| {n} | {game[n]["height"]:.1f} | {len(b)} | {sum(quicker(n, r) for r in a)} → {sum(quicker(n, r) for r in b)} | {pair(peak(1))} | {pair(peak(2))} | {pair(peak(3))} | {pair(least, 2)} |')
    return '\n'.join(out)


def thrown(move, clip, moves):
    """Whether a clip is an opening blow made with the body's weight: one its size sets the gathering of."""
    name = clip.split('@')[0]
    return strike(move)[2] in THROWN and name not in {m.get('then') for m in moves.values()} and name not in SHARED


def lay(name, base=None):
    """The shipped clips a weight has been given to, written out on the game's frames; every other byte is as it was."""
    import hashlib
    import keykit
    import reclip
    meta, blob = shipped_at(name)
    sk = Names(meta)
    if 'rot_tolerance' in open(os.path.join(HERE, 'creatures', f'{name}.py')).read():  # (its planted limbs are held closer than the rest: its module says how close)
        sk = reclip.load(name)[1]
    body = Body(name, base=base)
    fresh = []
    for clip in body.meta['clips']:
        was, now = moves_of(body, clip)
        if clip['loop'] or not (differs(was, now) or steady(body, clip)):
            continue
        if clip['frames'] != was['frames']:
            raise SystemExit(f'{name}: {clip["name"]} no longer lies on the frames it was keyed to: name the revision it does with --base')
        c = relaid(body, shipped(body, clip, sk), was, now)
        if 'unseen' in body.meta:
            meta['unseen'] = body.meta['unseen'] if not fresh else meta['unseen']
        shown(meta, clip['name'], c['when'])
        fresh.append(c)
        print(f'  {clip["name"]}: {was["frames"]} -> {now["frames"]} frames' + (f', strikes at {strike(was)[0]} -> {strike(now)[0]}' if strike(was) else '') + (f', the body at most {c["slip"]:.2f} m from where it is carried' if c['slip'] > 0.01 else ''))
    if not fresh:
        return
    out, kept = reclip.carried_over(meta, blob, {c['name'] for c in fresh})
    rows = {c['name']: keykit.clip_block(out, sk, c) for c in fresh}
    meta['clips'] = [rows.get(c['name'], c) for c in kept]
    meta['selfHit']['digest'] = hashlib.sha256(out.bytes()).hexdigest()[:16]  # (the same poses, gone through at another pace: what was measured of them stands)
    open(os.path.join(capfit.MODELS, f'{name}.s7m'), 'wb').write(s7m.pack(meta, out))


def table(rows, reels):
    text = open(TABLE).read()
    laid_in = lambda text, name, body: re.sub(r'(export const ' + name + r'\b[^=]*= )\{.*?\n?\};', lambda m: m.group(1) + '{\n' + body + ('\n' if body else '') + '};', text, count=1, flags=re.S)  # noqa: E731
    key = lambda n: (lambda m: f"'{m[1]}#{m[2]}'" if m else n)(re.match(r'(.+)_(eldritch|boss)$', n))  # noqa: E731  (a form of a creature, as the game's tables name one)
    text = laid_in(text, 'REEL', '\n'.join(f'  {key(n)}: {{ ' + ', '.join(f'{k}: {v}' for k, v in reels[n].items()) + ' },' for n in sorted(reels) if reels[n]))
    said = []
    for name in sorted(rows):
        if rows[name]:
            said.append(f'  {key(name)}: {{')
        for blow, r in rows[name].items():
            parts = [f'{k}: {r[k]}' for k in ('windup', 'active', 'recovery') if k in r]
            if 'travel' in r:
                parts.append('travel: { ' + ', '.join(f'{k}: {v}' for k, v in r['travel'].items()) + ' }')
            said.append(f'    {blow}: {{ {", ".join(parts)} }},')
        if rows[name]:
            said.append('  },')
    return laid_in(text, 'HEFT', '\n'.join(said))


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('ids', nargs='*')
    ap.add_argument('--need', action='store_true')
    ap.add_argument('--write', action='store_true')
    ap.add_argument('--measure', action='store_true')
    ap.add_argument('--lay', action='store_true')
    ap.add_argument('--base')
    ap.add_argument('--md', action='store_true')
    a = ap.parse_args()
    game = json.load(open(GAME))
    ids = a.ids or [n for n, g in game.items() if g['height'] >= W['great'] and n not in UNHELD]
    from concurrent.futures import ProcessPoolExecutor
    with ProcessPoolExecutor(min(4, len(ids))) as pool:
        if a.need:
            both = dict(zip(ids, pool.map(need, ids, [a.base] * len(ids))))
            rows, reels = {n: b[0] for n, b in both.items()}, {n: b[1] for n, b in both.items()}
            for n in sorted(rows):
                for blow, r in rows[n].items():
                    at = strike(game[n]['moves'][blow])
                    print(f'{n:22} {blow:24} {at[0]:3}+{at[1] - at[0]}/{game[n]["moves"][blow]["frames"]:3} -> {r}')
                if reels[n]:
                    print(f'{n:22} {reels[n]}')
            if a.write:
                if a.ids:
                    raise SystemExit('--write lays the whole table: name no ids')
                new = table(rows, reels)
                open(TABLE, 'w').write(new)
        if a.measure:
            measured = list(pool.map(measure, ids, [None if a.md else a.base] * len(ids)))
            if a.md:
                print(summary(ids, list(pool.map(measure, ids, [a.base] * len(ids))), measured))
                return
            for n, rows in zip(ids, measured):
                for clip, half, quarter, fall, wind, short in rows:
                    fast = (' FAST' if half > W['half'] or quarter > W['quarter'] or fall > W['drive'] else '') + (' SHORT' if short else '')
                    print(f'{n:22} {clip:26} half {half:5.2f} quarter {quarter:5.2f} falls {fall:5.2f} g gathers {wind:.2f}{fast}')
        if a.lay:
            list(pool.map(lay, ids, [a.base] * len(ids)))


if __name__ == '__main__':
    main()
