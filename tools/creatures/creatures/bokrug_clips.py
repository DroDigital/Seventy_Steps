"""
Bokrug's clips (docs/creature_models/bokrug.md): how he lies and goes. "Now crawled only the detestable green water-lizard": he crawls. As
the idol his belly hardly leaves the ground, the tail drags, the elbows stand out as high as his back; woken he goes high on his forelegs, the
fin rippling over him and the tail sculling off the ground. Both ways it is a newt's gait: a hind foot, the forefoot of its side, the other
hind, the other fore, and the trunk bent from side to side between them, so that each foot is reached out by the whole of him.

His blows are bokrug_blows.py, his stagger, his coming, his waking and his fall bokrug_fall.py; how they are keyed bokrug_ways.py. All of the
staging is invented to fit, and listed in the sheet. Channels are jointed.py's: `handL` and `handR` are the wrists of his forefeet, `footL`
and `footR` the ankles of his hind feet.
"""

from __future__ import annotations

from math import cos, pi, sin, tau

import numpy as np

from bokrug_ways import CONTACTS, FIN, TAIL, about, blinks, lifted, lived, mirrored, named, paced, reachable, rolled, smooth, strung, swum, tail, told, treads


# ---- at rest

def idle(sk, mod, stage):
    """The idol lies still, and is not stone: the weight goes over from one side to the other, the throat works, once the head comes round to look
    and once he swallows, the eyes drawn down. Woken he stands high and will not be still: he dips on his forelegs and heaves up again, twice, as
    a lizard does before another, the throat full and the head thrown."""
    n = 300 if stage == 0 else 260
    c = told('idle', sk, mod, n, stage, loop=True)

    def lies(f, ch):
        u = f / n
        a = tau * u
        look = smooth(0.50, 0.60, u) * smooth(0.82, 0.72, u)
        gulp = sin(pi * (u - 0.24) / 0.09) if 0.24 < u < 0.33 else 0.0
        ch.add('hips', (0.055 * sin(a), 0.010 * cos(2 * a), 0.02 * sin(a + 1.0)))
        ch.add('hips_rot', (0.0, 1.8 * sin(a - 0.4), 1.4 * sin(a)))
        ch.add('spine', (0.0, -1.2 * sin(a - 0.7), 0.6 * sin(a - 0.5)))
        ch.add('chest', (0.0, -1.6 * sin(a - 1.0) + 2.0 * look, 0.8 * sin(a - 0.8)))
        ch.add('neck', (-3.0 * look + 2.4 * gulp, 1.4 * sin(a - 1.4) + 7.0 * look, 0.0))
        ch.add('nape', (-1.5 * look, 6.0 * look, 0.0))
        ch.add('head', (1.5 * look - 3.0 * gulp, 7.0 * look, -3.5 * look))
        ch.add('jaw', (3.0 * smooth(0.02, 0.10, u) * smooth(0.30, 0.20, u) - 2.0 * gulp + 4.0 * look, 0.0, 0.0))
        ch['morph_pouch'] = ch.v('morph_pouch', (0.0,)) + 0.45 * gulp
        ch.add('clavL', (0.0, 0.0, 1.6 * sin(a - 0.6)))
        ch.add('clavR', (0.0, 0.0, 1.6 * sin(a - 0.9)))
        for k, name in enumerate(TAIL):
            ch.add(name, (0.0, (0.6 + 0.35 * k) * sin(a - 0.5 * k - 0.4), 0.0))

    def stands(f, ch):
        u = f / n
        a = tau * u
        dip = sum(sin(pi * (u - at) / 0.13) ** 2 for at in (0.10, 0.27) if at < u < at + 0.13)
        full = smooth(0.06, 0.16, u) * smooth(0.52, 0.42, u)
        turn = sin(a - 2.4)
        ch.add('hips', (0.05 * sin(a), 0.012 * cos(2 * a) - 0.05 * dip, 0.05 * dip))
        ch.add('hips_rot', (5.0 * dip, 2.0 * sin(a - 0.4), 1.2 * sin(a)))
        ch.add('spine', (3.0 * dip, -1.4 * sin(a - 0.7), 0.0))
        ch.add('chest', (3.0 * dip, -2.0 * sin(a - 1.0), 1.0 * sin(a - 0.8)))
        ch.add('neck', (2.0 * dip - 2.0 * full, 3.0 * turn, 0.0))
        ch.add('nape', (-3.0 * dip, 3.0 * turn, 0.0))
        ch.add('head', (-9.0 * dip - 3.0 * full, 4.0 * sin(a - 2.9), -2.0 * turn))
        ch.add('jaw', (-3.0 * full + 5.0 * smooth(0.55, 0.65, u) * smooth(0.92, 0.80, u), 0.0, 0.0))
        ch['morph_pouch'] = ch.v('morph_pouch', (0.0,)) + 0.55 * full
        for s, m in (('L', 1.0), ('R', -1.0)):
            ch.add('clav' + s, (0.0, 0.0, 6.0 * m * dip))  # (the blades stand up over a chest let down between them)
        swum(ch, 2 * a, 1.5, 9.0, lag=0.55, hips=0.0)
        for k, name in enumerate(TAIL):
            ch.add(name, (0.9 * sin(a - 0.4 * k) - 1.0 * dip, 0.0, 0.0))
        for k, name in enumerate(FIN):
            ch.add(name, (-5.0 * dip * (1.0 - 0.06 * k) + 2.0 * full, 0.0, 0.0))
    c.layer(stands if stage else lies)
    lived(c)
    blinks(c, *((74, 206) if stage == 0 else (118, 224)))
    return treads(c, mod)


# ---- how he goes

PHASES = {'footL': 0.0, 'handL': 0.38, 'footR': 0.5, 'handR': 0.88}  # when in the stride each foot comes down as he walks: a hind foot, and the fore of its side after it
TROT = {'footL': 0.0, 'handL': 0.46, 'footR': 0.5, 'handR': 0.96}  # and as he comes on in earnest: the feet of a diagonal all but together, as a lizard's are in haste
WALKS = (  # each phase's: frames, stride, how long a foot is down, how high it is lifted (fore, hind), where the wrist and the ankle go about
    {'phases': PHASES, 'frames': 54, 'stride': 2.7, 'duty': 0.66, 'high': (0.34, 0.26), 'hand': (1.92, 0.58), 'foot': (1.32, -1.86), 'bend': 14.0, 'chest': 13.0,
     'body': {'hips': (0.0, 0.03, 0.02), 'neck': (-2.0, 0.0, 0.0), 'head': (2.0, 0.0, 0.0)}, 'tail': (7.0, 19.0), 'roll': 3.0},
    {'phases': PHASES, 'frames': 60, 'stride': 3.0, 'duty': 0.62, 'high': (0.46, 0.34), 'hand': (1.70, 0.60), 'foot': (1.32, -1.80), 'bend': 13.0, 'chest': 12.0,
     'body': {'hips': (0.0, -0.02, 0.05), 'hips_rot': (3.5, 0.0, 0.0), 'spine': (3.0, 0.0, 0.0), 'chest': (3.0, 0.0, 0.0), 'neck': (5.0, 0.0, 0.0), 'nape': (3.0, 0.0, 0.0),
              'head': (-13.0, 0.0, 0.0), 'jaw': (3.0, 0.0, 0.0)}, 'tail': (10.0, 27.0), 'roll': 3.6},
)
RUNS = (  # (as far reached and further thrown: he is bent more from side to side, the feet are down for less of it, and the jaws hang)
    {'phases': TROT, 'frames': 56, 'stride': 3.2, 'duty': 0.56, 'high': (0.42, 0.33), 'hand': (1.92, 0.62), 'foot': (1.32, -1.84), 'bend': 18.0, 'chest': 17.0,
     'body': {'hips': (0.0, 0.05, 0.04), 'neck': (-4.0, 0.0, 0.0), 'nape': (-2.0, 0.0, 0.0), 'head': (4.0, 0.0, 0.0), 'jaw': (5.0, 0.0, 0.0)}, 'tail': (10.0, 27.0), 'roll': 4.0},
    {'phases': TROT, 'frames': 60, 'stride': 3.5, 'duty': 0.54, 'high': (0.56, 0.42), 'hand': (1.70, 0.62), 'foot': (1.34, -1.84), 'bend': 16.0, 'chest': 15.0,
     'body': {'hips': (0.0, 0.0, 0.08), 'hips_rot': (4.5, 0.0, 0.0), 'spine': (3.5, 0.0, 0.0), 'chest': (3.5, 0.0, 0.0), 'neck': (7.0, 0.0, 0.0), 'nape': (4.0, 0.0, 0.0),
              'head': (-17.0, 0.0, 0.0), 'jaw': (7.0, 0.0, 0.0), 'morph_pouch': (0.15,),
              'kneeL': (0.3, 0.0, -0.2), 'kneeR': (-0.3, 0.0, -0.2)}, 'tail': (12.0, 32.0), 'roll': 4.6},  # (the knees further out, clear of the elbows before them)
)


HEEL = 30.0  # how far the heel of a forefoot is up over its toes as it leaves the ground, degrees


def _girdles(u, way, ch):
    """The trunk through a stride: the hips turned to reach each hind foot out, the chest the other way to reach each forefoot, the head held toward
    where he goes, and the wave of it run out down the tail."""
    a = tau * u
    fore = a - tau * way['phases']['handL']
    hips, chest = -way['bend'] * cos(a), -way['chest'] * cos(fore)
    face = -2.5 * cos(fore - 1.0)
    ch.add('hips', (0.07 * cos(a - tau * 0.33), 0.028 * cos(2 * a - 0.6), 0.035 * sin(2 * a)))
    ch.add('hips_rot', (0.8 * sin(2 * a), hips, -way['roll'] * cos(a - tau * 0.83)))
    roll = -1.1 * way['roll'] * cos(a - tau * 0.21) + way['roll'] * cos(a - tau * 0.83)
    ch.add('spine', (0.0, 0.45 * (chest - hips), 0.45 * roll))
    ch.add('chest', (0.9 * cos(2 * fore), 0.55 * (chest - hips), 0.55 * roll))
    for name, share in (('neck', 0.42), ('nape', 0.28), ('head', 0.30)):
        ch.add(name, (0.0, share * (face - chest), 0.0))
    ch.add('neck', (1.2 * cos(2 * fore - 0.7), 0.0, 0.0))
    ch.add('head', (1.6 * cos(2 * fore - 1.5), 0.0, 1.6 * sin(fore)))
    ch.add('jaw', (1.6 * cos(2 * fore - 1.9), 0.0, 0.0))
    for s in 'LR':
        ch.add('clav' + s, (0.0, -6.0 * cos(fore), 3.0 * sin(fore)))
    swum(ch, a - pi / 2, *way['tail'], lag=0.62, hips=hips)


def _gait(name, sk, mod, stage, way):
    phases, frames, duty = way['phases'], way['frames'], way['duty']
    half = way['stride'] * duty / 2
    c = told(name, sk, mod, frames, stage, loop=True, stride=way['stride'])

    def goes(f, ch):
        u = f / frames
        for name, v in way['body'].items():
            ch.add(name, v)
        _girdles(u, way, ch)
        for limb, at in phases.items():
            s, fore = limb[-1], limb.startswith('hand')
            m = 1.0 if s == 'L' else -1.0
            along, air = paced(u - at, duty, half)
            out, middle = way['hand' if fore else 'foot']
            place = np.array([m * out, c.base[limb][1], middle + along]) + c.onward
            high = way['high'][0 if fore else 1]
            if air is not None:
                place += [m * 0.5 * high * sin(pi * air), lifted(ch, limb, air, high, HEEL if fore else 0.0), 0.0]
                if fore:  # (from over its toes, where its stance left it, to flat)
                    place[2] += rolled(mod, c, s, HEEL)[0][2] * smooth(0.6, 0.0, air)
            elif fore:  # late in its stance the heel comes up over the toes
                go, paw, toes = rolled(mod, c, s, HEEL * smooth(0.70, 1.0, ((u - at) % 1.0) / duty))
                place += go
                ch.add(limb + '_rot', paw)
                ch.add('toes' + s, toes)
            ch[limb] = place
        for k, name in enumerate(FIN):
            ch.add(name, (0.0, 0.0, (3.2 if stage else 0.8) * sin(tau * u - 0.5 * k)))
    c.layer(goes)
    lived(c)
    c.layer(reachable(mod, sk, c))
    for limb, at in phases.items():
        first, last = int(np.ceil(at * frames)) + 1, int(np.floor((at + duty) * frames)) - 1
        c.plant(limb, first, last)
    return c.mark(**{limb: int(round(at * frames)) % frames for limb, at in phases.items()})


def walk(sk, mod, stage):
    return _gait('walk', sk, mod, stage, WALKS[stage])


def run(sk, mod, stage):
    """As he comes on: what he goes at whenever he is after anyone."""
    return _gait('run', sk, mod, stage, RUNS[stage])


def turn(sk, mod, stage):
    """Round where he lies, to his left: two placings of each foot to a quarter of the way, the trunk bent round after the head and the tail swinging
    out behind; the game runs it backward for a turn to his right."""
    frames, angle, duty = 60, 0.8, 0.62
    c = told('turn', sk, mod, frames, stage, loop=True, stride=angle)
    phases = {'footR': 0.0, 'handR': 0.30, 'footL': 0.5, 'handL': 0.80}
    high = {'hand': 0.30 + 0.10 * stage, 'foot': 0.24 + 0.06 * stage}

    def goes(f, ch):
        u = f / frames
        a = tau * u
        for limb, at in phases.items():
            m = 1.0 if limb.endswith('L') else -1.0
            round_, air = paced(u - at, duty, angle * duty / 2)
            place = about(np.degrees(round_), np.asarray(c.base[limb], float))
            if air is not None:
                up = high[limb[:4]]
                place = place + [m * 0.35 * up * sin(pi * air), lifted(ch, limb, air, up), 0.0]
            ch[limb] = place
            ch.add(limb + '_rot', (0.0, np.degrees(round_), 0.0))
        ch.add('hips', (0.06 * sin(a + 0.5), 0.020 * cos(2 * a), 0.03 * cos(a)))
        ch.add('hips_rot', (0.0, 6.0 * sin(a), 2.4 * sin(a + 0.8)))
        ch.add('spine', (0.0, -3.0 * sin(a - 0.3), 0.0))
        ch.add('chest', (0.8 * cos(2 * a), -5.0 * sin(a - 0.5), -2.0 * sin(a + 0.6)))
        ch.add('neck', (0.0, 3.5 * sin(a - 1.3), 0.0))
        ch.add('nape', (0.0, 3.0 * sin(a - 1.6), 0.0))
        ch.add('head', (1.2 * cos(2 * a - 0.8), 3.5 * sin(a - 2.0), 1.5 * sin(a - 1.0)))
        ch.add('jaw', (2.0 + 1.5 * cos(2 * a - 1.4), 0.0, 0.0))
        for s in 'LR':
            ch.add('clav' + s, (0.0, 4.0 * sin(a - 0.6), 2.5 * sin(a)))
        swum(ch, a, 6.0, 20.0, lag=0.55, hips=6.0 * sin(a))
        for k, name in enumerate(FIN):
            ch.add(name, (0.0, 0.0, (2.6 if stage else 0.6) * sin(a - 0.45 * k)))
    c.layer(goes)
    lived(c)
    c.layer(reachable(mod, sk, c))
    return c.mark(**{limb: int(round(at * frames)) % frames for limb, at in phases.items()})


# ---- wounds

def _wound(name, peak, struck, back):
    """Taken into the whole of him from one side by frame `peak` (`struck`), thrown a little the other way after it (`back`), and stood out of: the
    neck and the tail come late to it, and the fin is shaken up."""
    def make(sk, mod, stage):
        c = told(name, sk, mod, 34, stage)
        if stage == 0:
            much, flare = 1.0, {n: np.array([14.0 - 0.8 * k, 0.0, 0.0]) for k, n in enumerate(FIN)}
        else:
            much, flare = 1.15, {n: np.array([-9.0, 0.0, 0.0]) for n in FIN}
        scale = lambda pose, by: {k: np.asarray(v, float) * by for k, v in pose.items()}  # noqa: E731
        hit = scale(struck, much)
        if stage:  # (he stands at the full stretch of his forelegs: he gives at the shoulder, and keeps his feet)
            hit['hips'] = hit['hips'] + [0.0, -0.09, 0.0]
            hit.update(clavL=np.array([0.0, 0.0, -7.0]), clavR=np.array([0.0, 0.0, 7.0]))
        strung(c, [(peak, 'out', 0.35, {**hit, **flare}), (peak + 9, 'smooth', 0.7, {**scale(back, much), **scale(flare, -0.25)}),
                   (peak + 17, 'smooth', 0.6, scale(struck, -0.10))])
        lived(c)
        return treads(c, mod).layer(reachable(mod, sk, c))
    return make


hurt_front = _wound('hurt_front', 6, {'hips': (0.02, -0.02, -0.20), 'hips_rot': (-2, 0, 0), 'spine': (-2, 2, 0), 'chest': (-3, 3, 2), 'neck': (-9, 4, 0),
                                      'nape': (-7, 3, 0), 'head': (12, 5, 7), 'jaw': (12, 0, 0), 'morph_eyes': (0.9,), **tail((-1.0, -5.0), (3.0, 2.0))},
                    {'hips': (-0.02, 0.0, 0.07), 'chest': (2, -2, -1), 'neck': (5, -4, 0), 'nape': (3, -2, 0), 'head': (-6, -5, -4), 'jaw': (2, 0, 0),
                     'morph_eyes': (0.0,), **tail((1.0, 4.0), (-1.0, -1.5))})
hurt_back = _wound('hurt_back', 6, {'hips': (-0.03, 0.05, 0.17), 'hips_rot': (2, -2, -2), 'spine': (1, -3, 0), 'chest': (-2, -4, 0), 'neck': (-8, -7, 0),
                                    'nape': (-6, -6, 0), 'head': (4, -9, -6), 'jaw': (14, 0, 0), 'morph_eyes': (0.7,), **tail((3.0, 9.0), (7.0, 5.0))},
                   {'hips': (0.02, -0.02, -0.06), 'hips_rot': (-1, 1, 1), 'chest': (1, 2, 0), 'neck': (4, 4, 0), 'nape': (3, 3, 0), 'head': (-3, 5, 3),
                    'jaw': (1, 0, 0), 'morph_eyes': (0.0,), **tail((-2.0, -7.0), (0.0, -0.5))})
hurt_left = _wound('hurt_left', 6, {'hips': (-0.16, -0.02, -0.03), 'hips_rot': (0, -3, 4), 'spine': (0, 5, 2), 'chest': (-1, 7, 3), 'neck': (-3, 8, 0),
                                    'nape': (-2, 7, 0), 'head': (2, 9, -8), 'jaw': (13, 0, 0), 'morph_eyes': (0.8,), 'clavL': (0, 0, 6), **tail((-4.0, -8.0), (2.0, 1.0))},
                   {'hips': (0.06, 0.0, 0.0), 'hips_rot': (0, 1, -2), 'spine': (0, -2, 0), 'chest': (0, -4, -2), 'neck': (1, -5, 0), 'nape': (1, -4, 0),
                    'head': (-1, -6, 4), 'jaw': (2, 0, 0), 'morph_eyes': (0.0,), 'clavL': (0, 0, -2), **tail((2.0, 6.0), (-1.0, -1.0))})


def _other_side(pose):
    """A pose of his left as his right's."""
    swap = {'L': 'R', 'R': 'L'}
    out = {}
    for k, v in pose.items():
        v = np.asarray(v, float)
        if k.startswith('morph_'):
            out[k] = v
        elif k == 'hips':
            out[k] = v * [-1.0, 1.0, 1.0]
        elif k[-1] in swap and k[:4] in ('clav', 'hand', 'foot', 'toes'):
            out[k[:-1] + swap[k[-1]]] = v * (mirrored('R') if not k.startswith(('hand', 'foot')) else [-1.0, 1.0, 1.0])
        else:
            out[k] = v * [1.0, -1.0, -1.0]
    return out


hurt_right = _wound('hurt_right', 6, _other_side({'hips': (-0.17, -0.03, -0.02), 'hips_rot': (0, -2, 4), 'spine': (1, 4, 2), 'chest': (0, 6, 3), 'neck': (-5, 9, 0),
                                                  'nape': (-3, 6, 0), 'head': (4, 8, -9), 'jaw': (11, 0, 0), 'morph_eyes': (0.8,), 'clavL': (0, 0, 6),
                                                  **tail((-3.0, -9.0), (2.0, 1.0))}),
                    _other_side({'hips': (0.05, 0.0, 0.01), 'hips_rot': (0, 1, -2), 'spine': (0, -2, 0), 'chest': (0, -3, -2), 'neck': (2, -5, 0), 'nape': (1, -4, 0),
                                 'head': (-2, -7, 5), 'jaw': (3, 0, 0), 'morph_eyes': (0.0,), 'clavL': (0, 0, -2), **tail((2.0, 7.0), (-1.0, -1.0))}))
SHARED = (idle, walk, run, turn, hurt_front, hurt_back, hurt_left, hurt_right)


def clips(sk, mod):
    import bokrug_blows as blows
    import bokrug_fall as fall
    both = [named(make, stage)(sk, mod) for stage in (0, 1) for make in (*SHARED, *fall.SHARED, *blows.SHARED)]
    return both + [make(sk, mod) for make in (*blows.OWN, *fall.OWN)]


assert set(PHASES) == set(TROT) == set(CONTACTS)
