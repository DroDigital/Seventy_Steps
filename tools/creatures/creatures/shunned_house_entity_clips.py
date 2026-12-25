"""
The Shunned House entity's carried clips, its reactions, its fall and its acts (docs/CREATURE_MODELS.md §8; its sheet,
docs/creature_models/shunned_house_entity.md). It never walks: it "bubbled and lapped" where it stands, its head turning slowly over
it, its mist curling away. Its gait is a creeping of the whole of it, leaned the way it goes and its sheets blown back. Struck, the
vapour is blown from the blow and closes again. At its arrival it steams up out of the floor over the nitre's figure, thin at first ("a
kind of thin, yellowish, shimmering exhalation rising from the nitrous pattern"), then laps up to its height and its eyes open. At its
phase's turn all its eyes open at once and the floor heaves once over the elbow. Its fall is the tale's end: "The blinding maelstrom of
greenish-yellow vapour which surged tempestuously up from that hole", the elbow heaving once in its pit, the fungi withering, and it
shrinks back down into the floor, the mist the last of it. Its blows are shunned_house_entity_blows.py.
"""

from __future__ import annotations

from math import sin, tau

from keykit import Clip
from motion import wander
from shunned_house_entity_kit import CREEPS, MOVES, alive, blown, flared, opens, rest

FLOOR = -0.9  # as low as it comes: its sheets' feet under the floor, its eyes and head still over the nitre (the self-hit gate)


def idle():
    """Where it is: bubbling and lapping, turning a little, its head tilting slowly, mocking."""
    c = Clip('idle', 240, loop=True)
    c.key(0, **rest())

    def drift(f, ch):  # the currents over the floor wander round it
        ch.add('lap', 9.0 * wander(f / 240, 1, 0.5))
    return c.layer(alive(240)).layer(drift)


def gait(name, frames, stride, lean, trail, beats):
    """It creeps: the whole of it leaned the way it goes, its sheets blown back behind it and its currents streaming. No feet: the
    swells of its going are marked, named for no anchor, so nothing is laid."""
    c = Clip(name, frames, loop=True, stride=stride)
    c.key(0, **rest(reek=(lean, 0.0, 0.0), v3=(-0.4 * lean, 0.0, 0.0), head=(-0.5 * lean, 0.0, 0.0), **blown(180.0, trail),
                    **{n: (-0.4 * lean, 4.0, 8.0) for n in CREEPS}))
    k = tau / frames

    def surge(f, ch):
        ch.add('float', (0.0, 0.05 * sin(k * f * beats), 0.0))
        ch.add('reek', (1.5 * sin(k * f * beats + 0.6), 0.0, 2.0 * sin(k * f)))
    c.mark(surge=[frames * i // beats for i in range(beats)])
    return c.layer(surge).layer(alive(frames, 0.7, beats=2))


def turn():
    """Turning where it stands (to its left; the game runs it backward for the right): the axis and the head ahead of its sheets."""
    c = Clip('turn', 60, loop=True, stride=0.8)
    c.key(0, **rest(reek=(0.0, 4.0, 0.0), v3=(0.0, 5.0, 0.0), head=(0.0, 10.0, 0.0), **flared(2.0, 4.0, 7.0)))

    def sway(f, ch):
        ch.add('float', (0.0, 0.03 * sin(tau * 2 * f / 60), 0.0))
        ch.add('reek', (0.0, 0.0, 2.0 * sin(tau * f / 60)))
    return c.layer(sway).layer(alive(60, 0.6))


def hurt(side):
    """A blow from `side`: the vapour blown from it, the head jerked away, and closed again."""
    frames = 22
    toward = {'front': 180.0, 'back': 0.0, 'left': 270.0, 'right': 90.0}[side]  # (its left is +x: struck from the left it is blown right)
    away = {'front': (0.0, -1.0), 'back': (0.0, 1.0), 'left': (-1.0, 0.0), 'right': (1.0, 0.0)}[side]
    c = Clip(f'hurt_{side}', frames)
    c.key(0, **rest())
    c.key(5, 'out', **rest(reek=(-8.0 * away[1], 0.0, 8.0 * away[0]), head=(-14.0 * away[1], 0.0, 12.0 * away[0]), float=(0.1 * away[0], 0.04, 0.1 * away[1]), **blown(toward, 18.0)))
    c.key(11, **rest(reek=(-3.0 * away[1], 0.0, 3.0 * away[0]), head=(-5.0 * away[1], 0.0, 5.0 * away[0]), **blown(toward, 7.0)))
    c.key(frames, 'smooth', **rest())
    return c.layer(alive(frames * 2, 0.6, frames))


def stagger():
    """Its hold on itself broken: thrown open, every sheet flung out and up, its head thrown back; and it gathers itself again."""
    frames = MOVES['stagger']['frames']
    c = Clip('stagger', frames)
    c.key(0, **rest())
    c.key(8, 'out', **rest(float=(0.0, 0.16, -0.12), reek=(-6.0, 0.0, 3.0), head=(-22.0, 0.0, -8.0), **flared(9.0, 13.0, 17.0), morph_spread=0.15))
    c.key(16, **rest(float=(0.0, 0.1, -0.08), reek=(-4.0, 0.0, -3.0), head=(-14.0, 0.0, 6.0), **flared(6.0, 9.0, 12.0)))
    c.key(frames, 'smooth', **rest())
    return c.layer(alive(frames * 2, 0.5, frames))


def death():
    """The tale's end: the maelstrom of vapour surging up, turning, its eyes all open, the elbow heaving once in its pit; then it
    shrinks back down into the floor, the fungi withering to powder, the head gone and the mist the last of it."""
    frames = MOVES['death']['frames']
    c = Clip('death', frames)
    c.key(0, **rest())
    c.key(14, 'out', **rest(float=(0.0, 0.45, 0.0), reek=(-4.0, 90.0, 0.0), head=(-30.0, 0.0, 10.0), **flared(10.0, 16.0, 22.0),
                            elbow_at=(0.0, 0.95, 0.0), morph_swell=1.0, morph_quiver=1.0, morph_burst=-0.3))
    c.key(30, **rest(float=(0.0, 0.3, 0.0), reek=(-2.0, 190.0, 0.0), head=(-24.0, 0.0, -12.0), narrow=0.25, **flared(8.0, 14.0, 18.0),
                     elbow_at=(0.0, 0.6, 0.0), morph_swell=0.6, morph_quiver=-1.0, morph_burst=-0.6, fungi_at=-0.04))
    c.key(56, 'in', **rest(float=(0.0, -1.2, 0.0), reek=(0.0, 280.0, 0.0), head=(-10.0, 0.0, 0.0), narrow=0.5, **flared(2.0, 4.0, 8.0),
                           elbow_at=(0.0, 0.0, 0.0), morph_burst=-0.85, fungi_at=-0.08, morph_spread=-0.3))
    c.key(frames, 'smooth', **rest(float=(0.0, -2.2, 0.0), reek=(0.0, 320.0, 0.0), narrow=0.55, morph_burst=-0.95, fungi_at=-0.09, morph_spread=-0.4))

    def maelstrom(f, ch):  # it boils as it surges, hardest at first
        hard = (1.0 - min(1.0, f / 50.0)) * min(1.0, f / 6.0)
        for k, s in enumerate(('reek0', 'reek3', 'reek5', 'reek7', 'reek9', 'gropeL', 'gropeR')):
            ch.add(s, (0.0, 6.0 * hard * (1 + sin(tau * f / 9.0 + k)), 10.0 * hard * (1 + sin(tau * f / 7.0 + 1.3 * k))))
        for j, fume in enumerate(('fume1', 'fume2', 'fume3')):
            ch.add(fume, (14.0 * hard * sin(tau * f / 11.0 + j), 0.0, 0.0))
    return c.layer(maelstrom)


def act(name, frames, keys, size=0.6):
    """An act laid over what it plays: `keys` (frame, pose, ease) between the carried pose at its ends."""
    c = Clip(name, frames)
    c.key(0, **rest())
    for f, pose, *ease in keys:
        c.key(f, *ease, **pose)
    c.key(frames, 'smooth', **rest())
    return c.layer(alive(frames * 2, size, frames))


PHASE, ARRIVE = 96, 210


def phase():
    """Its phase's turn: all its eyes open at once; it heaves itself up taller, every sheet flung out; the floor heaves once over the
    elbow, which breaks the earth and sinks again."""
    return act('phase', PHASE, [
        (8, rest(float=(0.0, -0.1, 0.0), narrow=0.25, head=(10.0, 0.0, 0.0)), 'smooth'),
        (16, rest(float=(0.0, 0.35, 0.0), head=(-20.0, 0.0, 0.0), reek=(-5.0, 0.0, 0.0), **flared(10.0, 15.0, 20.0)), 'snap'),
        (40, rest(float=(0.0, 0.3, 0.0), head=(-12.0, 14.0, 8.0), **flared(8.0, 12.0, 16.0), elbow_at=(0.0, 1.05, 0.06), morph_swell=0.8)),
        (58, rest(float=(0.0, 0.18, 0.0), head=(-6.0, -10.0, -6.0), **flared(5.0, 8.0, 10.0), elbow_at=(0.0, 0.15, 0.06), morph_swell=0.3)),
        (80, rest(float=(0.0, 0.05, 0.0), **flared(1.0, 2.0, 3.0)), 'smooth'),
    ])


def arrive():
    """It comes as the tale has it: the nitre's figure on the floor, shifting; a thin exhalation rising from it (the tops of its sheets
    out of the floor, drawn in close); then the vapour laps up to its height, flung out, and its eyes open."""
    low = rest(float=(0.0, FLOOR, 0.0), narrow=0.9)
    return act('arrive', ARRIVE, [
        (8, low, 'in'),
        (50, rest(float=(0.0, FLOOR, 0.0), narrow=0.9, morph_spread=0.3)),
        (110, rest(float=(0.0, -0.5, 0.0), narrow=0.85, morph_spread=0.35, **flared(-3.0, -2.0, 0.0)), 'smooth'),
        (156, rest(float=(0.0, 0.3, 0.0), narrow=0.0, head=(-18.0, 0.0, 0.0), **flared(10.0, 14.0, 18.0), morph_spread=0.1), 'out'),
        (180, rest(float=(0.0, 0.12, 0.0), head=(-6.0, 12.0, 6.0), **flared(4.0, 6.0, 8.0)), 'smooth'),
    ], size=0.8)


def speak():
    """Its words (the tale gives it none): the vapour heaving with each, the head working, the currents pulsing out."""
    c = Clip('speak', 60, loop=True)
    c.key(0, **rest())
    k = tau / 60

    def work(f, ch):
        ch.add('head', (6.0 + 6.0 * sin(2 * k * f), 0.0, 3.0 * sin(k * f)))
        ch.add('v4', (-3.0 * (1 + sin(2 * k * f + 0.5)), 0.0, 0.0))
        ch.add('float', (0.0, 0.04 * (1 + sin(2 * k * f)), 0.0))
        ch.add('narrow', 0.08 * (1 + sin(2 * k * f + 1.0)))
        ch.add('reach', 0.1 * (1 + sin(2 * k * f + 2.0)))
    return c.layer(work)


def _exhaled():
    """Its arrival's vapour: thin at first, a shimmering exhalation over the nitre, then whole as it laps up; the mist last."""
    out = []
    for part, thin, whole in (('vapour', (14, 60), (100, 150)), ('creep', (8, 40), (80, 130)), ('mist', (90, 130), (130, 160))):
        out += [(part, *thin, ARRIVE + 60, ARRIVE + 61, 0.3), (part, *whole, ARRIVE + 60, ARRIVE + 61, 1.0)]
    return out


SHOWS = {  # (part, in from, in by, out from, out by, how opaque)
    'phase': opens(8, 86, close=10) + opens(10, 86, close=10, part='eyes3') + [('elbow', 22, 26, 62, 70, 0.92)],
    'arrive': opens(150, 186, close=20) + opens(158, 186, close=20, part='eyes3') + [('head', 100, 140, ARRIVE + 60, ARRIVE + 61, 0.84),
              ('eyes', 150, 158, ARRIVE + 60, ARRIVE + 61, 1.0)] + _exhaled(),
    'death': opens(0, 30, close=14) + opens(2, 32, close=14, part='eyes3') + [('elbow', 4, 8, 44, 54, 0.92), ('head', 0, 0, 40, 66, 0.84),
             ('eyes', 0, 0, 40, 56, 1.0)],
}


def clips(sk, mod):
    return [idle(), gait('walk', 110, 2.0, 5.0, 9.0, 2), gait('run', 72, 3.4, 10.0, 16.0, 2), turn(), *[hurt(s) for s in ('front', 'back', 'left', 'right')],
            stagger(), death(), phase(), arrive(), speak()]
