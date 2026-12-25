"""
The Whisperer in Akeley's Chair: its carried clips (docs/CREATURE_MODELS.md §8), made for the game's frame data
(tools/creatures/export_data.mjs -> build/game.json). What the tale gives of its motion: it sits "rigidly", "bolt upright", nothing
of it moves but the voice ("the lips did not seem to move"), "the head" that "nodded" now and then; at the narrator's fear "the head
... wabbled violently". So: nothing breathes; the throat and the breast shiver faintly with the vibration all the while (the `quiver`
morph, uneven), the head comes round in small stiff steps and nods stiffly now and then; struck, the head jerks with the blow and comes
back too smoothly, the gown dents, the hands do not move. It never walks: its walk and run are its stillness on the spot (the game never
moves it: `mobile: false`), and its turn is the head's alone, the chair rooted (decided 5). Its blows are whisperer_blows.py, its
stagger, fall, coming and phase whisperer_fall.py. Every pose and timing but the tale's few invented, fitting (the sheet).
"""

from __future__ import annotations

import json
import os
from math import sin, tau

import numpy as np

from keykit import Clip
from motion import wander

HERE = os.path.dirname(os.path.abspath(__file__))
GAME = json.load(open(os.path.join(os.path.dirname(HERE), 'build', 'game.json')))['whisperer']
HUM = 0.35  # the quiver's weight at rest: faint (decided 7: as loud as the voice when it speaks)


def pose(b, **add):
    """The carried pose `b` with each channel given turned on by so much (degrees), or moved (metres: `<bone>_at`)."""
    out = {k: np.asarray(v, float) for k, v in b.items()}
    for k, v in add.items():
        out[k] = out.get(k, np.zeros(len(np.atleast_1d(v)))) + np.asarray(v, float)
    return out


def carried(sk, mod):
    """The carried pose, with its morphs at rest: the hum faint, the gown full (and the second body's wings folded)."""
    rest = {f'morph_{m}': np.array([0.0]) for m in mod.MORPHS}
    return dict(mod.base(sk), **dict(rest, morph_quiver=np.array([HUM])))


def hum(f, ch, frames, k=1.0, seed=0.3):
    """The vibration's shiver at the throat and breast, uneven (`motion.wander` on whole beats of `frames`, so a loop closes)."""
    u = f / frames
    ch['morph_quiver'] = np.array([max(0.0, HUM * k * (1.0 + 0.45 * wander(u, max(1, round(frames / 40)), seed=seed)))])


def steps(f, frames, places, hold=0.82):
    """A head coming round in small stiff steps: from each place to the next quickly, then still (`hold` of each step's time)."""
    n = len(places)
    u = (f / frames) * n
    k = int(u) % n
    t = u - int(u)
    a, b = np.asarray(places[k], float), np.asarray(places[(k + 1) % n], float)
    s = 0.0 if t < hold else (t - hold) / (1 - hold)
    s = s * s * (3 - 2 * s)
    return a + (b - a) * s


IDLE_HEAD = [(0, 0, 0), (0, 6, 0), (2, 6, 0), (0, -4, 0), (0, -9, 0), (2, -3, 0)]  # its head's small stiff steps and nods (x a nod, y a turn)


def idle(sk, mod):
    """Still: the hum at throat and breast, the head coming round in small stiff steps, a stiff nod now and then."""
    F = 480
    b = carried(sk, mod)
    c = Clip('idle', F, loop=True, base=b)
    c.key(0, **b)
    c.key(F, **b)

    def life(f, ch):
        h = steps(f, F, IDLE_HEAD)
        ch.add('head', tuple(0.7 * h))
        ch.add('neck', tuple(0.3 * h))
        hum(f, ch, F)
    c.layer(life)
    return c


def still(name, frames, stride):
    """Its walk and run: the game never moves it (`mobile: false`), so they are its stillness on the spot, the hum and a step of the head
    (the tests ask every model a stepped gait: `stride` the ground a cycle is said to cover)."""
    def make(sk, mod):
        b = carried(sk, mod)
        c = Clip(name, frames, loop=True, stride=stride, base=b)
        c.key(0, **b)
        c.key(frames, **b)

        def life(f, ch):
            h = steps(f, frames, [(0, 3, 0), (0, -3, 0)])
            ch.add('head', tuple(h))
            hum(f, ch, frames, 1.2, seed=1.7)
        c.layer(life)
        return c
    return make


walk = still('walk', 60, 0.5)
run = still('run', 40, 0.8)


def turn(sk, mod):
    """Its turn: the head's alone, in small stiff steps; the chair never turns (stride: radians a cycle)."""
    F = 60
    b = carried(sk, mod)
    c = Clip('turn', F, loop=True, stride=0.6, base=b)
    c.key(0, **b)
    c.key(F, **b)

    def life(f, ch):
        h = steps(f, F, [(0, 0, 0), (0, 5, 0), (1, 5, 0), (0, 0, 0)], hold=0.7)
        ch.add('head', tuple(0.7 * h))
        ch.add('neck', tuple(0.3 * h))
        hum(f, ch, F)
    c.layer(life)
    return c


def jerk(name, head, chest, dent):
    """A wound: the head jerked with the blow and brought back too smoothly, the gown dented at the breast (`dent`: the chest's give);
    the hands do not move."""
    def make(sk, mod):
        F = 30
        b = carried(sk, mod)
        c = Clip(name, F, base=b)
        c.key(0, **b)
        held = lambda k: {f'upperArm{s}': -np.asarray(chest) * [1.0, 0.0, 0.0] * k for s in 'LR'}  # noqa: E731  (the arms pitched back as the trunk
        # nods with the blow: the hands stay)
        c.key(4, ease='out', **pose(b, head=head, neck=np.asarray(head) * 0.4, chest=chest, belly=np.asarray(chest) * 0.5, morph_quiver=[0.25], **held(1.5)))
        c.key(9, ease='smooth', **pose(b, head=np.asarray(head) * 0.9, neck=np.asarray(head) * 0.35, chest=np.asarray(chest) * dent, **held(dent)))
        c.key(F, ease='smooth', **b)  # (too smoothly: one long ease back, no settle)
        return c
    make.__name__ = name  # (the second body may have its own: whisperer_eldritch.py)
    return make


hurt_front = jerk('hurt_front', (-14, 0, 0), (-5, 0, 0), 0.7)
hurt_back = jerk('hurt_back', (12, 0, 0), (4, 0, 0), 0.6)
hurt_left = jerk('hurt_left', (0, -12, 9), (0, -1, 1), 0.6)
hurt_right = jerk('hurt_right', (0, 12, -9), (0, 1, -1), 0.6)


def speak(sk, mod):
    """Its lines (a loop laid over whatever plays: `model.still`, no face moves; decided 7): the scarf at the throat and the gown's breast
    shivering as loud as the voice, a stiff nod."""
    F = 72
    b = carried(sk, mod)
    c = Clip('speak', F, loop=True, base=b)
    c.key(0, **b)
    c.key(24, ease='smooth', **b)
    c.key(30, ease='out', **pose(b, head=(5, 0, 0), neck=(2, 0, 0)))  # a stiff nod
    c.key(44, ease='smooth', **pose(b, head=(4, 0, 0), neck=(2, 0, 0)))
    c.key(52, ease='smooth', **b)
    c.key(F, **b)

    def loud(f, ch):
        ch['morph_quiver'] = np.array([HUM * (2.6 + 0.6 * sin(tau * 5 * f / F) * sin(tau * 2 * f / F))])
        ch.add('scarfL0', (1.5 * sin(tau * 9 * f / F), 0.0, 0.0))
        ch.add('scarfR0', (1.5 * sin(tau * 9 * f / F + 1.1), 0.0, 0.0))
    c.layer(loud)
    return c


def clips(sk, mod):
    own = lambda make: getattr(mod, 'own_' + make.__name__, make)  # noqa: E731  (the second body's own clips: whisperer_eldritch.py)
    carried_clips = [idle(sk, mod)] + [own(make)(sk, mod) for make in (walk, run, turn, hurt_front, hurt_back, hurt_left, hurt_right)]
    import whisperer_blows as blows
    import whisperer_fall as fall
    more = [own(make)(sk, mod) for make in (*fall.made(), *blows.blows())]
    return carried_clips + more + [speak(sk, mod)]
