"""
The Haunter's carried clips, its reactions, its fall and its acts (docs/CREATURE_MODELS.md §8; its sheet,
docs/creature_models/haunter_of_the_dark.md). It is borne up on its wings, low under the steeple's roof ("the air trembled with a
vibration as of flapping wings"), the blackness heaving and rolling on itself, smoke streaming off it; it watches, nearly still, before
it moves. It goes on its wings, its strands dragged after it; struck, the blackness gives where the blow lands and shudders. Its eye is
shut through all of these; it opens at its arrival (the dark, then the three lobes one after another, then the wings), at its phase's
turn (its wings thrown open full for the first time, the foetor welling), and is the last of it at its fall ("the burning eye is the last
of it", data/bossDeathsWaking.ts). `flinch` is the light finding it (render/models/modelLight.ts): it shrinks back and up from a lamp's
reach and shields itself with its wings. Its blows are haunter_of_the_dark_blows.py.
"""

from __future__ import annotations

from math import sin, tau

from haunter_of_the_dark_kit import MOVES, ZERO, alive, beating, heap, opens, rest, wing
from keykit import Clip


def idle():
    """Borne up and watching: slow deep beats, the blackness heaving under them."""
    c = Clip('idle', 240, loop=True)
    c.key(0, **rest())
    return c.layer(alive(240)).layer(beating(240, 3, 0.7))


def gait(name, frames, stride, lean, beats, depth):
    """It goes on its wings: leaned into its going, the heap stretched back and its strands and smoke dragged after it."""
    c = Clip(name, frames, loop=True, stride=stride)
    c.key(0, **rest(**heap(at=(0.0, 0.05, 0.0), turn=(lean, 0.0, 0.0), loom=-0.05, skirt=(-1.5 * lean, 0.0, 0.0), skirt_at=(0.0, 0.0, -0.06 * lean / 6)),
                    **{f'drip{i}': (-2.5 * lean, 0.0, 0.0) for i in range(1, 6)}, **{f'wisp{i}': (-1.2 * lean, 0.0, 0.0) for i in range(1, 9)}))
    k = tau / frames

    def drag(f, ch):  # its going pulls at it unevenly: the back of the heap a beat behind the front
        ch.add('back_at', (0.0, 0.03 * sin(k * f * beats - 1.0), -0.05 * (1 + sin(k * f * beats - 1.6))))
        ch.add('fore_at', (0.0, -0.02 * sin(k * f * beats), 0.04 * sin(k * f * beats + 0.4)))
    # no feet: each beat is marked instead (the foot of the downstroke, the top of the upstroke), named for no anchor, so it lays no print
    c.mark(down=[frames * (2 * i + 1) // (2 * beats) for i in range(beats)], up=[frames * i // beats for i in range(beats)])
    return c.layer(drag).layer(alive(frames, 1.3, 0.6)).layer(beating(frames, beats, depth, sweep=4.0))


def turn():
    c = Clip('turn', 80, loop=True, stride=1.4)  # (radians a cycle)
    c.key(0, **rest())
    k = tau / 80

    def bank(f, ch):  # it banks into the turn: one wing down, one up, the heap dragged round late
        ch.add('mass', (0.0, 7.0 * sin(k * f), -6.0 * sin(k * f + 0.5)))
        for key, v in wing(lift=-12.0 * sin(k * f), right=(12.0 * sin(k * f), 0.0, 0.0, 0.0, 0.0, 0.0)).items():
            ch.add(key, v)
        for j, lump in enumerate(('back', 'sideL', 'sideR', 'skirt')):
            ch.add(lump, (0.0, -6.0 * sin(k * f - 0.6 - 0.3 * j), 0.0))
    return c.layer(bank).layer(alive(80, 1.0, 0.7)).layer(beating(80, 2, 0.6))


def hurt(side):
    """A blow from `side`: the blackness gives where it lands and is thrown off, shuddering, the wings jerked; and back."""
    frames = 20
    away = {'front': (0.0, -1.0), 'back': (0.0, 1.0), 'left': (-1.0, 0.0), 'right': (1.0, 0.0)}[side]  # (its left is +x: struck from the left it goes right)
    c = Clip(f'hurt_{side}', frames)
    c.key(0, **rest())
    c.key(4, 'out', **rest(**heap(at=(0.16 * away[0], 0.06, 0.16 * away[1]), turn=(-10.0 * away[1], 0.0, 10.0 * away[0]), quiver=1.0, sag=0.15),
                           **wing(lift=12.0, fold=14.0, fan=-6.0)))
    c.key(9, **rest(**heap(at=(0.08 * away[0], 0.03, 0.08 * away[1]), turn=(-4.0 * away[1], 0.0, 4.0 * away[0]), quiver=-0.9, sag=0.08), **wing(lift=-6.0)))
    c.key(14, **rest(**heap(quiver=0.5)))
    c.key(frames, 'smooth', **rest())
    return c


def stagger():
    """Its hold on itself breaks: it sinks and slumps, the wings let fall, the blackness shaking; and it heaves itself up again."""
    frames = MOVES['stagger']['frames']
    c = Clip('stagger', frames)
    c.key(0, **rest())
    c.key(7, 'out', **rest(**heap(at=(0.0, -0.45, -0.18), turn=(-10.0, 0.0, 5.0), quiver=1.0, sag=0.55), **wing(lift=-22.0, sweep=16.0, fold=16.0, curl=8.0)))
    c.key(13, **rest(**heap(at=(0.02, -0.52, -0.2), turn=(-8.0, 0.0, 3.0), quiver=-1.0, sag=0.6), **wing(lift=-26.0, sweep=18.0, fold=18.0, curl=10.0)))
    c.key(20, **rest(**heap(at=(0.0, -0.3, -0.1), quiver=0.7, sag=0.35), **wing(lift=-10.0, sweep=8.0, fold=10.0)))
    c.key(27, **rest(**heap(at=(0.0, -0.06, 0.0), quiver=-0.4, sag=0.08), **wing(lift=10.0)))
    c.key(frames, 'smooth', **rest())
    return c


def death():
    """ "Light finds it: white eats in from its edges, its wings fray up as smoke, and the burning eye is the last of it": it rears from
    the light, the wings thrown up and open, the eye wide; then the heap sinks and spreads, the wings let fall, and only the eye is left
    (the shader eats it from its rim, data/bossDeathsWaking.ts)."""
    frames = MOVES['death']['frames']
    c = Clip('death', frames)
    c.key(0, **rest())
    c.key(10, 'out', **rest(**heap(at=(0.0, 0.35, -0.3), turn=(-16.0, 0.0, 4.0), quiver=1.0, loom=0.6), **wing(lift=30.0, sweep=-6.0, fold=-10.0, fan=14.0)))
    c.key(24, **rest(**heap(at=(0.0, 0.3, -0.35), turn=(-12.0, 4.0, -5.0), quiver=-1.0, loom=0.5), **wing(lift=36.0, sweep=-10.0, fold=-14.0, fan=18.0, curl=-6.0)))
    c.key(44, **rest(**heap(at=(0.0, -0.2, -0.2), turn=(-4.0, 0.0, 3.0), quiver=0.6, loom=0.0, sag=0.4), **wing(lift=-12.0, sweep=16.0, fold=14.0, curl=8.0)))
    c.key(62, 'in', **rest(**heap(at=(0.0, -0.6, 0.0), turn=(4.0, 0.0, 0.0), quiver=0.2, sag=0.85, spread=0.2), **wing(lift=-12.0, sweep=30.0, fold=14.0, curl=8.0)))
    c.key(frames, 'smooth', **rest(**heap(at=(0.0, -0.66, 0.0), turn=(4.0, 0.0, 0.0), sag=0.95, spread=0.25), **wing(lift=-14.0, sweep=32.0, fold=14.0, curl=8.0)))

    def writhe(f, ch):  # it boils as the light takes it, hardest at first
        hard = (1.0 - min(1.0, f / 56.0)) * min(1.0, f / 8.0)  # (from the carried pose)
        ch.add('morph_quiver', 0.8 * hard * sin(tau * f / 7.0))
        for j, w in enumerate(('wisp1', 'wisp2', 'wisp3', 'wisp4', 'wisp5', 'wisp8')):
            ch.add(w, (-24.0 * hard * (0.5 + 0.5 * sin(tau * f / 13.0 + j)), 0.0, 0.0))
    return c.layer(writhe)


def act(name, frames, keys, beats=0):
    """An act laid over what it plays: `keys` (frame, pose) between the carried pose at its ends."""
    c = Clip(name, frames)
    c.key(0, **rest())
    for f, pose, *ease in keys:
        c.key(f, *ease, **pose)
    c.key(frames, 'smooth', **rest())
    c.layer(alive(frames * 2, 1.2, 0.5, frames))
    return c.layer(beating(frames, beats, 0.5, frames)) if beats else c


PHASE, ARRIVE, FLINCH = 110, 130, 54


def phase():
    """Its phase's turn: the louver-boarding gives, and it throws its wings open full for the first time, looming, and the foetor wells."""
    return act('phase', PHASE, [
        (18, rest(**heap(at=(0.0, -0.12, 0.05), turn=(10.0, 0.0, 0.0), loom=-0.2, sag=0.2), **wing(lift=-8.0, sweep=22.0, fold=26.0, curl=12.0)), 'smooth'),
        (40, rest(**heap(at=(0.0, 0.34, -0.1), turn=(-14.0, 0.0, 0.0), loom=0.9, quiver=0.8), **wing(lift=-4.0, sweep=-12.0, fold=-22.0, fan=22.0, curl=-10.0)), 'snap'),
        (70, rest(**heap(at=(0.0, 0.3, -0.06), turn=(-10.0, 0.0, 0.0), loom=0.8, quiver=-0.6, fore=(14.0, 0.0, 0.0)), **wing(lift=2.0, sweep=-10.0, fold=-20.0, fan=20.0, curl=-8.0))),
        (92, rest(**heap(at=(0.0, 0.08, 0.0), loom=0.2, sag=0.15, fore=(8.0, 0.0, 0.0)), **wing(lift=8.0, fold=-4.0)), 'smooth'),
    ])


def arrive():
    """ "Lights out", then "the three-lobed burning eye": wrapped in its wings, nothing of it to be seen in the dark; the eye opens in
    it, one lobe and then the next; then the wings are thrown open."""
    shut = rest(**heap(at=(0.0, -0.1, 0.0), sag=0.25, loom=-0.1), **wing(lift=20.0, sweep=34.0, fold=44.0, fan=-14.0, curl=20.0))  # (folded high over its back)
    return act('arrive', ARRIVE, [
        (22, shut, 'smooth'),
        (78, rest(**dict(shut, **heap(at=(0.0, 0.02, 0.05), sag=0.1, loom=0.15, quiver=0.4)))),
        (96, rest(**heap(at=(0.0, 0.3, 0.0), turn=(-10.0, 0.0, 0.0), loom=0.7, quiver=-0.6), **wing(lift=6.0, sweep=-12.0, fold=-20.0, fan=20.0, curl=-8.0)), 'snap'),
        (112, rest(**heap(at=(0.0, 0.12, 0.0), loom=0.3), **wing(lift=10.0, fold=-6.0, fan=6.0)), 'smooth'),
    ])


def flinch():
    """The light finds it: it shrinks back and up out of the lamp's reach, its wings snapped about its front, its edge shuddering."""
    return act('flinch', FLINCH, [
        (8, rest(**heap(at=(0.0, 0.22, -0.4), turn=(-14.0, 0.0, 0.0), loom=-0.3, sag=0.0, quiver=1.0), **wing(lift=-10.0, sweep=-30.0, fold=24.0, fan=-10.0, curl=18.0)), 'snap'),
        (20, rest(**heap(at=(0.0, 0.2, -0.36), turn=(-10.0, 0.0, 0.0), loom=-0.25, quiver=-0.9), **wing(lift=-8.0, sweep=-34.0, fold=26.0, fan=-10.0, curl=20.0))),
        (34, rest(**heap(at=(0.0, 0.06, -0.1), quiver=0.4), **wing(lift=4.0, sweep=-6.0, fold=6.0)), 'smooth'),
    ])


def speak():
    """Its words (it has none of its own in the tale: "It knows where I am"): the blackness heaves with each, the fold under its eye
    working, the wings shivering."""
    c = Clip('speak', 60, loop=True)
    c.key(0, **rest())
    k = tau / 60

    def work(f, ch):
        ch.add('fore', (8.0 + 8.0 * sin(2 * k * f), 0.0, 0.0))
        ch.add('fore_at', (0.0, -0.04 * (1 + sin(2 * k * f)), 0.03 * (1 + sin(2 * k * f))))
        ch.add('hood', (-4.0 * (1 + sin(2 * k * f + 0.5)), 0.0, 0.0))
        ch.add('morph_quiver', 0.7 * sin(3 * k * f))
        ch.add('morph_loom', 0.12 * (1 + sin(k * f)))
        for key, v in wing(lift=3.0 * sin(6 * k * f), fold=4.0 * (1 + sin(6 * k * f + 1.0))).items():
            ch.add(key, v)
    return c.layer(work)


SHOWS = {  # (part, in from, in by, out from, out by, how opaque)
    'arrive': opens(32, 100, close=22, gap=12),  # the dark, then the three lobes one after another, then the wings
    'phase': opens(10, 84, close=20),
    'death': opens(4, 78, close=2, gap=8),  # wide from the first, and the last of it to go
    'flinch': opens(0, 6, close=10, most=0.7, gap=2),  # it starts open, and is shut against the light
}


def clips(sk, mod):
    return [idle(), gait('walk', 96, 2.6, 6.0, 2, 0.85), gait('run', 60, 4.4, 12.0, 2, 1.0), turn(), *[hurt(s) for s in ('front', 'back', 'left', 'right')],
            stagger(), death(), phase(), arrive(), flinch(), speak()]
