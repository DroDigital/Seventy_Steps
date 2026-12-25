"""
The carried clips of the Whisperer's second body (docs/CREATURE_MODELS.md §8; docs/creature_models/whisperer.md, "Rework 3"): the Mi-Go
on its wings. It never stands: the game holds it 0.4 m over the floor and plays `fly` wherever it is, the great wings beating wide and
clumsy ("clumsy, powerful wings"), the thorax thrown up by each downstroke and sinking on the up, the ellipsoid steadied, the abdomen
and the three pairs of limbs swinging a little late under it, a nipper opening and closing, the ropes before its thorax never still.
`idle` is the same hung in one place, its ellipsoid turning to what it senses. Struck, it is knocked through the air the way of the
blow and its wings catch it. Its blows are whisperer_eldritch_blows.py; its stagger, its fall and its unfolding out of the gown
whisperer_eldritch_fall.py; what they share whisperer_eldritch_kit.py.
"""

from __future__ import annotations

from math import sin, tau

from keykit import Clip
from motion import wander

from whisperer_eldritch_kit import base, beat, carried, limb, pose, quiver, wings

BEAT = 40  # frames a wing-beat takes


def _aloft(name, beats, look):
    """A loop of whole wing-beats: `look` lays what the ellipsoid and the limbs do over them."""
    def make(sk, mod):
        n = BEAT * beats
        b = base(sk, mod)
        c = Clip(name, n, loop=True, base=b)
        c.key(0, **carried(b))

        def life(f, ch):
            u = f / n
            beat(ch, tau * f / BEAT)
            ch.add('hips', (0.02 * wander(u, 1, seed=0.7), 0.0, 0.015 * wander(u, 2, seed=1.9)))  # it does not hang true
            ch.add('hips_rot', (0.0, 0.0, 1.5 * wander(u, 1, seed=0.3)))
            look(u, ch)
            quiver(ch, u, 6.0, seed=0.4, cycles=beats)
        return c.layer(life)
    return make


def _watch(u, ch):
    ch.add('head', (3.0 * wander(u, 2, seed=1.2), 9.0 * sin(tau * u), 2.0 * sin(tau * 2 * u + 0.6)))  # turning to what it senses
    grip = max(0.0, sin(tau * (2 * u + 0.1)))  # a great nipper works, then the other
    ch.add('nipAL', (0.0, 0.0, -14.0 * grip))
    ch.add('nipAR', (0.0, 0.0, 14.0 * max(0.0, sin(tau * (2 * u + 0.6)))))
    ch.add('legAL3', (-4.0 * grip, 0.0, 0.0))


def _fly(u, ch):
    ch.add('hips_rot', (5.0, 0.0, 0.0))  # leaning into its flight
    ch.add('head', (-3.0 + 2.0 * wander(u, 1, seed=2.2), 4.0 * sin(tau * u), 0.0))
    for g, back in (('A', 3.0), ('B', 6.0), ('C', 9.0)):  # the limbs trailing
        for s in 'LR':
            ch.add(f'leg{g}{s}1', (back, 0.0, 0.0))
    ch.add('nipAR', (0.0, 0.0, 10.0 * max(0.0, sin(tau * (u + 0.3)))))


idle = _aloft('idle', 4, _watch)
fly = _aloft('fly', 2, _fly)


def _flinch(name, frames, peak, **at_peak):
    """A wound's flinch from one side: out of the carried pose to `at_peak` by frame `peak` and back, the wings catching it."""
    def make(sk, mod):
        b = base(sk, mod)
        c = Clip(name, frames, base=b)
        rest = carried(b)
        c.key(0, **rest)
        c.key(peak, ease='out', **pose(b, **at_peak))
        over = {k: tuple(0.75 * rest[k][i] + 0.25 * (2 * rest[k][i] - v[i]) for i in range(3)) for k, v in at_peak.items()}
        c.key(int(peak + (frames - peak) * 0.45), ease='smooth', **pose(b, **over))
        c.key(frames, ease='smooth', **rest)

        def shake(f, ch):
            k = max(0.0, 1.0 - abs(f - peak) / (frames - peak))
            if f > 0:
                quiver(ch, f / 14.0, 14.0 * k, seed=0.8, cycles=2)
        return c.layer(shake)
    return make


hurt_front = _flinch('hurt_front', 20, 4, hips=(0.0, -0.03, -0.09), hips_rot=(-9, 0, 0), head=(-12, 0, 0), abd1=(-14, 0, 0), abd2=(-14, 0, 0),
                     **wings(lift=14, sweep=14, fold=-6), **limb('A', 'L', thigh=(-16, -8, 12)), **limb('A', 'R', thigh=(-16, -8, 12)))
hurt_back = _flinch('hurt_back', 20, 4, hips=(0.0, -0.03, 0.09), hips_rot=(8, 0, 0), head=(10, 0, 0), abd1=(4, 0, 0), abd2=(2, 0, 0),
                    **wings(lift=-10, sweep=-12, fold=8), **limb('A', 'L', thigh=(4, -8, 2)), **limb('A', 'R', thigh=(4, -8, 2)))
hurt_left = _flinch('hurt_left', 20, 4, hips=(-0.08, -0.03, 0.0), hips_rot=(0, -6, -9), head=(-4, -12, -8), abd1=(-6, 0, 8), abd2=(-8, 0, 8),
                    **wings(lift=-12, fold=6, right=(16, 4, -6, 0, 0)), **limb('A', 'L', thigh=(-6, -8, 18), shank=(-10, 0, -30)))
hurt_right = _flinch('hurt_right', 20, 4, hips=(0.08, -0.03, 0.0), hips_rot=(0, 6, 9), head=(-4, 12, 8), abd1=(-6, 0, -8), abd2=(-8, 0, -8),
                     **wings(lift=16, sweep=4, fold=-6, right=(-12, 0, 6, 0, 0)), **limb('A', 'R', thigh=(-6, -8, 18), shank=(-10, 0, -30)))


NAMES = ('idle', 'fly', 'hurt_front', 'hurt_back', 'hurt_left', 'hurt_right', 'stagger', 'death', 'whisperer_unfold',
         'whisperer_buzz', 'whisperer_shear', 'whisperer_seize', 'whisperer_stoop', 'summon')


def _all():
    import whisperer_eldritch_blows as blows
    import whisperer_eldritch_fall as fall
    return dict(zip(NAMES, (idle, fly, hurt_front, hurt_back, hurt_left, hurt_right, fall.stagger, fall.death, fall.unfold,
                            blows.buzz, blows.shear, blows.seize, blows.stoop, blows.summon)))


def make(name, sk, mod):
    """One clip by its name (the pictures made while it is keyed)."""
    return _all()[name](sk, mod)


def clips(sk, mod):
    return [m(sk, mod) for m in _all().values()]
