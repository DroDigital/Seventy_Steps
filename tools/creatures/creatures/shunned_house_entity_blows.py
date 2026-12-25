"""
The Shunned House entity's blows, one clip each, each the move's frames and its hit window (build/game.json; its sheet's blows,
docs/creature_models/shunned_house_entity.md; docs/CREATURE_REVIEWS.md §20 and "Decided (2026-12-07, Phase 10)").
- shunned_mould (re-staged): the vapour laps out round it, low: drawn in and its currents coiled round behind, then flung out far
  over the floor and swept round from its right to its left, its eyes opened for it.
- shunned_nitre: the doubled-up figure in the nitre spreads under you; the vapour settles low over it.
- shunned_elbow (re-staged): the titan elbow heaves up through the floor beside it, swollen, and folds down where you stand.
- shunned_vapour: "a kind of thin, yellowish, shimmering exhalation rising from the nitrous pattern", drawn in and breathed out.
- shunned_fungus: the fungi swell and burst their caps.
- shunned_tremor: the floor heaves over the elbow; the vapour shudders with it.
Each starts from and ends on the carried pose (kit.rest), the vapour never still (kit.alive). Its left is +x; degrees and metres.
"""

from __future__ import annotations

from math import sin, tau

from keykit import Clip
from shunned_house_entity_kit import CREEPS, MOVES, alive, blown, flared, opens, rest

RISEN = 1.95  # how far the elbow comes up from under the floor to stand at its height


def blow(name, keys, size=0.6, layers=()):
    frames = MOVES[name]['frames']
    c = Clip(name, frames)
    c.key(0, **rest())
    for f, pose, *ease in keys:
        c.key(f, *ease, **pose)
    c.key(frames, 'smooth', **rest())
    hit = MOVES[name].get('hit')
    if hit:
        c.mark(hit0=hit['window'][0], hit1=hit['window'][1])
    for fn in layers:
        c.layer(fn)
    return c.layer(alive(frames * 2, size, frames))


def lifted(a, b, c, near=0.0):
    """Every current lifted (its three bones, degrees); the one ahead `near` more."""
    out = {n: (a, b, c) for n in CREEPS}
    out['creep0'] = (a + near, b + near, c + near)
    return out


def mould():
    """Drawn in, its currents coiled round behind its right; flung out far and low, swept round to its left; drawn back."""
    w0, w1 = MOVES['shunned_mould']['hit']['window']
    return blow('shunned_mould', [
        (10, rest(narrow=0.25, reach=-0.15, lap=-40.0, reek=(-4.0, -10.0, 0.0), head=(-8.0, -14.0, 0.0), **blown(270.0, 8.0))),
        (28, rest(narrow=0.4, reach=-0.25, lap=-118.0, reek=(-6.0, -24.0, 0.0), head=(-12.0, -26.0, 0.0), float=(0.0, -0.1, 0.0),
                  **blown(250.0, 12.0), **lifted(2.0, 2.0, 2.0)), 'smooth'),
        (w0, rest(narrow=0.1, reach=0.9, creep0_out=0.45, lap=-120.0, reek=(4.0, -20.0, 0.0), head=(6.0, -22.0, 0.0), **lifted(4.0, 10.0, 14.0, 2.0),
                  **flared(6.0, 8.0, 10.0)), 'snap'),
        (w1, rest(reach=0.95, creep0_out=0.45, lap=120.0, reek=(4.0, 24.0, 0.0), head=(4.0, 26.0, 0.0), **lifted(4.0, 10.0, 14.0, 2.0),
                  **blown(60.0, 10.0)), 'linear'),
        (60, rest(reach=0.4, creep0_out=0.1, lap=110.0, reek=(1.0, 14.0, 0.0), head=(0.0, 12.0, 0.0), **lifted(1.0, 3.0, 4.0)), 'out'),
    ])


def nitre():
    """The figure in the nitre spreads out over the floor under you; the vapour settles over it, low, its currents spread with it."""
    at = MOVES['shunned_nitre']['pool']['frame'] if 'pool' in MOVES['shunned_nitre'] else 34
    return blow('shunned_nitre', [
        (14, rest(float=(0.0, -0.12, 0.0), narrow=0.2, head=(14.0, 0.0, 0.0), morph_spread=0.25, morph_quiver=0.3)),
        (at, rest(float=(0.0, -0.3, 0.0), narrow=0.1, reach=0.5, head=(22.0, 0.0, -6.0), reek=(6.0, 0.0, 0.0), morph_spread=1.0,
                  **flared(4.0, 2.0, 0.0), **lifted(-2.0, -2.0, -2.0)), 'snap'),
        (52, rest(float=(0.0, -0.2, 0.0), reach=0.3, head=(14.0, 0.0, 4.0), morph_spread=0.7)),
    ])


def elbow():
    """The titan elbow heaves up through the floor beside it, swollen, the vapour drawn back from it; it holds there, its bend over you,
    and folds down where you stand, and sinks again."""
    w0, w1 = MOVES['shunned_elbow']['hit']['window']
    up = lambda h: (0.0, h, 0.0)
    return blow('shunned_elbow', [
        (10, rest(elbow_at=up(0.1), float=(0.0, 0.04, -0.06), head=(-6.0, 0.0, 0.0), **blown(180.0, 5.0))),
        (26, rest(elbow_at=up(RISEN + 0.06), morph_swell=1.0, morph_quiver=0.6, float=(0.0, 0.1, -0.12), head=(-14.0, 0.0, 0.0),
                  **blown(180.0, 10.0)), 'out'),
        (w0, rest(elbow_at=up(RISEN), elbowA=(6.0, 0.0, 0.0), morph_swell=0.8, morph_quiver=-0.6, head=(4.0, 0.0, 0.0), **blown(180.0, 6.0)), 'smooth'),
        (w1, rest(elbow_at=up(RISEN - 0.08), elbowA=(12.0, 0.0, 0.0), elbowB=(10.0, 0.0, 0.0), morph_swell=0.7, morph_quiver=0.8,
                  head=(10.0, 0.0, 0.0)), 'in'),
        (54, rest(elbow_at=up(RISEN - 0.6), elbowA=(34.0, 0.0, 0.0), elbowB=(40.0, 0.0, 0.0), morph_swell=0.5, morph_quiver=-0.5, head=(4.0, 0.0, 0.0))),
        (76, rest(elbow_at=up(0.1), elbowA=(10.0, 0.0, 0.0), elbowB=(10.0, 0.0, 0.0), morph_swell=0.1), 'smooth'),
    ])


def vapour():
    """It draws itself in over the nitre, and breathes out: the exhalation rising from the figure, the whole of it surging up and out
    after you, its head thrown back."""
    at = MOVES['shunned_vapour']['cloud']['frame'] if 'cloud' in MOVES['shunned_vapour'] else 48
    return blow('shunned_vapour', [
        (20, rest(narrow=0.3, float=(0.0, -0.12, 0.0), head=(14.0, 0.0, 0.0), reach=-0.2, morph_spread=0.2, morph_quiver=0.4)),
        (at - 6, rest(narrow=0.5, float=(0.0, -0.22, 0.0), head=(20.0, 0.0, 0.0), reach=-0.3, morph_spread=0.35, morph_quiver=-0.4, **flared(-2.0, -2.0, -3.0)), 'in'),
        (at, rest(float=(0.0, 0.3, 0.12), head=(-26.0, 0.0, 0.0), reek=(8.0, 0.0, 0.0), reach=0.6, creep0_out=0.4, morph_spread=0.6,
                  **{k: tuple(a + b for a, b in zip(v, blown(0.0, 12.0)[k])) for k, v in flared(10.0, 14.0, 18.0).items()}), 'snap'),
        (70, rest(float=(0.0, 0.16, 0.06), head=(-12.0, 0.0, 6.0), reach=0.3, morph_spread=0.3, **flared(5.0, 7.0, 9.0))),
    ])


def fungus():
    """The fungi swell up out of the floor and burst their caps; the vapour bows over them."""
    at = MOVES['shunned_fungus']['marks']['frame'] if 'marks' in MOVES['shunned_fungus'] else 32
    return blow('shunned_fungus', [
        (16, rest(fungi_at=0.03, morph_burst=0.2, head=(10.0, 0.0, 0.0), reek=(4.0, 0.0, 0.0), narrow=0.15)),
        (at - 4, rest(fungi_at=0.07, morph_burst=0.5, morph_quiver=0.5, head=(18.0, 0.0, 0.0), reek=(8.0, 0.0, 0.0), narrow=0.25,
                      float=(0.0, -0.12, 0.0), fungi=(0.0, 0.0, 6.0)), 'in'),
        (at, rest(fungi_at=0.08, morph_burst=1.0, head=(-10.0, 0.0, 0.0), reek=(-2.0, 0.0, 0.0), float=(0.0, 0.08, 0.0), reach=0.3,
                  **flared(6.0, 8.0, 10.0), fungi=(0.0, 0.0, -4.0)), 'snap'),
        (56, rest(fungi_at=0.03, morph_burst=0.3, head=(-4.0, 0.0, 0.0)), 'smooth'),
    ])


def tremor():
    """The floor heaves over the elbow, half risen under it; the whole of it shudders with the blow."""
    at = MOVES['shunned_tremor']['wave']['frame'] if 'wave' in MOVES['shunned_tremor'] else 34

    def shudder(f, ch):
        k = max(0.0, 1.0 - abs(f - at - 6) / 14.0)
        ch.add('float', (0.03 * k * sin(tau * f / 4.0), 0.04 * k * sin(tau * f / 3.0), 0.0))
        ch.add('reek', (3.0 * k * sin(tau * f / 5.0), 0.0, 3.0 * k * sin(tau * f / 3.5)))
    return blow('shunned_tremor', [
        (18, rest(elbow_at=(0.0, 0.5, 0.0), float=(0.0, 0.12, 0.0), head=(-10.0, 0.0, 0.0), narrow=0.2, morph_swell=0.4)),
        (at - 4, rest(elbow_at=(0.0, 0.95, 0.0), float=(0.0, 0.22, 0.0), head=(-16.0, 0.0, 0.0), narrow=0.3, morph_swell=1.0, **flared(4.0, 6.0, 8.0)), 'in'),
        (at, rest(elbow_at=(0.0, 0.7, 0.0), float=(0.0, -0.16, 0.0), head=(16.0, 0.0, 0.0), reach=0.5, morph_swell=0.6, morph_quiver=1.0,
                  **flared(8.0, 10.0, 12.0)), 'snap'),
        (54, rest(elbow_at=(0.0, 0.25, 0.0), float=(0.0, -0.04, 0.0), head=(4.0, 0.0, 0.0), morph_quiver=-0.4), 'smooth'),
    ], layers=[shudder])


def shows():
    """What each blow shows of what is hidden: the eyes a wind-up opens, the elbow while it is up."""
    m = {n: MOVES[n]['frames'] for n in MOVES}
    return {
        'shunned_mould': opens(4, 50, close=24),
        'shunned_nitre': opens(6, 40, close=24),
        'shunned_elbow': opens(4, 44, close=24) + [('elbow', 2, 10, 70, m['shunned_elbow'] - 4, 0.92)],
        'shunned_vapour': opens(8, 60, close=24),
        'shunned_fungus': opens(6, 40, close=24),
        'shunned_tremor': opens(8, 44, close=24) + [('elbow', 8, 16, 52, 66, 0.92)],
    }


def clips(sk, mod):
    return [mould(), nitre(), elbow(), vapour(), fungus(), tremor()]
