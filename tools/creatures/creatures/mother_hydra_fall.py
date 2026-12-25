"""
Mother Hydra reeling, dying, coming and changing (docs/CREATURE_MODELS.md §8; her sheet's Rework). The tale gives none of it, so each
is invented, fitting: `stagger`, thrown back over her tendrils, two of them torn off the floor, sagging and gathering herself;
`death`, a last shriek thrown up at the dark, then the necks dropping one after another and she folding down between her splayed
tendrils, turning as she goes under (data/bossDeathsDeep.ts sinks her in a whirl); `arrive`, drawn up out of the water from low
between her tendrils; and `phase`, the change to her second phase (docs/PHASE_CHANGES.md): she hunches and clutches herself,
shuddering harder and harder, and the four necks tear out of her back one after another, each on its own beat, in ichor, each
throwing her from it and lashing up once it is whole; then she rises taller, the arms flung wide, the crest and the gills stood out,
and shrieks with every mouth.
"""

from __future__ import annotations

from math import sin, tau

import numpy as np

from keykit import Clip

import mother_hydra_stalks as stalks
from mother_hydra_clips import GAME, alive, bowed
from mother_hydra_poses import drag, gills, head_at, lifted, palms, rest, second, sent, shudder, skew, splayed, staged, stir, way

TEAR = ((36, 50), (48, 62), (60, 74), (72, 86))  # the frames each neck's morph lets go over as it tears out of her back
SWAP = 62  # the frame of `phase` from which the game plays her second phase's clips under it (modelPlayer.ts: its `swap` marker)
RISE, CRY = 100, 98


def stagger(sk, mod):
    """Thrown back over her tendrils: the trunk whipped back and round, the arms flung out, the two tendrils before her torn off the
    floor; she sags forward onto them as they come down, the head lolling, and gathers herself. (Its first frame is her carried
    pose: seams.py.)"""
    n = GAME['moves']['stagger']['frames']
    b = mod.base(sk, mod)
    r = rest(b)
    c = Clip('stagger', n, base=b)
    c.key(0, **r)
    reel = dict(r, hips=(0.15, -0.4, -0.8), hips_rot=(-9, 7, 3), spine=(-7, 3, 2), chest=(-11, 4, 2), neck=(3, 0, 0), head=(14, -6, -5), jaw=(9, 0, 0),
                handL=r['handL'] + [0.6, 0.7, -0.3], handR=r['handR'] + [-0.7, 0.35, -0.1], curlL=(-8.0,), curlR=(-8.0,), skirt=(22.0,), tails=(18.0, 0.1, 0.0, 0.0),
                crest=r['crest'] + [-12, 0, 0], mane=r['mane'] + [10, 0, 0])
    reel = gills(lifted(lifted(reel, 0.8, 0, out=0.5), 0.55, 7, out=0.6), 20.0)
    c.key(8, ease='out', **reel)
    sag = dict(way(r, reel, 0.3), hips=(-0.08, -0.65, -0.3), hips_rot=(5, -3, -2), spine=(6, -2, 0), chest=(8, -3, 0), head=r['head'] + [10, 4, 3], jaw=(2, 0, 0),
               handL=r['handL'] + [0.2, -0.3, 0.2], handR=r['handR'] + [-0.2, -0.4, 0.25], skirt=(6.0,), tails=(-8.0, 0.0, 0.0, 0.0))
    sag = splayed(sag, 0.25, only=(0, 7))
    c.key(20, ease='smooth', **sag)
    c.key(n, ease='smooth', **r)
    c.layer(drag(n, 0.8, turns=1))
    if second(mod):
        c.layer(stir(n, 1.8, loop=False, f0=0, f1=n, turns=1))
    return c


def death(sk, mod):
    """A last shriek thrown up at the dark, every neck rearing; then the necks drop one after another and lie, and she folds down
    between her tendrils as they give and splay, turning as she goes under, the arms falling open on the floor, the head last."""
    n = GAME['moves']['death']['frames']
    b = mod.base(sk, mod, stage=1)
    r = rest(b)
    c = Clip('death', n, base=b)
    c.key(0, **r)
    up = dict(r, hips=(0.0, 0.25, -0.35), hips_rot=(-5, 0, 0), spine=(-8, 0, 0), chest=(-14, 0, 0), neck=(-10, 0, 0), head=(-20, 0, 0), jaw=(14, 0, 0),
              handL=r['handL'] + [1.1, 1.3, -0.7], handR=r['handR'] + [-1.1, 1.3, -0.7], curlL=(-10.0,), curlR=(-10.0,), crest=(18, 0, 0), mane=(14, 0, 0),
              skirt=(24.0,), tails=(-14.0, 0.25, 0.0, 0.0), maws=(0.5, 0.0, 0.5))
    c.key(11, ease='out', **gills(up, 28.0))
    c.key(11, give=(1.0,)).key(30, ease='smooth', give=(0.0,))  # (dying, the necks keep out of nothing's way: they drop where they will)
    sag = dict(r, hips=(0.2, -1.3, 0.2), hips_rot=(12, 28, 6), spine=(12, 6, 4), chest=(13, 8, 5), neck=(8, 0, 0), head=(14, 8, 8), jaw=(10, 0, 0),
               handL=r['handL'] + [0.5, -0.9, 0.2], handR=r['handR'] + [-0.4, -1.1, 0.3], crest=(-10, 0, 0), skirt=(14.0,), tails=(-22.0, 0.0, 0.0, 0.0),
               maws=(0.25, 4.0, -0.3))
    c.key(40, ease='smooth', **splayed(gills(sag, 6.0), 0.6))
    down = dict(r, hips=(0.3, -2.75, 0.45), hips_rot=(30, 62, 9), spine=(28, 8, 6), chest=(26, 10, 8), neck=(12, 5, 0), head=(16, 14, 14), jaw=(12, 0, 0),
                hang=(0.0,), handL=(3.3, 0.45, 2.6), handR=(-1.2, 0.45, 3.6), elbowL=(1.0, 0.5, 0.2), elbowR=(-0.8, 0.6, -0.4),
                curlL=(-4.0,), curlR=(14.0,), crest=(-16, 0, 6), mane=(-8, 0, 0), skirt=(30.0,), tails=(-34.0, 0.0, 0.0, 0.0), maws=(0.0, 6.0, 0.0))
    down = palms(down, L=((0.75, -0.1, 0.65), (0.0, -1.0, 0.0)), R=((0.95, -0.08, 0.3), (0.0, 1.0, 0.1)))  # one palm to the floor, the other hand fallen open
    c.key(68, ease='smooth', **splayed(gills(down, 0.0), 1.2))
    c.key(n, ease='smooth', **splayed(gills(dict(down, hips=(0.3, -2.8, 0.45), head=(20, 16, 16), jaw=(15, 0, 0)), 0.0), 1.25))
    for k in range(stalks.MAWS):  # each neck falls in its turn, out and down from where it reared, and lies
        f0 = 20 + 8 * k
        at = head_at(k)
        lie = np.array([at[0] * 2.6 + (0.8 if k % 2 else -0.6), 0.45, 2.6 - 1.5 * (k // 2) + 0.5 * k])  # (well out from her: a head that falls past its own root has nowhere to fold)
        c.key(f0, ease='linear', **sent(k, at, 0.0))
        c.key(f0 + 26, ease='in', **sent(k, lie, 1.0))
        c.key(f0 + 34, ease='out', **sent(k, lie + [0.2, 0.0, 0.15], 1.0))  # (it slides a little where it falls)
    c.layer(shudder(0, 11, 34, size=3.0)).layer(drag(n, 0.6, turns=1))
    return c


def arrive(sk, mod):
    """Her coming, laid over her idle as the fight's opening shows her (data/cutscenesBoss.ts): from low in the water between her
    tendrils she draws herself up, the head first, then the long arms unfolding from the floor, the crest and the gills opening, and
    settles onto her tendrils as she is carried."""
    b = mod.base(sk, mod)
    r = rest(b)
    c = Clip('arrive', 150, base=b)
    low = bowed(b, low=0.45, head=-6.0)
    c.key(0, **r)
    c.key(5, ease='linear', **way(r, low, 0.5, hang=(0.5,)))
    c.key(10, ease='linear', **low)  # (down at once, as the scene opens on her)
    c.key(42, ease='smooth', **gills(dict(low, hips=(0.0, -2.0, 0.6), neck=(-18, 0, 0), head=(-30, 0, 0), jaw=(8, 0, 0), crest=(10, 0, 0)), 16.0))  # the head comes up first
    half = way(low, r, 0.55, hang=(0.5,))
    c.key(70, ease='smooth', **gills(dict(half, head=r['head'] + [-12, 0, 0], jaw=(10, 0, 0), crest=(16, 0, 0), skirt=(18.0,)), 22.0))
    tall = dict(r, hips=(0.0, 0.3, -0.1), spine=(-4, 0, 0), chest=(-8, 0, 0), neck=(-5, 0, 0), head=r['head'] + [-12, 0, 0], jaw=(12, 0, 0),
                handL=r['handL'] + [0.9, 0.7, -0.3], handR=r['handR'] + [-0.9, 0.7, -0.3], curlL=(-10.0,), curlR=(-10.0,), crest=(20, 0, 0), mane=(12, 0, 0),
                skirt=(22.0,), tails=(-12.0, 0.15, 0.0, 0.0))
    c.key(100, ease='smooth', **gills(tall, 28.0))
    c.key(150, ease='smooth', **r)
    c.layer(alive(150, 3, 0.8, seed=0.2, loop=False)).layer(drag(150, 1.0, turns=2))
    return c


def _scream(f0, f1, size=7.0, beats=6.0):
    """A clip's layer: the jaws working through her shriek, from `f0` to `f1`."""
    def layer(f, ch):
        if f0 < f < f1:
            u = (f - f0) / (f1 - f0)
            ch.add('jaw', (size * sin(tau * beats * u) * sin(np.pi * u), 0.0, 0.0))
    return layer


def phase(sk, mod):
    """Laid over what she plays as her second phase begins (`act`), from her first phase's carried pose to her second's. Each part of
    the change on its own eased, overlapping beat: she sinks and hunches, the claws clutching at her own shoulders, shuddering more
    and more; the four necks tear out of her back one after another, each throwing her from it; each, once whole, lashes up and
    writhes; she rises taller on her tendrils, the arms flung wide and the crest and the gills stood out, and shrieks; and settles
    as her second phase carries her. Its sounds and the ichor are marked where the motion makes them (`snd_*`, `gore_*`:
    data/creatureFoley.ts)."""
    b0, b1 = mod.base(sk, mod, stage=0), mod.base(sk, mod, stage=1)
    n = 150
    c = Clip('phase', n, base=b0)
    r0, r1 = rest(b0), rest(b1)
    c.key(0, **r0)
    hunch = dict(r0, hips=(0.0, -0.6, 0.1), hips_rot=(6, 0, 0), spine=(12, 0, 0), chest=(14, 0, 0), neck=(8, 0, 0), head=(16, 0, 0), jaw=(-14, 0, 0),
                 handL=(0.9, 6.95, 1.75), handR=(-0.75, 6.3, 1.35), elbowL=(1.0, -0.4, 0.2), elbowR=(-1.0, -0.4, 0.2), curlL=(34.0,), curlR=(30.0,), wristL=(1.0,), wristR=(1.0,),
                 crest=(-14, 0, 0), mane=(12, 0, 0), skirt=(3.0,), tails=(24.0, 0.0, 0.0, 0.0))
    hunch = palms(skew(hunch, -0.7), L=((-0.3, 0.8, -0.5), (0.0, 0.0, -1.0)), R=((0.35, 0.7, -0.6), (0.0, -0.2, -1.0)))  # the palms to her own flesh
    hunch = splayed(hunch, -0.3)
    c.key(24, ease='smooth', **hunch)  # sunk and hunched, the claws at her own shoulders
    c.key(TEAR[0][0], ease='smooth', **dict(hunch, hips=(0.0, -0.78, 0.12), chest=(17, 0, 0), head=(20, 0, 0)))
    flung = dict(r1, hips=(0.0, 0.32, -0.25), hips_rot=(-4, 0, 0), spine=(-7, 0, 0), chest=(-14, 0, 0), neck=(-8, 0, 0), head=(-18, 0, 0), jaw=(13, 0, 0),
                 handL=(3.6, 6.9, 0.1), handR=(-3.4, 6.1, 0.3), elbowL=(1.0, 0.4, -0.6), elbowR=(-1.0, 0.4, -0.6), curlL=(-12.0,), curlR=(-8.0,),
                 crest=(20, 0, 0), mane=(15, 0, 0), skirt=(26.0,), tails=(-18.0, 0.2, 0.0, 0.0))
    flung = palms(skew(flung, 0.6), L=((0.85, 0.45, 0.25), (0.0, 0.2, 1.0)), R=((-0.8, 0.55, 0.2), (0.0, 0.2, 1.0)))  # the claws spread wide, the palms to what she faces
    flung = gills(splayed(flung, 0.5), 32.0)
    torn = [k for k in range(stalks.MAWS)]
    for i, k in enumerate(torn):  # each tear throws her from it, and she comes a little further up out of her hunch
        f0, f1 = TEAR[i]
        side = 1.0 if head_at(k)[0] > 0 else -1.0
        t = 0.16 * (i + 1)
        kick = way(hunch, flung, t)
        kick.update(hips=np.asarray(kick['hips'], float) + [-0.16 * side, -0.1, 0.12], spine=np.asarray(kick['spine'], float) + [4, -5 * side, -3 * side],
                    chest=np.asarray(kick['chest'], float) + [7, -9 * side, -6 * side], head=np.asarray(kick['head'], float) + [-14, 6 * side, 5 * side],
                    jaw=(8, 0, 0))
        c.key(f0 + 5, ease='out', **kick)
        c.key(f0 + 11, ease='smooth', **way(hunch, flung, t, jaw=(0, 0, 0)))
        c.key(f0, ease='linear', **{f'morph_stow{k}': (1.0,)})
        c.key(f1, ease='out', **{f'morph_stow{k}': (0.0,)})  # a gush, slowing as it comes whole
        at = head_at(k)
        c.key(f1, ease='linear', **{f'sway{k}': (0.0, 0.0, 0.0)}, **sent(k, at, 0.0))  # (it swings only once it is whole)
        c.key(f1 + 9, ease='out', **{f'sway{k}': (0.5, 2.0, 0.3)}, **sent(k, at + [0.5 * side, 1.3, 0.6], 0.8))  # lashed up
        c.key(f1 + 24, ease='smooth', **{f'sway{k}': (0.34, 5.0, 0.1)}, **sent(k, at, 0.0))
        c.key(138, ease='smooth', **{f'sway{k}': (0.1, 9.0, 0.0)})
    c.key(RISE, ease='smooth', **flung)  # risen, flung wide
    c.key(114, ease='smooth', **dict(flung, hips=(0.0, 0.24, -0.2), chest=(-11, 0, 0), head=(-12, 0, 0), jaw=(9, 0, 0)))
    c.key(n, ease='smooth', **r1, **{f'sway{k}': (0.0, 12.0, 0.0) for k in torn})
    c.layer(shudder(10, TEAR[0][0], RISE - 6, size=4.0)).layer(_scream(TEAR[0][0], 118)).layer(drag(n, 1.4, turns=3))
    c.layer(stir(n, 1.2, loop=False, f0=TEAR[-1][1], f1=n, turns=2))
    c.mark(cry=CRY, swap=SWAP, snd_strain=8, snd_tear=[t[0] + 1 for t in TEAR], snd_unfurl=[TEAR[0][1], TEAR[2][1]], snd_hiss=RISE + 4,
           **{f'gore_{stalks.bones(stalks.maw(k))[0]}': TEAR[i][0] + 2 for i, k in enumerate(torn)})
    return c


def made():
    return (stagger, staged(stagger), death, arrive, phase)
