"""
The High Priest Not to Be Described, his first body (docs/creature_models/high_priest.md; Phase 16c, 2026-12-22): "a lumpish figure
robed in yellow silk figured with red and having a yellow silken mask over its face ... raising a disgustingly carven flute of ivory in
silk-covered paws and blowing certain loathsome sounds from beneath its flowing yellow mask". It is no man, and never bends like one:
something pads and slumps under the silk, comes up now here, now there, and moves the mask from within.

The silk is high_priest_robed_silk.py's and high_priest_body.py's; how the robe hangs is high_priest_robed_ring.py's; the clips are in
high_priest_clips.py (his life), high_priest_blows.py and high_priest_fall.py. Here is what binds them: his carriage, the solver that
turns a frame's channels into his bones, his parts and anchors. His channels, metres and degrees, in the frame of `root`:

    root, root_at                      the whole of him turned and moved
    hips … head, <bone>_at             the trunk under the silk; `sink` presses it down with the silk
    breath, bulA, bulB, ripple, swirl, flare, drag, sink, slide, pool_at   the robe (high_priest_robed_ring.py); swF, swL, swR, swB: thrusts
    flute_at, flute_way, flute_up      the flute's middle, its way from mouthpiece to bell, its holes; borne by the chest (`flute_on`),
                                       and brought to a bearing paw that cannot reach it (high_priest_robed_arm.brought)
    grip<S>, grip<S>_way, grip<S>_back a paw on the flute: how far along it, which way it lies over it, which way its back faces
    free<S>                            0 on the flute, 1 where paw<S>_at, paw<S>_way and paw<S>_back have it
    curl<S>, elbow<S>, arm<S>_at       the paw's end bent; which way the elbow goes; the arm's root moved in the shoulder
    hang<S>, slip<S>, bare_out         which way what hangs of a sleeve is drawn; its closed end drawn back; the bare paw out of the left one
    fall<S>, lay<S>                    a sleeve emptied, a third of it at a time, and where and how it lies then
    wrist<S>, held                     1: turned exactly as keyed, past a wrist's limits; 1: drawn as the clip has it, no part swinging
    ride, behind<S>                    how far the mask and the cape lie on what is under them; 1: the mask's fall hangs behind that arm
    flat_<part>, late_<part>, bed_<part>, cape_off, floor   the mask and the cape empty (high_priest_robed_lay.py): pressed flat, not yet though he
                                       sinks, where each lies, the cape slipping from him, on the bare floor and not on the heap
    away_<part>                        1: put away, drawn no more
    mask and cape bones by their own names, <bone>_at, and `stir`: the three thrusts beneath the mask
    pad<S>_at                          the unseen paws that tread
"""

from __future__ import annotations

import os
import sys

import numpy as np

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, os.path.join(HERE, '..'))
import high_priest_body as built  # noqa: E402
import high_priest_change as change  # noqa: E402
import high_priest_cloth as cloth  # noqa: E402
import high_priest_mask as mask  # noqa: E402
import high_priest_props as props  # noqa: E402
import high_priest_robed_arm as arm  # noqa: E402
import high_priest_robed_lay as lay  # noqa: E402
import high_priest_robed_paw as paw  # noqa: E402
import high_priest_robed_ring as ring  # noqa: E402
import sdf  # noqa: E402
from region_skin import smooth  # noqa: E402
from rig import euler, qinv, qmat, qmul, qrot, quat, slerp  # noqa: E402

ID = 'high_priest'
PLAN = 'jointed'
KIND = 'horror'
HEIGHT = 2.16
RADIUS = 0.6
TRIS = (14000, 6800, 3000)
PAGE = 1024
EXTRA_TRIS = built.EXTRA_TRIS
OWN_MATTER = cloth.MATTER
LINED = True  # nobody is seen in the silk: its insides are drawn too, or the sky showed through a slit at the nape (shaders/skin.ts SKIN_LINED)
APART = ('bare',)  # the paw's grey keeps colours of its own in the page's palette: a small part of a yellow page, it went yellow (paint.py)
SPARE_FIRST = 1.7
VIEW = (2.75, (0.0, 1.05, 0.05))

skeleton, body, extras, spare = built.skeleton, built.body, built.extras, built.spare

RING = [built.column(row, k) for k in range(built.COLUMNS) for row in range(5)]
SWELL = [s[0] for s in built.SWELLS]
TRUNK = [t[0] for t in built.TRUNK]
CAPE = [c[0] for c in built.CAPE]
LOW = {'root': 0.0, 'hips': 0.06, 'spine': 0.11, 'chest': 0.17, 'neck': 0.30, 'head': 0.35}  # how high the trunk's joints are when it has sunk altogether

PARTS = {
    'robe': TRUNK + RING + SWELL + ['padL', 'padR'],
    'cape': CAPE,
    'sleeveL': [b + 'L' for b in arm.BONES],
    'sleeveR': [b + 'R' for b in arm.BONES],
    'mask': list(mask.NAMES),
    'flute': ['flute'],
    'bare': ['bare', 'bareTip'],
}
CLOTH = ('robe', 'cape', 'sleeveL', 'sleeveR', 'mask')
SOFT_PARTS = ('bare',)
LOOSE_PARTS = ('sleeveL', 'sleeveR')  # a mitten's edge sinks between two folds of the silk it rests on, a point or two of it: the same silk, and not to be seen
SEVER = {}

_flute = np.asarray(change.FLUTE[0], float), np.asarray(change.FLUTE[1], float) / np.linalg.norm(change.FLUTE[1])
ANCHORS = {
    'flute': ('flute', tuple(_flute[0] + _flute[1] * props.FLUTE_LONG * 0.49)),
    'reed': ('flute', tuple(_flute[0] - _flute[1] * props.FLUTE_LONG * 0.49)),
    'hem': (built.column(4, 0), tuple(built.ring(5, 0))),
    'mask': ('maskF1', (0.02, 1.80, 0.45)),
    'pawL': ('pawL', built.ARM['L'][3]),
    'pawR': ('pawR', built.ARM['R'][3]),
    'footL': ('padL', built.PADS['L']),
    'footR': ('padR', built.PADS['R']),
}
STRIKES = {'priest_silk': ('hem', 'pawL', 'pawR')}
LOOSES = {'priest_flute': 'flute', 'priest_flute_2': 'flute'}
BORROWS = {'guardBreak': 'stagger', 'parried': 'stagger'}
STAGES = {'phase': (0, 1)}
SCALES = ['bare', 'bareTip', 'flute', *mask.NAMES, *RING, *SWELL, *(b + s for s in 'LR' for b in arm.BONES), *CAPE]
DENSITY = {
    **{n: 1.7 for n in mask.NAMES}, **{n: 1.2 for n in CAPE}, **{b + s: 1.25 for s in 'LR' for b in ('arm', 'fore', 'paw', 'tip')},
    **{built.column(0, k): 0.75 for k in range(built.COLUMNS)}, 'flute': 2.2, 'bare': 1.5, 'bareTip': 1.6, 'maskB1': 1.2, 'maskB2': 1.1, 'maskB3': 1.1,
}
CHAINS = [
    {'bones': ['maskF1', 'maskF2', 'maskF3', 'maskF4'], 'stiff': 60.0, 'damp': 9.0, 'weight': 0.25, 'sway': [2.2, 0.23]},
    {'bones': ['maskB1', 'maskB2', 'maskB3'], 'stiff': 80.0, 'damp': 10.0, 'weight': 0.2, 'sway': [1.2, 0.19]},
    {'bones': ['capeB1', 'capeB2'], 'stiff': 70.0, 'damp': 10.0, 'weight': 0.2, 'sway': [1.5, 0.17]},
    {'bones': ['hangAL', 'hangBL'], 'stiff': 45.0, 'damp': 7.0, 'weight': 0.5, 'sway': [2.0, 0.27]},
    {'bones': ['hangAR', 'hangBR'], 'stiff': 45.0, 'damp': 7.0, 'weight': 0.5, 'sway': [2.0, 0.21]},
]
DRAPE = {
    'columns': [[built.column(3, k), built.column(4, k)] for k in range(built.COLUMNS)],
    'hems': [[round(float(v), 4) for v in built.ring(5, k)] for k in range(built.COLUMNS)],
    'closed': True, 'legs': ['padL', 'padR'], 'stiff': 60.0, 'damp': 9.0, 'weight': 0.25, 'sway': [1.2, 0.3], 'stretch': 0.12,
}

CARRIED = {  # how he stands between his blows: the flute across his belly in both covered paws, its mouthpiece toward the mask
    'hips': (0.0, 0.0, 0.0), 'chest': (3.0, 0.0, 0.0), 'neck': (3.0, 0.0, 0.0), 'head': (4.0, 0.0, 0.0),
    'flute_at': (-0.05, 0.95, 0.59), 'flute_way': (-0.88, -0.36, 0.13), 'flute_up': (0.0, 0.6, 0.8), 'flute_on': 1.0,
    'gripL': -0.16, 'gripL_way': (-0.62, -0.10, 0.60), 'gripL_back': (0.35, 0.55, 0.75),
    'gripR': 0.16, 'gripR_way': (0.62, 0.05, 0.62), 'gripR_back': (-0.45, 0.35, 0.80),
    'freeL': 0.0, 'freeR': 0.0,
    'pawL_at': arm.JOINTS['L'][3], 'pawL_way': (0.04, -0.94, 0.33), 'pawL_back': (1.0, 0.05, 0.0),
    'pawR_at': arm.JOINTS['R'][3], 'pawR_way': (-0.05, -0.94, 0.33), 'pawR_back': (-1.0, 0.05, 0.0),
    'curlL': 48.0, 'curlR': 48.0, 'elbowL': (0.9, -0.55, -0.45), 'elbowR': (-0.9, -0.55, -0.45),
    'armL_at': (-0.07, -0.05, 0.09), 'armR_at': (0.07, -0.05, 0.09), 'ride': 1.0,
    'scale_bare': 0.0, 'scale_bareTip': 0.0, 'layL': (0.60, 0.20, 40.0, 22.0), 'layR': (-0.58, 0.12, -52.0, -26.0),
    'bed_mask': lay.BEDS['mask'], 'bed_cape': lay.BEDS['cape'],
}


FOLLOW = [(('hips', 'spine', 'chest', 'neck', 'head'), 3, 0.35)]  # each above comes after the one below it (motion.py)
FOLLOW_SKIP = ('phase', 'stagger@1', 'priest_monastery')  # (the hand-over is exact; the trembling would double itself)


def clay():
    """What stands for his body where the game asks for its bulk: the trunk's cones, the arms', the mask's, the pads."""
    c = sdf.Clay()
    cone = lambda bone, a, b, ra, rb=None: c.cone(bone, tuple(a), tuple(b), ra, ra if rb is None else rb)  # noqa: E731
    cone('hips', (0, 0.36, -0.05), (0, 0.72, -0.03), 0.46, 0.42)
    cone('spine', (0, 0.74, -0.03), (0, 1.10, 0.0), 0.42, 0.36)
    cone('chest', (0, 1.12, 0.0), (0, 1.48, 0.05), 0.36, 0.27)
    cone('mask', (0.02, 1.80, 0.16), (0.02, 1.98, 0.19), 0.20, 0.17)
    cone('maskF2', (0.02, 1.70, 0.40), (0.02, 1.52, 0.42), 0.07)
    cone('capeB1', (0, 1.50, -0.18), (0, 1.25, -0.24), 0.12, 0.10)
    for s in 'LR':
        a = built.ARM[s]
        cone('arm' + s, a[0], a[1], 0.12, 0.11)
        cone('fore' + s, a[1], a[2], 0.11, 0.09)
        cone('paw' + s, a[2], a[3], 0.08, 0.075)
        cone('tip' + s, a[3], a[4], 0.07, 0.05)
        p = built.PADS[s]
        cone('pad' + s, (p[0], 0.09, p[2] - 0.05), (p[0], 0.08, p[2] + 0.12), 0.10, 0.09)
    at, way = _flute
    cone('flute', at - way * 0.38, at + way * 0.38, 0.026, 0.034)
    wrist, middle, tip = paw.ends()
    cone('bare', wrist, middle, 0.10)
    cone('bareTip', middle, tip, 0.09, 0.07)
    return c


AWAY = ('robe', 'mask', 'flute', 'bare')  # what goes to the other body at the change of phase
_heads = {}
_FLUTE = props.basis(_flute[1])
_BARE = props.basis(change.BARE[1])


def trunk_of(ch):
    """The trunk's bones in the frame of `root`: {bone: (turn, place)}; `sink` lowers each toward the floor (ring.lowered)."""
    still = trunk_still(ch)
    out = {'root': (np.array([0.0, 0.0, 0.0, 1.0]), np.zeros(3))}
    for name, up, _, _ in built.TRUNK[1:]:
        q, p = out[up]
        out[name] = (qmul(q, euler(*ch.v(name))), p + qrot(q, still[name] - still[up] + ch.v(name + '_at')))
    return out


def trunk_still(ch):
    """Where the trunk's joints would be with nothing turned."""
    sink = float(ch.v('sink', 0.0))
    return {n: np.array([h[0], float(ring.lowered(h[1], sink, LOW[n])), h[2]]) for n, _, h, _ in built.TRUNK}


def _borne(trunk, bone, at, share=1.0):
    """A rest point carried by a bone of the trunk, by this share."""
    q, p = trunk[bone]
    head = np.asarray(next(h for n, _, h, _ in built.TRUNK if n == bone), float)
    return at + (p + qrot(q, at - head) - at) * share


def solve(sk, ch):
    """One frame: (turn by bone, offset by bone, what was out of reach)."""
    said = []
    world = placed(ch, said)
    rot, pos = _local(sk, world)
    if ch.get('held') is not None and float(ch.v('held', 0.0)) > 0.5:  # drawn exactly as the clip has it: no part of it swings (render/models/modelPose.ts)
        for chain in CHAINS:
            for name in chain['bones']:
                pos[name] = np.where(np.abs(pos[name]) < 2e-4, 2e-4, pos[name])
    rot['root'], pos['root'] = euler(*ch.v('root')), ch.v('root_at')
    return rot, pos, said


def placed(ch, said):
    """Every bone but `root`, turned and placed in its frame: {bone: (turn, place)}."""
    trunk, still = trunk_of(ch), trunk_still(ch)
    world = {n: v for n, v in trunk.items() if n != 'root'}
    pads = [np.asarray(built.PADS[s]) + ch.v(f'pad{s}_at') for s in 'LR']
    for s, p in zip('LR', pads):
        world['pad' + s] = (euler(*ch.v('pad' + s)), p)
    j = ring.laid(ch, {n: (qmat(q), p, still[n]) for n, (q, p) in trunk.items()}, pads)
    turns = ring.turned(j)
    for k in range(built.COLUMNS):
        for row in range(5):
            world[built.column(row, k)] = (arm.turn_of(turns[row, k]), j[row, k])
    for name, spot, _, _ in built.SWELLS:
        place, turn = ring.spot(spot, j, turns, ring.drawn(ch))
        out = arm.unit(np.asarray(spot, float) - [ring.AXIS[0], spot[1], ring.AXIS[2]])
        world[name] = (arm.turn_of(turn), place + turn @ (out * float(ch.v(name, 0.0)) + ch.v(name + '_at')))
    on = float(ch.v('flute_on', 1.0))
    q_c = slerp(np.array([0.0, 0.0, 0.0, 1.0]), trunk['chest'][0], on)
    along = arm.unit(qrot(q_c, arm.unit(ch.v('flute_way', _flute[1]))))
    shoulders = {s: _borne(trunk, 'chest', arm.JOINTS[s][0] + ch.v(f'arm{s}_at')) for s in 'LR'}
    held = arm.brought(ch, trunk['chest'][0], shoulders, (_borne(trunk, 'chest', ch.v('flute_at', _flute[0]), on), along))
    world['flute'] = (arm.turn_of(props.basis(along, qrot(q_c, ch.v('flute_up', (0.0, 1.0, 0.0)))) @ _FLUTE.T), held)
    ground = lay.ground_of(ch, j)
    sleeves = {}
    for s in 'LR':
        empty = np.any(ch.v('fall' + s) > 0.2)  # (what it cannot reach then is nothing to say)
        bones, axes, middle, _ = arm.worn(ch, s, trunk['chest'][0], shoulders[s], (held, along), [] if empty else said)
        sleeves[s] = arm.fallen(ch, s, bones, ground)
        world.update(sleeves[s])
        if s == 'L':
            world['bare'], world['bareTip'] = _bared(ch, axes, middle)
    world.update(lay.hung(ch, trunk, j, sleeves, (held, along), ground))
    for part in AWAY:
        if float(ch.v('away_' + part, 0.0)) > 0.5:
            _put_away(world, part)
    return world


def _bared(ch, axes, middle):
    """The bare paw in the left sleeve's paw's own place, or `bare_out` metres past it."""
    q = arm.turn_of(axes @ _BARE.T)
    spot = middle + axes[:, 2] * float(ch.v('bare_out', 0.0))
    ends = [spot + qrot(q, e - np.asarray(change.BARE[0])) for e in paw.ends()[:2]]
    return (q, ends[0]), (qmul(quat(axes[:, 0], float(ch.v('bare_curl', 0.0))), q), ends[1])


def _put_away(world, part):
    """A garment that has gone to the other body: under the ground, each joint of it drawn to nothing (`swollen`) and laid out there apart
    from the others, for all of it at one point is all of it against all of it to selfhit.py: forty seconds a frame."""
    if not _heads:
        sk = built.skeleton()
        _heads.update(zip(sk.names, np.asarray(sk.head, float)))
    deep = -2.0 - 0.4 * AWAY.index(part)
    for name in PARTS[part]:
        if name in world and name not in TRUNK and not name.startswith('pad'):
            x, y, z = _heads[name] - ring.AXIS
            a, r = np.arctan2(x, z), 2.3 - y
            world[name] = (world[name][0], np.array([r * np.sin(a), deep, r * np.cos(a)]))


def _local(sk, world):
    """Turns and places in the frame of `root` as each bone's own under its parent: {bone: turn}, {bone: offset}."""
    rot, pos = {}, {}
    still = (np.array([0.0, 0.0, 0.0, 1.0]), np.zeros(3))
    for name, (q, p) in world.items():
        i = sk.index(name)
        up = sk.names[sk.parent[i]] if sk.parent[i] >= 0 else None
        uq, upl = world.get(up, still)
        rot[name] = qmul(qinv(uq), q)
        off = qrot(qinv(uq), p - upl) - sk.offset(i)
        pos[name] = np.where(np.abs(off) < 1e-6, 0.0, off)
    return rot, pos


def swollen(f, ch):
    """The swells that follow from where a frame has him (scales.py): a clip's last layer. Silk with nothing in it lies flat, and what
    is put away is nothing."""
    for name, size in lay.drawn(ch).items():
        ch['scale_' + name] = size
    if float(ch.v('sink', 0.0)) > 0.5:
        for name in (*RING, *SWELL):
            ch['scale_' + name] = ring.drawn(ch)
    for s in 'LR':
        gone = ch.v('fall' + s)
        if np.any(gone > 0.0):
            for b in arm.BONES:
                ch[f'scale_{b}{s}'] = arm.drawn(gone)
    for part in AWAY:
        if float(ch.v('away_' + part, 0.0)) > 0.5:
            for name in PARTS[part]:
                if name in SCALES:
                    ch['scale_' + name] = np.zeros(3)
    if float(ch.v('slipL', 0.0)) > 0.0:  # the closed end of the left sleeve drawn small within the paw that came out of it
        small = 1.0 - 0.75 * float(smooth(0.0, 0.16, ch.v('slipL')))
        ch['scale_tipL'] = np.full(3, small)
        ch['scale_pawL'] = np.full(3, 1.0 - 0.35 * float(smooth(0.0, 0.16, ch.v('slipL'))))


def clips(sk):
    import high_priest_clips
    return high_priest_clips.clips(sys.modules[__name__], sk)
