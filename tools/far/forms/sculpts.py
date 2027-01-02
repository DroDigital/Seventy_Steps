"""
What was sculpted in Tripo Studio from the tales' own words (sources.json says each one's) and stands at the horizon or goes upon the sea (docs/HORIZON.md):
each wears the Studio's own picture as it came; here it is thinned, set up at its size, and given the joints it breathes, rows or turns its head by. Places
are told in shares of its height, x to its right as one looks at it, y up, z toward whoever looks.
"""

from __future__ import annotations

import numpy as np
from PIL import Image

from land import smoothstep
from mesh import MAT, Mesh, evened, join, occlude
from registry import form
from stone import lathe
from studio_sculpt import bare, colours, hanging, loosen, nearest_colour, sculpt, soften, wears, weedy
from rigging import oars, spar


class Figure:
    """One that is not a ship: its sculpt a unit high while its joints are hung, and its size last."""

    def __init__(self, name: str, mat: str = 'hide', **how):
        self.m, self.page = sculpt(name, 1.0, mat=mat, **how)
        self.x, self.y, self.z = self.m.pos.T
        self.joints = [('root', None, (0.0, 0.0, 0.0))]
        self.hold = [np.zeros(len(self.m.pos))]
        self.marks: list[dict] = []
        self.more = []

    def joint(self, name, parent, at, hold):
        """A joint, and how much it holds of each vertex, over what its parent holds (the last to ask has it)."""
        self.joints.append((name, parent, at))
        self.hold.append(np.clip(hold, 0, 1))
        return self

    def thin(self, where):
        """What the light comes through: a wing, a fin."""
        self.m.mat[where > 0.5, 0] = MAT['web']
        return self

    def loose(self, free):
        """What hangs on it and goes with the air."""
        loosen(self.m, free)
        return self

    def front(self, x, y, r=0.012):
        """How far out its face stands at a place seen from the front."""
        near = (np.abs(self.x - x) < r) & (np.abs(self.y - y) < r)
        return float(self.z[near].max()) if near.any() else 0.0

    def eye(self, x, y, size, joint, sunk=0.5, blinks=False):
        t = np.linspace(-np.pi / 2, np.pi / 2, 6)
        e = lathe(np.stack([np.cos(t) * size + 1e-5, np.sin(t) * size], 1), 8, mat='glow').moved((x, y, self.front(x, y) - size * sunk))
        e.mat[:, 3] = 210 if blinks else 0
        self.more.append((e, joint))
        return self

    def made(self, tall, sink=0.0, stretch=(1.0, 1.0, 1.0), reach=0.17):
        """The form as the game has it: `tall` metres high, its foot `sink` of that under the ground."""
        ids = {n: i for i, (n, _, _) in enumerate(self.joints)}
        m = self.m
        if len(ids) > 1:
            left = np.ones(len(m.pos))
            share = np.zeros((len(m.pos), len(ids)))
            for k in range(len(ids) - 1, 0, -1):  # the last first, each of what is left
                share[:, k] = left * self.hold[k]
                left = left - share[:, k]
            share[:, 0] = left
            two = np.argsort(-share, axis=1, kind='stable')[:, :2]
            a = np.take_along_axis(share, two, 1)
            first = np.round(a[:, 0] / np.maximum(a.sum(1), 1e-9) * 255)
            m.bone = np.stack([two[:, 0], two[:, 1], first, 255 - first], 1).astype(np.int64)
        size = np.asarray(stretch, float) * tall
        down = np.array([0.0, -sink * tall, 0.0])
        m = occlude(m.moved(down, scale=size), 0.012 * tall, reach * tall, 48, 0.2)
        parts = [m]
        for e, j in self.more:
            e = wears(e.moved(down, scale=size), self.page, (0.5, 0.5))
            e.bone = np.tile([ids[j], 0, 255, 0], (len(e.pos), 1))
            parts.append(e)
        meta = {'page': self.page}
        if len(ids) > 1:
            meta['bones'] = [{'name': n, 'parent': ids[p] if p else -1, 'at': [round(float(v), 3) for v in np.asarray(at) * size + down]} for n, p, at in self.joints]
        return join(parts), meta

    def chain(self, name, parent, at, hold, along, soft=0.35):
        """A feeler, a stalk: joints one from the next at the places `at`; `along` says how far along it each vertex is, 0 at its root and one more at each joint."""
        for k, p in enumerate(at):
            self.joint(f'{name}{k}', f'{name}{k - 1}' if k else parent, p, hold * smoothstep(k - soft, k + soft, along) if k else hold)
        return self


def on(v, a, b):
    """From 0 at a to 1 at b, softly."""
    return smoothstep(0.0, 1.0, (np.asarray(v, float) - a) / (b - a))


def line(v, at, to):
    return np.interp(v, at, to)


@form('kneeling', sides=(0, -45, 180))
def kneeling():
    """Beyond the blasted heath: gaunt, on its hands and knees, so long there that a wood has grown on its back; 'the trees grew too thickly, and their trunks were too big'."""
    f = Figure('kneeling', stray=0.0007)
    x, y = f.x, f.y
    f.joint('chest', 'root', (-0.24, 0.42, 0), np.where((x > 0.18) & (y < 0.72), on(y, 0.12, 0.72), on(y, 0.44, 0.66) * on(x, -0.34, 0.1)))  # (its hands stay where they are planted)
    f.joint('neck', 'chest', (0.36, 0.77, 0), on(x, 0.36, 0.47) * on(y, 0.3, 0.42))
    f.joint('head', 'neck', (0.5, 0.7, 0), on(x, 0.47, 0.53) * on(y, 0.3, 0.42))
    return f.loose(weedy(f.m, f.page) * (1 - on(y, 0.7, 0.9) * 0.6)).made(560, 0.012)


@form('embracing', sides=(0, -40, 40))
def embracing():
    """'Vast, Polyphemus-like, and loathsome, it darted like a stupendous monster of nightmares to the monolith, about which it flung its gigantic scaly arms, the while it bowed its hideous head.'"""
    f = Figure('embracing')
    x, y = f.x, f.y
    f.joint('chest', 'root', (-0.24, 0.06, 0), (1 - on(x, -0.14, 0.08)) * on(y, 0.04, 0.36))  # its back heaves; its hands hold
    f.joint('head', 'chest', (-0.12, 0.68, 0), on(x, -0.2, -0.05) * (1 - on(x, 0.12, 0.14)) * on(y, 0.5, 0.6))
    back = line(y, [0.0, 0.4, 0.6, 0.72, 0.8], [-0.345, -0.335, -0.29, -0.21, -0.1])
    fin = np.maximum(on(back - x, 0.005, 0.05) * (y < 0.8), on(y, line(x, [-0.2, -0.05, 0.1], [0.77, 0.82, 0.83]), line(x, [-0.2, -0.05, 0.1], [0.8, 0.86, 0.87])) * (x < 0.12))
    f.joint('fin', 'chest', (-0.26, 0.5, 0), fin * 0.8)
    f.thin(fin)
    f.eye(0.108, 0.622, 0.0085, 'head', 0.7, blinks=True)
    f.loose(np.maximum(weedy(f.m, f.page), fin * 0.5))
    return f.made(744, 0.035)


@form('carven', sides=(0, -45, 90))
def carven():
    """'Those dog-like mountains carven into monstrous watching statues... they squatted there in a hellish half circle, and their right hands were raised in menace against mankind... their mitred double heads.' The heads turn when no one looks."""
    f = Figure('carven', mat='rock')
    held = on(f.y, 0.7, 0.77) * (1 - on(np.abs(f.x), 0.15, 0.17))
    for k, s in enumerate((-1, 1)):
        f.joint(f'head{k}', 'root', (s * 0.08, 0.74, -0.14), held * on(f.x * s, -0.006, 0.006))
    return f.made(740, 0.02)


@form('ngranek', sides=(0, -45, 90))
def ngranek():
    """'Carved on the mountain that hidden side... it was the face of a god chiselled by the hands of gods: long narrow eyes and long-lobed ears, thin nose and pointed chin... haughty and majestic, as if the sunset had caught it there.'"""
    return Figure('ngranek', mat='rock').made(760, 0.03)


@form('wood_body', sides=(0, -45, 45))
def wood_body():
    """The wood that is a body: she lies along the whole of the north, her horns branching over her, her young's nests in her hollows; and every tree stands out of her."""
    f = Figure('wood_body', stray=0.0007)
    x, y = f.x, f.y
    f.joint('chest', 'root', (0.25, 0.0, 0), on(y, 0.1, 0.4) * on(x, -0.35, 0.0))
    over = line(x, [-0.5, -0.2, 0.0, 0.05], [0.3, 0.5, 0.62, 2.0])
    f.joint('head', 'root', (-0.45, 0.16, 0.12), np.maximum((1 - on(x, -0.5, -0.36)) * on(y, 0.0, 0.12), on(y, over - 0.03, over + 0.03) * (x < 0.05)))
    top = on(y, over - 0.03, over + 0.03)
    wood = on(y, 0.42, 0.55) * (1 - top * (x < 0.05)) * 0.55  # every tree on her stirs, and the moss
    f.loose(np.maximum(wood, weedy(f.m, f.page)))
    # and her young look out of the hollows of her side, a few at a time
    r = np.random.default_rng(1000)
    hollow = occlude(f.m.moved(), 0.006, 0.12, 48, 0.0).ao
    dark = np.flatnonzero((hollow < np.quantile(hollow[(y > 0.06) & (y < 0.4)], 0.1)) & (y > 0.07) & (y < 0.4) & (f.m.nrm[:, 2] > 0.1))
    lid = np.linspace(-np.pi / 2, np.pi / 2, 5)
    at: list = []
    for k in r.permutation(dark):
        p = f.m.pos[k]
        if all(np.linalg.norm(p - q) > 0.045 for q in at):
            at.append(p)
        if len(at) == 46:
            break
    for k, p in enumerate(at):
        size = r.uniform(0.0035, 0.0065)
        for s in (-1, 1):
            e = lathe(np.stack([np.cos(lid) * size + 1e-5, np.sin(lid) * size], 1), 6, mat='glow').moved(p + (s * size * 1.9, 0, size * 1.6))
            e.mat[:, 2], e.mat[:, 3] = 74, 4 * k + 1
            f.more.append((e, 'chest'))
    return f.made(640, 0.02, stretch=(1.16, 1, 1))


@form('leviathan', sides=(90, 40))
def leviathan():
    """Something passing: so long that its back is in the water in three places at once. Its joints lie along it, from its brow at +z to its tail."""
    long, n = 190.0, 26
    m, page = sculpt('leviathan', 1, yaw=90, mat='wet')
    lo, hi = m.pos[:, 2].min(), m.pos[:, 2].max()
    k = long / (hi - lo)
    m.mat[(np.abs(m.pos[:, 0]) < 0.022) & ((m.pos[:, 1] > 0.53) | (m.pos[:, 2] < lo + 0.27)), 0] = MAT['web']  # its fins, and its tail
    m = m.moved((0, -0.4, -(lo + hi) / 2)).moved(scale=(k * 0.66, k * 0.66, k))
    at = np.clip((long / 2 - m.pos[:, 2]) / long * (n - 1), 0, n - 1)
    a = np.minimum(at.astype(int), n - 2)
    w = np.round((1 - (at - a)) * 255)
    m.bone = np.stack([a, a + 1, w, 255 - w], 1).astype(np.int64)
    return occlude(m, 0.8, 12, 48, 0.3), {'page': page, 'bones': [{'name': f'back{i}', 'parent': -1, 'at': [0.0, 0.0, float(z)]} for i, z in enumerate(np.linspace(long / 2, -long / 2, n))]}


class Side:
    """How wide a sculpted hull is at its oars, as `oars` asks of a drawn one."""

    def __init__(self, m, low, high):
        self.p = m.pos[(m.pos[:, 1] > low) & (m.pos[:, 1] < high)]

    def at(self, z):
        near = self.p[np.abs(self.p[:, 2] - z) < 1.6]
        return float(np.quantile(np.abs(near[:, 0]), 0.9)) if len(near) else 1.0, 0.0, 0.0


def vessel(name, tall, water, rows, tiers, long, wood, yaw=90, sails=None, cell=0.8, free=None, lines=None, held=None, spars=()):
    """A ship: `tall` metres from her keel to her highest, afloat `water` metres up it; `rows` the places of her oars along her, `tiers` how high each bank leaves her side, `wood` the colour of her picture they wear; `lines`: how thick a line of hers may be and from how high up her they are taken off her, `held` what is not; `spars`: what has to stand without them, (from, to, how thick) in shares of her height."""
    m, page = sculpt(name, tall, yaw=yaw, mat='roof', stray=0.0005)
    if lines:
        m = bare(m, lines[0], lines[1] * tall, held=held(m.pos / tall) if held else None, whole=lines[2] if len(lines) > 2 else 0.3)
    if sails is not None:
        canvas = sails(m.pos / tall, np.asarray(page) / 255.0, m.uv)
        m.mat[canvas, 0] = MAT['cloth']
        loosen(m, free(m, canvas) if free else np.clip(soften(m, canvas.astype(float), 60, held=~canvas) * 1.35, 0, 1))  # (held at her yards and her masts, and freest in the belly)
    if spars:
        like = nearest_colour(m, page, wood)
        m = join([m, *[wears(spar(np.array(a) * tall, np.array(b) * tall, r * tall, r * tall * 0.6, 7, mat='roof'), page, like) for a, b, r in spars]])
    m = evened(occlude(m.moved((0, -water, 0)), cell, 12, 40, 0.3), 1.7)
    if not rows:
        return m, {'page': page}
    parts, joints = oars(Side(m, tiers[0] - 1.5, tiers[-1] + 1.0), np.linspace(*rows), tiers, long, mat='roof')
    like = nearest_colour(m, page, wood)
    names = [('root', None, (0, 0, 0)), *joints]
    ids = {n: i for i, (n, _, _) in enumerate(names)}
    return join([m, *[wears(p, page, like) for p in parts]]), {'page': page, 'bones': [{'name': n, 'parent': ids[p] if p else -1, 'at': [float(v) for v in at]} for n, p, at in names]}


@form('white_ship', sides=(70, 25))
def white_ship():
    """"Out of the South it was that the White Ship used to come when the moon was full and high in the heavens... it would always glide smoothly and silently, its sails distant and its long strange tiers of oars moving rhythmically." """
    m, meta = vessel('white_ship', 62, 3.4, (-15, 21, 13), (2.6, 3.7), (9.5, 11.5), (0.8, 0.76, 0.68), sails=lambda p, t, uv: (p[:, 1] > 0.24) & (np.abs(p[:, 0]) > 0.006) & (p[:, 2] > -0.5) & (p[:, 2] < 0.52),
                     lines=(0.85, 0.25, 0.1), spars=(((0, 0.2, 0.14), (0, 0.985, 0.14), 0.011), ((0, 0.2, -0.22), (0, 0.8, -0.22), 0.01), ((-0.018, 0.285, 0.57), (0.055, 1.0, -0.145), 0.008), ((-0.02, 0.285, 0.04), (0.04, 0.845, -0.465), 0.007)))
    light = lambda at, r: wears(lathe([(0, -1), (0.8, -0.6), (0.8, 0.6), (0, 1)], 6, mat='glow').moved(np.array(at) * 62 - (0, 3.4, 0), scale=r), meta['page'], (0.5, 0.5))  # noqa: E731
    return join([m, light((0, 0.358, -0.625), 0.95), light((0, 0.225, -0.425), 1.2)]), meta


# where the galley's little gilt lanterns hang along her stays, seen from her side: along her (her bow first), and up, in shares of her height
LANTERNS = ((-.57, .535), (-.54, .535), (-.50, .575), (-.45, .625), (-.405, .665), (-.365, .71), (-.325, .755), (-.29, .79), (-.15, .665), (-.13, .61), (-.10, .585), (-.07, .56), (-.035, .54), (.015, .55), (.06, .58), (.11, .625), (.155, .68), (.31, .70), (.34, .66), (.375, .625), (.415, .595), (.45, .565),
            (.48, .535), (.515, .51), (.545, .495), (-.56, .385), (-.53, .355), (-.505, .34), (-.475, .31), (-.435, .30), (-.40, .285), (-.35, .265), (-.31, .255), (-.13, .215), (-.065, .205), (-.035, .205), (0, .205), (.11, .21), (.575, .345))


# her masts, which stand without their stays
GALLEY_MASTS = (((0, 0.2, 0.25), (0, 1.0, 0.25), 0.012), ((0, 0.2, -0.23), (0, 0.94, -0.23), 0.011))


def streamers(m, tall, water):
    """The galley's two long streamers: fast at her mastheads, and looser all the way aft."""
    p = (m.pos + (0, water, 0)) / tall
    for mast, low, high in ((0.245, 0.87, 0.99), (-0.225, 0.83, 0.925)):
        out = (p[:, 1] > low) & (p[:, 1] < high) & (p[:, 2] < mast - 0.012) & (p[:, 2] > mast - 0.46)
        m.mat[out, 1] = np.round(255 * np.clip((mast - p[out, 2]) / 0.4, 0, 1) ** 0.8)


def lamps(m, tall, water, gilt):
    """The middle of each of them: what is gilt there, on each side of her by itself."""
    p = (m.pos + (0, water, 0)) / tall
    out = []
    for z, y in LANTERNS:
        for side in (p[:, 0] < -0.04, np.abs(p[:, 0]) <= 0.04, p[:, 0] > 0.04):
            at = np.array([0.0, y, -z])
            for _ in range(4):
                near = gilt & side & (np.hypot(p[:, 2] - at[2], p[:, 1] - at[1]) < 0.016)
                if near.sum() < 8:
                    break
                at = p[near].mean(0)
            if near.sum() >= 8 and all(np.linalg.norm(at - o) > 0.02 for o in out) and np.ptp(p[near][:, 0]) < 0.05:
                out.append(at)
    return [at * tall - (0, water, 0) for at in out]


@form('galley', sides=(70, 25))
def galley():
    """"...the galleys that sail out of the harbour of Celephaïs toward the misty regions where the sea meets the sky", painted and gilded, hung with lamps."""
    tall, water = 45, 2.4
    m, meta = vessel('galley', tall, water, (-9, 17, 12), (2.3,), (8.5,), (0.72, 0.55, 0.3), sails=lambda p, t, uv: (p[:, 1] > 0.27) & (p[:, 1] < 0.72) & (np.abs(p[:, 2] - 0.3) < 0.1) | (p[:, 1] > 0.3) & (p[:, 1] < 0.69) & (np.abs(p[:, 2] + 0.17) < 0.08) | (p[:, 1] > 0.83) & (np.abs(p[:, 0]) < 0.05),
                     lines=(0.75, 0.26, 0.1), held=lambda p: (p[:, 1] > 0.83) & (np.abs(p[:, 0]) < 0.05), spars=GALLEY_MASTS)
    streamers(m, tall, water)
    whole = sculpt('galley', tall, yaw=90, mat='roof', stray=0.0005)[0].moved((0, -water, 0))  # (as she came, with the stays they hang from)
    c = colours(whole, meta['page'])
    gilt = (c[:, 0] - c[:, 2] > 0.13) & (c[:, 0] - c[:, 1] < 0.3) & ~((c.min(1) > 0.3) & (c[:, 0] - c[:, 2] < 0.32) & (np.abs(whole.pos[:, 0]) > 0.05 * tall))
    lit = [wears(lathe([(0, -1), (0.9, -0.5), (0.9, 0.5), (0, 1)], 6, mat='glow').moved(at, scale=0.5), meta['page'], (0.5, 0.5)) for at in lamps(whole, tall, water, gilt)]
    print('  lamps:', len(lit))
    return join([m, *lit]), meta



def rags(m, canvas):
    """What is left of a dead ship's canvas: it hangs, and the lower it hangs the freer."""
    y = m.pos[:, 1] / np.ptp(m.pos[:, 1])
    weed = (m.pos[:, 1] < np.quantile(m.pos[:, 1], 0.5)) & ~canvas
    return soften(m, canvas.astype(float), 5) * (1 - 0.6 * on(y, 0.6, 0.95)) * np.where(weed, 0.3, 1)


@form('watcher', sides=(0, 50, -90))
def watcher():
    """One of those that come up off Devil Reef to look: "the heads were the heads of fish, with prodigious bulging eyes that never closed". Head and shoulders, at its own size in metres, the level of its eyes a hand over 0; what light its eyes give back is their own matter."""
    m, page = sculpt('watcher', 1.45, mat='wet', stray=0.0012, fewest=9000)
    m = m.moved((-0.068, -1.11, -0.38))
    parts = [occlude(m, 0.02, 0.3, 48, 0.2)]
    for x, y, z in ((0.152, 1.166, 0.53), (-0.033, 1.171, 0.526)):  # a small thing in the middle of a great eye
        at = np.array([x, y, z]) + (-0.068, -1.11, -0.38)
        out = np.array([np.sign(at[0]) * 0.62, 0.32, 0.55])
        at = at + out / np.linalg.norm(out) * 0.022
        parts.append(wears(lathe([(0, -0.046), (0.033, -0.033), (0.046, 0), (0.033, 0.033), (0, 0.046)], 8, mat='glow').moved(tuple(at)), page, (0.5, 0.5)))
    return join(parts), {'page': page}


@form('derelict', sides=(70, 25, 200))
def derelict():
    """A three-master with no one in her: down by the head and lying over, her topmasts gone, what is left of her canvas in ribbons, weed on her to the rail, and the corpse-lights standing on what she has left to stand on."""
    tall = 50
    pale = lambda p, t, uv: (p[:, 1] > 0.45) & (t[(uv[:, 1] * (len(t) - 1)).astype(int), (uv[:, 0] * (len(t[0]) - 1)).astype(int)].mean(1) > 0.5)  # noqa: E731
    m, meta = vessel('derelict', tall, 6.2, None, (), 0, None, yaw=-90, sails=pale, free=rags, lines=(0.7, 0.34))
    lights = [(0, 0.83, -0.455), (0, 0.985, -0.045), (0, 0.925, 0.315), (0, 0.5, 0.63), (0.285, 0.5, -0.03), (-0.285, 0.53, -0.03)]
    lit = [lathe([(0, -0.2), (0.62, 0.35), (0.3, 1.5), (0, 2.9)], 6, mat='glow', win=205, seed=7 * k).moved(np.array(p) * tall - (0, 6.2, 0)) for k, p in enumerate(lights)]
    meta['marks'] = [{'name': 'fire', 'bone': 0, 'at': [0.0, 0.985 * tall - 6.2, -0.045 * tall], 'size': 3}]
    return join([m, *[wears(e, meta['page'], (0.5, 0.5)) for e in lit]]).moved((0, -0.9, 0), pitch=0.06, roll=-0.15), meta


@form('black_galley', sides=(70, 25))
def black_galley():
    """"...the black galleys" that put in at Dylath-Leen for gold and slaves and pay in rubies: three banks of oars that move too briskly and with too even a stroke, and no one ever seen of those that row."""
    tall, water = 54, 4.0
    m, meta = vessel('black_galley', tall, water, (-14, 16, 12), (2.0, 4.0, 6.6), (8.0, 9.8, 11.6), (0.1, 0.1, 0.11), yaw=-90, lines=(0.8, 0.3))
    hull = m.pos + (0, water, 0)
    lit = []
    for z, y, r in [(z, y, 0.011) for z in (-0.515, -0.47) for y in (0.42, 0.53)] + [(0.53, 0.405, 0.0055)]:  # a red light in her house aft that is no lamp's, and what is at her prow has eyes
        near = hull[(np.abs(hull[:, 2] - z * tall) < 1.0) & (np.abs(hull[:, 1] - y * tall) < 1.0)]
        for s in (-1, 1):
            out = (near[:, 0] * s).max() - r * tall * 0.35
            lit.append(wears(lathe([(0, -1), (0.8, -0.6), (0.8, 0.9), (0, 1.3)], 6, mat='glow').moved(scale=r * tall).moved((s * out, y * tall - water, z * tall)), meta['page'], (0.5, 0.5)))
    return join([m, *lit]), meta


@form('seated', sides=(0, -45, 180))
def seated():
    """'The Shapes... on their hexagonal pillars': cloaked, mitred with 'tall, uncertainly coloured mitres', and 'grasping in certain folds of their swathings a long sceptre whose carven head bodied forth a grotesque and archaic mystery'."""
    f = Figure('seated', mat='marble')
    f.joint('body', 'root', (0, 0.34, 0), on(f.y, 0.34, 0.62))
    f.joint('head', 'body', (0, 0.74, 0.08), on(f.y, 0.7, 0.82) * (1 - on(f.z, 0.13, 0.16)))
    cloth = (colours(f.m, f.page).mean(1) > 0.24) & (f.y > 0.33)
    f.loose(soften(f.m, cloth.astype(float), 12) * (1 - on(f.y, 0.36, 0.74)))
    return f.made(560, 0.01)


@form('pipers', sides=(0, -45))
def pipers():
    """'The mindless daemon-sultan... whose vast throng of mindless and amorphous dancers, lulled by the thin monotonous piping of a daemoniac flute': they stand about it in a ring that is never still."""
    made = [sculpt(n, 1.0, mat='hide', stray=0.0011) for n in ('dancer', 'piper')]
    page = Image.new('RGB', (2048, 1024))  # both pictures, side by side
    for k, (_, p) in enumerate(made):
        page.paste(p.resize((1024, 1024), Image.LANCZOS), (k * 1024, 0))
    parts, joints = [], [{'name': 'root', 'parent': -1, 'at': [0.0, 0.0, 0.0]}]
    for m, p in made:  # what drips from them and trails
        c = colours(m, p)
        hangs = (c.mean(1) > 0.42) & (m.pos[:, 1] > 0.3) & (m.pos[:, 1] < 0.9)
        loosen(m, np.clip(soften(m, hangs.astype(float), 5) * 1.3 - 0.2, 0, 1))
    for q, (x, z, h, yaw) in enumerate(((-400, 60, 350, 20), (-235, -120, 300, 28), (-95, 70, 400, -150), (100, -110, 330, -12), (255, 60, 320, 165), (420, -40, 300, -30))):
        kind = q % 2
        m = made[kind][0]
        t = np.clip((m.pos[:, 1] - 0.02) / 0.27, 0, 3)
        a = np.minimum(t.astype(int), 2)
        over = smoothstep(0.1, 0.9, t - a)
        first = len(joints)
        root = np.clip(1 - m.pos[:, 1] / 0.05, 0, 1) > 0.5  # (its roots lie where they lie)
        w = np.round((1 - over) * 255)
        bone = np.stack([first + a, first + a + 1, w, 255 - w], 1).astype(np.int64)
        bone[root] = (0, 0, 255, 0)
        line_ = [np.median(m.pos[np.abs(m.pos[:, 1] - (0.02 + 0.27 * j)) < 0.03][:, [0, 2]], axis=0) if 0 < j < 3 else np.zeros(2) for j in range(4)]
        arms = []
        if kind == 0:  # a dancer's four arms, each from its own shoulder
            px, py = m.pos[:, 0], m.pos[:, 1]
            for k, ((sx, sy, sz), hold) in enumerate((
                    ((-0.1, 0.63, 0.0), on(px, -0.1, -0.16) * (py < line(px, [-0.45, -0.3, -0.17, -0.1], [0.77, 0.755, 0.69, 0.66]))),
                    ((-0.07, 0.75, 0.0), on(px, -0.07, -0.13) * (py >= line(px, [-0.45, -0.3, -0.17, -0.1], [0.77, 0.755, 0.69, 0.66])) * (px < -0.02)),
                    ((0.0, 0.75, 0.0), on(py, 0.745, 0.8) * (np.abs(px + 0.01) < 0.085)),
                    ((0.08, 0.67, 0.0), on(px, 0.09, 0.15) * on(py, 0.5, 0.58)))):
                j = first + 4 + k
                arms.append((f'd{q}arm{k}', first + 2, (sx, sy, sz)))
                out = hold > 0.02
                near = np.where(hold[out] >= 0.5, hold[out], hold[out])
                trunk = np.where(t[out] - a[out] > 0.5, first + a[out] + 1, first + a[out])
                bone[out] = np.stack([np.full(out.sum(), j), trunk, np.round(near * 255), 255 - np.round(near * 255)], 1)
        turn = np.radians(yaw)
        for j, (jx, jz) in enumerate(line_):
            at = (x + h * (jx * np.cos(turn) + jz * np.sin(turn)), h * (0.02 + 0.27 * j), z + h * (jz * np.cos(turn) - jx * np.sin(turn)))
            joints.append({'name': f'd{q}part{j}', 'parent': first + j - 1 if j else 0, 'at': [round(float(v), 2) for v in at]})
        for name, parent, (jx, jy, jz) in arms:
            joints.append({'name': name, 'parent': parent, 'at': [round(float(v), 2) for v in (x + h * (jx * np.cos(turn) + jz * np.sin(turn)), h * jy - 4, z + h * (jz * np.cos(turn) - jx * np.sin(turn)))]})
        one = m.moved(yaw=turn).moved((x, -4, z), scale=h)
        one.uv = m.uv * (0.5, 1) + (0.5 * kind, 0)
        one.bone = bone
        parts.append(one)
    return occlude(join(parts), 4, 60, 40, 0.2), {'page': page, 'bones': joints}


# ---------------------------------------------------------------- R'lyeh

def lip_falls(m, page, many: int, seed: int, drop: tuple[float, float], wide: tuple[float, float], turns=(-np.pi, np.pi)):
    """Water still running out of what the sea has given up: from the lips of its terraces to what lies under them, in threads (shaders/farBody.ts draws them, and lets them fall)."""
    r = np.random.default_rng(seed)
    p = m.pos
    about, out = np.arctan2(p[:, 0], p[:, 2]), np.hypot(p[:, 0], p[:, 2])
    made, taken = [], []
    for _ in range(many * 30):
        if len(made) == many:
            break
        a, y = r.uniform(*turns), r.uniform(np.quantile(p[:, 1], 0.1), np.quantile(p[:, 1], 0.93))
        near = np.abs(np.arctan2(np.sin(about - a), np.cos(about - a))) * out < wide[1] * 0.9
        lip = np.flatnonzero(near & (np.abs(p[:, 1] - y) < 9) & (m.nrm[:, 1] > 0.45))
        if not len(lip):
            continue
        k = lip[np.argmax(out[lip])]
        past = near & (out > out[k] + 1) & (out < out[k] + 16) & (p[:, 1] < p[k, 1] - drop[0])
        if (near & (out > out[k] + 2) & (p[:, 1] > p[k, 1])).any() or any(np.linalg.norm(p[k] - q) < wide[1] * 1.6 for q in taken):
            continue
        foot = max(p[past, 1].max() if past.any() else -1e9, p[k, 1] - drop[1], -6)
        if p[k, 1] - foot < drop[0]:
            continue
        taken.append(p[k])
        ahead, side = np.array([np.sin(about[k]), 0, np.cos(about[k])]), np.array([np.cos(about[k]), 0, -np.sin(about[k])])
        half, rows = r.uniform(*wide) / 2, 7
        pos, tri = [], []
        for j in range(rows):
            t = j / (rows - 1)
            at = np.array([p[k, 0], p[k, 1] + 1.5 + (foot - p[k, 1] - 1.5) * t, p[k, 2]]) + ahead * (1.2 + 5 * np.sqrt(t))
            w = half * (0.55 + 0.6 * t)
            pos += [at - side * w, at - side * w * 0.35 + ahead * 1.2, at + side * w * 0.35 + ahead * 1.2, at + side * w]
            if j:
                for c in range(3):
                    q = (j - 1) * 4 + c
                    tri += [(q, q + 4, q + 1), (q + 1, q + 4, q + 5)]
        one = Mesh.of(np.array(pos), np.array(tri), np.tile(ahead, (len(pos), 1)), mat='water', tint=0)
        made.append(wears(one, page, (0.5, 0.5)))
    return made


@form('rlyeh', sides=(0, -45, 45))
def rlyeh():
    """'The hideous monolith-crowned citadel whereon great Cthulhu was buried', as it came up: terraces of weedy Cyclopean masonry that do not lie true, 'the great carven door with the now familiar squid-dragon bas-relief' ajar on them, and the sea still running out of it."""
    tall = 470
    m, page = sculpt('rlyeh_citadel', tall, mat='wet', stray=0.0005)
    loosen(m, hanging(m, 20, 24))
    m = evened(occlude(m.moved((0, -14, 0)), 5, 90, 40, 0.2), 7)
    return join([m, *lip_falls(m, page, 26, 5, (16, 120), (5, 15))]), {'page': page}


@form('rlyeh_shore', sides=(0, -45, 90, 180))
def rlyeh_shore():
    """'A coast-line of mingled mud, ooze, and weedy Cyclopean masonry which can be nothing less than the tangible substance of earth's supreme terror': towers fallen against each other, a vault turned half out of the ground, and the stones of it as far as the mist goes."""
    tall = 190
    m, page = sculpt('rlyeh_shore', tall, mat='wet', stray=0.0004)
    loosen(m, hanging(m, 12, 18))
    m = evened(occlude(m.moved((0, -9, 0)), 4, 70, 40, 0.2), 6)
    return join([m, *lip_falls(m, page, 9, 8, (14, 70), (4, 9))]), {'page': page}

