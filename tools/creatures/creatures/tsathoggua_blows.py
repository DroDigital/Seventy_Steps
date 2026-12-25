"""
Tsathoggua's blows (docs/creature_models/tsathoggua.md; the Phase 15 review §47; data/bossMovesDeep.ts), each on its move's frames, what
strikes held inside the game's hit sphere on every frame the simulation opens it (check.py). One wet, quick organ in a very slow body:
the tongue flicked out from a small gape; the flop of the belly between both planted palms; the slime from one filled cheek, the jaw
dropped and the head thrust; the miasma a long breath from both swollen cheeks; the slumber's whole trunk raised slowly on the haunches
and the chin and breast brought down together; the ooze pressed out from under the belly; the yawn, lids drooping as the jaw opens its
widest and the low note held in the throat; the wave, both forefeet raised and slapped down together, the belly kept aloft; the gulp, a
round pursed mouth drawing in as the cheeks hollow, and its burst, the jaw shut and the throat rebounding. Invented to fit (the sheet).
"""

from __future__ import annotations

from math import pi, sin, tau

import numpy as np

from biped_blow import centre, point, pose_of
from keykit import Clip
from rig import qinv, qrot

from tsathoggua_clips import CONTACTS, GAME, SHUT, rest, tongue_out

MOVES = GAME['moves']
ONE = np.array([1.0, 1.0, 1.0])


def _bring(mod, sk, keys, anchor, target, most=0.3, rounds=5):
    """`keys` with the hips carried (up to `most` metres from where the keys had them) so that `anchor` comes to `target`."""
    out = dict(keys)
    start = np.asarray(out.get('hips', (0.0, 0.0, 0.0)), float)
    for _ in range(rounds):
        miss = np.asarray(target, float) - point(mod, sk, out, anchor)
        if np.linalg.norm(miss) < 0.01:
            break
        go = np.asarray(out['hips'], float) + miss - start
        n = float(np.linalg.norm(go))
        out['hips'] = start + go * min(1.0, most / max(n, 1e-6))
    return out


def _aimed(mod, sk, keys, target, share=1.0, rounds=3):
    """`keys` with the tongue laid straight from its root at `target` (where the jaw holds its root in those keys)."""
    import tsathoggua_tongue as tongue
    out = dict(keys)
    for _ in range(rounds):
        wq, wp = pose_of(mod, sk, out)
        root = wp[sk.index(tongue.NAMES[0])]
        way = np.asarray(target, float) - root
        local = qrot(qinv(wq[sk.index('jaw')]), way / np.linalg.norm(way))
        out.update(tongue_out(sk, local, share))
    return out


def _planted(c):
    for limb in CONTACTS:
        c.plant(limb, 0, c.frames)


def tsath_tongue(sk, mod):
    """The tongue: a small gape and a swallow in the throat (the tell); then the tongue flicked straight out from the gape, its broad tip
    across before it from its right to its left; drawn back in and the mouth shut."""
    m, hit = MOVES['tsath_tongue'], MOVES['tsath_tongue']['hit']
    f, (h0, h1) = m['frames'], hit['window']
    b = mod.base(sk)
    c = Clip('tsath_tongue', f, base=b)
    r = rest(b)
    c.key(0, **r)
    gape = dict(r, jaw=(7, 0, 0), head=(-3, 0, 0), scale_throat=ONE * 1.12)
    c.key(h0 - 14, ease='smooth', **gape)
    c.key(h0 - 5, ease='smooth', **dict(gape, jaw=(10, 0, 0), scale_throat=ONE * 0.94))
    flick = dict(r, jaw=(20, 0, 0), head=(6, 0, 0), chest=(3, 0, 0), hips=(0.0, -0.04, 0.06))
    out = None
    for fr in range(h0 - 2, h1 + 1):
        target = centre(hit, max(fr, h0)) + [0.0, 0.05, 0.25]
        share = min(1.0, (fr - (h0 - 3)) / 3.0)
        keys = _aimed(mod, sk, flick, target, share)
        c.key(fr, ease='linear' if fr > h0 - 2 else 'in', **keys)
        out = keys
    back = dict(gape, jaw=(12, 0, 0))
    c.key(h1 + 4, ease='smooth', **dict(out, jaw=(16, 0, 0), **tongue_out(sk, (0.0, -0.3, 1.0), 0.45)))
    c.key(h1 + 10, ease='smooth', **back)
    c.key(f, ease='smooth', **r)
    _planted(c)
    c.mark(hit0=h0, hit1=h1)
    return c


def tsath_belly(sk, mod):
    """The flop: both palms planted wide and the bulk heaved up over them (the tell), held; then the whole belly let fall forward and
    down between them, and it settles back slowly."""
    m, hit = MOVES['tsath_belly'], MOVES['tsath_belly']['hit']
    f, (h0, h1) = m['frames'], hit['window']
    b = mod.base(sk)
    c = Clip('tsath_belly', f, base=b)
    r = rest(b)
    hl, hr = r['handL'], r['handR']
    wide = dict(handL=hl + [0.12, 0.0, 0.05], handR=hr + [-0.12, 0.0, 0.05])
    fall = 16  # frames the bulk falls in: a body let go drops about half a metre in that time (it was 4, 2026-12-19: too quick for its size)
    c.key(0, **r)
    c.key(5, ease='smooth', **dict(r, handL=hl + [0.1, 0.22, 0.06], handL_rot=(-24, 0, 0), hips=(0.0, 0.03, 0.0)))
    c.key(9, ease='in', **dict(r, handL=wide['handL'], hips=(0.0, 0.03, 0.0)))
    c.key(13, ease='smooth', **dict(r, handL=wide['handL'], handR=hr + [-0.1, 0.22, 0.06], handR_rot=(-24, 0, 0)))
    c.key(17, ease='in', **dict(r, **wide))
    heave = dict(r, **wide, hips=(0.0, 0.04, -0.01), hips_rot=(-3, 0, 0), chest=(-3, 0, 0), head=(-5, 0, 0), lidL=(10, 0, 0), lidR=(10, 0, 0),
                 scale_belly=np.array([0.96, 1.06, 0.98]))
    c.key(h0 - fall, ease='smooth', **heave)
    flop = dict(r, **wide, hips=(0.0, -0.22, 0.32), hips_rot=(10, 0, 0), spine=(4, 0, 0), chest=(6, 0, 0), head=(4, 0, 0), jaw=(6, 0, 0),
                lidL=(SHUT, 0, 0), lidR=(SHUT, 0, 0), scale_belly=np.array([1.12, 0.9, 1.1]))
    c.key(h0, ease='in', **flop)
    c.key(h1, ease='linear', **dict(flop, hips=(0.0, -0.24, 0.34)))
    c.key(h1 + 16, ease='out', **dict(flop, hips=(0.0, -0.16, 0.24), lidL=(14, 0, 0), lidR=(14, 0, 0)))
    c.key(f - 12, ease='smooth', **dict(r, **wide, hips=(0.0, -0.04, 0.06)))
    c.key(f, ease='smooth', **r)
    c.plant('footL', 0, f)
    c.plant('footR', 0, f)
    c.plant('handL', 9, f - 12)
    c.plant('handR', 17, f - 12)
    c.mark(hit0=h0, hit1=h1)
    return c


def tsath_slime(sk, mod):
    """The slime: the left cheek filled slowly, the throat working (the tell); then the jaw dropped and the head thrust, and the black
    glob let go from the mouth on the game's frame; the cheek emptied."""
    m = MOVES['tsath_slime']
    at = m['volley']['frame']
    b = mod.base(sk)
    c = Clip('tsath_slime', m['frames'], base=b)
    r = rest(b)
    c.key(0, **r)
    full = dict(r, head=(-3, -6, 0), scale_cheekL=ONE * 1.35, scale_throat=ONE * 1.1)
    c.key(at - 12, ease='smooth', **full)
    c.key(at - 6, ease='smooth', **dict(full, head=(-6, -4, 0), jaw=(4, 0, 0)))
    throw = dict(r, jaw=(17, 0, 0), head=(2, 0, 0), chest=(4, 0, 0), scale_cheekL=ONE * 1.05, scale_throat=ONE * 0.96)
    throw = _bring(mod, sk, throw, 'mouth', (0.0, GAME['aim'], GAME['radius'] + 0.3), most=0.45)
    c.key(at, ease='in', **throw)
    c.key(at + 8, ease='out', **dict(throw, jaw=(14, 0, 0)))
    c.key(m['frames'], ease='smooth', **r)
    _planted(c)
    c.mark(loose=at)
    return c


def tsath_miasma(sk, mod):
    """The miasma: both cheeks swollen and the throat with them, the lids lowered (the tell, a long draw of breath); then a long breath
    let out from the mouth, low and wide, the head turned slowly across, and the cheeks fall in."""
    m = MOVES['tsath_miasma']
    at = m['cloud']['frame']
    b = mod.base(sk)
    c = Clip('tsath_miasma', m['frames'], base=b)
    r = rest(b)
    c.key(0, **r)
    drawn = dict(r, hips=(0.0, 0.05, -0.03), chest=(-3, 0, 0), head=(-6, 0, 0), lidL=(18, 0, 0), lidR=(18, 0, 0),
                 scale_cheekL=ONE * 1.4, scale_cheekR=ONE * 1.4, scale_throat=ONE * 1.2)
    c.key(at - 14, ease='smooth', **drawn)
    c.key(at - 3, ease='smooth', **dict(drawn, jaw=(4, 0, 0)))
    out = dict(r, hips=(0.0, -0.03, 0.04), chest=(3, 0, 0), head=(5, -10, 0), jaw=(16, 0, 0), lidL=(16, 0, 0), lidR=(16, 0, 0),
               scale_cheekL=ONE * 1.15, scale_cheekR=ONE * 1.15, scale_throat=ONE * 1.0)
    c.key(at, ease='out', **out)
    c.key(at + 22, ease='linear', **dict(out, head=(5, 10, 0), scale_cheekL=ONE * 0.9, scale_cheekR=ONE * 0.9))
    c.key(m['frames'], ease='smooth', **r)
    _planted(c)
    c.mark(cast=at)
    return c


def tsath_slumber(sk, mod):
    """The slumber: the haunches push and the whole trunk is raised, slowly, a long while, the forefeet lifted off the ground and the
    lids sinking as though it slept on its feet (the tell); then the chin and the breast brought down together before it, the forefeet
    slapped down ahead under them; it lies there a long moment and gathers itself, stepping its forefeet back."""
    m, hit = MOVES['tsath_slumber'], MOVES['tsath_slumber']['hit']
    f, (h0, h1) = m['frames'], hit['window']
    b = mod.base(sk)
    c = Clip('tsath_slumber', f, base=b)
    r = rest(b)
    hl, hr = r['handL'], r['handR']
    c.key(0, **r)
    up = dict(r, hips=(0.0, 0.5, -0.18), hips_rot=(-14, 0, 0), spine=(-3, 0, 0), chest=(-3, 0, 0), head=(-6, 0, 0), lidL=(24, 0, 0),
              lidR=(26, 0, 0), scale_belly=np.array([0.95, 1.1, 0.96]), handL=hl + [0.04, 0.86, -0.38], handR=hr + [-0.04, 0.86, -0.38],
              handL_rot=(-40, 0, 0), handR_rot=(-40, 0, 0))
    fall = 28  # frames the raised trunk falls in, as a body let go from that height would (it was 5, 2026-12-19: too quick for its size)
    c.key(h0 - fall - 20, ease='smooth', **dict(up, hips=(0.0, 0.36, -0.12), hips_rot=(-10, 0, 0), handL=hl + [0.03, 0.6, -0.3],
                                                handR=hr + [-0.03, 0.6, -0.3]))
    c.key(h0 - fall - 4, ease='smooth', **up)
    c.key(h0 - fall, ease='smooth', **dict(up, hips=(0.0, 0.48, -0.16), lidL=(SHUT, 0, 0), lidR=(SHUT, 0, 0)))  # asleep at the top
    ahead = dict(handL=hl + [0.06, 0.0, 0.42], handR=hr + [-0.06, 0.0, 0.42])
    down = dict(r, hips=(0.0, -0.3, 0.42), hips_rot=(12, 0, 0), spine=(5, 0, 0), chest=(9, 0, 0), head=(3, 0, 0), jaw=(4, 0, 0),
                lidL=(SHUT, 0, 0), lidR=(SHUT, 0, 0), scale_belly=np.array([1.14, 0.88, 1.1]), scale_throat=ONE * 1.12, **ahead)
    c.key(h0, ease='in', **down)
    c.key(h1, ease='linear', **down)
    c.key(h1 + 30, ease='smooth', **dict(down, hips=(0.0, -0.26, 0.36), lidL=(26, 0, 0)))  # it lies there
    c.key(f - 16, ease='smooth', **dict(r, hips=(0.0, -0.16, 0.22), hips_rot=(6, 0, 0), lidL=(14, 0, 0), lidR=(14, 0, 0),
                                        handL=hl + [0.03, 0.2, 0.22], handL_rot=(-20, 0, 0), handR=ahead['handR']))
    c.key(f - 10, ease='in', **dict(r, hips=(0.0, -0.08, 0.12), hips_rot=(3, 0, 0), lidL=(8, 0, 0), lidR=(8, 0, 0), handR=ahead['handR']))
    c.key(f - 6, ease='smooth', **dict(r, hips=(0.0, -0.03, 0.05), handR=hr + [-0.03, 0.18, 0.2], handR_rot=(-20, 0, 0)))
    c.key(f - 2, ease='in', **r)
    c.key(f, ease='linear', **r)
    c.plant('footL', 0, f)
    c.plant('footR', 0, f)
    c.plant('handL', h0, h1 + 30)
    c.plant('handL', f - 10, f)
    c.plant('handR', h0, f - 12)
    c.plant('handR', f - 2, f)
    c.mark(hit0=h0, hit1=h1)
    return c


def tsath_ooze(sk, mod):
    """The ooze: the belly swelled and pressed down on the floor, the trunk leaned over it (the tell), and the black ooze pressed out
    from under it to the mark on the game's frame; it lifts itself off again."""
    m = MOVES['tsath_ooze']
    at = m['pool']['frame']
    b = mod.base(sk)
    c = Clip('tsath_ooze', m['frames'], base=b)
    r = rest(b)
    c.key(0, **r)
    swell = dict(r, hips=(0.0, 0.06, 0.0), hips_rot=(-3, 0, 0), scale_belly=ONE * 1.12, lidL=(12, 0, 0), lidR=(12, 0, 0))
    c.key(at - 12, ease='smooth', **swell)
    press = dict(r, hips=(0.0, -0.2, 0.18), hips_rot=(7, 0, 0), chest=(4, 0, 0), head=(4, 0, 0), scale_belly=np.array([1.16, 0.86, 1.14]),
                 lidL=(18, 0, 0), lidR=(18, 0, 0))
    c.key(at, ease='in', **press)
    c.key(at + 12, ease='smooth', **dict(press, scale_belly=np.array([1.08, 0.94, 1.06])))
    c.key(m['frames'], ease='smooth', **r)
    _planted(c)
    c.mark(cast=at)
    return c


def tsath_yawn(sk, mod):
    """The yawn: first the long breath in, the belly and the chest filling and the lids drooping with the jaw hardly parted; then the
    head tips back as the jaw opens to its widest (the tell); the low note held in the swollen throat for all the frames the game weighs
    the mind, the jaw shaking open wider still as the head rolling slowly over to one side and back as it stretches; the jaw then shuts
    heavily, the lids last."""
    m = MOVES['tsath_yawn']
    s0, s1 = m['sanity']['window']
    b = mod.base(sk)
    c = Clip('tsath_yawn', m['frames'], base=b)
    r = rest(b)
    c.key(0, **r)
    c.key(s0 - 16, ease='smooth', **dict(r, hips=(0.0, 0.03, 0.0), chest=(-7, 0, 0), head=(-3, 0, 0), lidL=(20, 0, 0), lidR=(22, 0, 0),
                                        jaw=(3, 0, 0), scale_belly=np.array([1.06, 1.08, 1.06])))
    wide = dict(r, hips=(0.0, 0.04, -0.04), chest=(-4, 0, 0), head=(-12, 0, 0), jaw=(28, 0, 0), lidL=(28, 0, 0), lidR=(30, 0, 0),
                scale_throat=ONE * 1.25, scale_cheekL=ONE * 0.92, scale_cheekR=ONE * 0.92)
    c.key(s0, ease='out', **wide)
    c.key(s1, ease='linear', **dict(wide, jaw=(38, 0, 0), scale_throat=ONE * 1.3))
    c.key(s1 + 14, ease='in', **dict(r, jaw=(4, 0, 0), lidL=(24, 0, 0), lidR=(24, 0, 0)))
    c.key(m['frames'], ease='smooth', **r)

    def stretch(f, ch):  # the slow roll to one side and back while it holds the note, and the jaw's shaking
        if not s0 <= f <= s1:
            return
        u = (f - s0) / (s1 - s0)
        ch.add('chest', (0.0, 1.5 * sin(pi * u), 1.5 * sin(pi * u)))
        ch.add('head', (0.0, 6.0 * sin(pi * u), 9.0 * sin(pi * u)))
        ch.add('jaw', (2.5 * sin(pi * u) * sin(tau * 7 * u), 0.0, 0.0))
    c.layer(stretch)
    _planted(c)
    c.mark(cry=s0)
    return c


def tsath_wave(sk, mod):
    """The wave: the belly held aloft and both forefeet lifted high together (the tell), then slapped down together on the game's
    frame, one ring through the floor; the forefeet stay planted while it settles."""
    m = MOVES['tsath_wave']
    at = m['wave']['frame']
    b = mod.base(sk)
    c = Clip('tsath_wave', m['frames'], base=b)
    r = rest(b)
    hl, hr = r['handL'], r['handR']
    c.key(0, **r)
    lift = dict(r, hips=(0.0, 0.12, -0.08), hips_rot=(-6, 0, 0), chest=(-4, 0, 0), head=(-4, 0, 0), jaw=(6, 0, 0),
                handL=hl + [0.06, 0.55, -0.05], handR=hr + [-0.06, 0.55, -0.05], handL_rot=(-50, 0, 0), handR_rot=(-50, 0, 0))
    c.key(at - 22, ease='smooth', **dict(lift, handL=hl + [0.0, 0.2, 0.0], handR=hr + [0.0, 0.2, 0.0], handL_rot=(-20, 0, 0),
                                         handR_rot=(-20, 0, 0)))
    c.key(at - 8, ease='smooth', **lift)
    slap = dict(r, hips=(0.0, 0.08, 0.04), hips_rot=(-2, 0, 0), chest=(3, 0, 0), head=(4, 0, 0), jaw=(10, 0, 0), lidL=(20, 0, 0), lidR=(20, 0, 0))
    c.key(at, ease='in', **slap)  # (the belly still aloft: not the flop)
    c.key(at + 14, ease='out', **dict(slap, hips=(0.0, 0.08, 0.02)))
    c.key(m['frames'], ease='smooth', **r)
    c.plant('footL', 0, m['frames'])
    c.plant('footR', 0, m['frames'])
    c.plant('handL', at + 1, m['frames'])
    c.plant('handR', at + 1, m['frames'])
    c.mark(cast=at)
    return c


def gulp_hold(sk, mod):
    """Where the gulp leaves it and its burst takes up: the mouth pursed round and drawing, the cheeks hollow, the throat full."""
    r = rest(mod.base(sk))
    return dict(r, hips=(0.0, 0.02, -0.04), chest=(-2, 0, 0), head=(-2, 0, 0), jaw=(13, 0, 0), lidL=(10, 0, 0), lidR=(10, 0, 0),
                scale_cheekL=ONE * 0.82, scale_cheekR=ONE * 0.82, scale_throat=ONE * 1.22)


def tsath_gulp(sk, mod):
    """The gulp: the throat filled and the mouth opened to a round purse (the tell), then drawing in for all of the pull, the cheeks
    hollowed and working; the burst follows from where it holds."""
    m = MOVES['tsath_gulp']
    p0, p1 = m['pull']['window']
    b = mod.base(sk)
    c = Clip('tsath_gulp', m['frames'], base=b)
    r = rest(b)
    hold = gulp_hold(sk, mod)
    c.key(0, **r)
    c.key(p0 - 8, ease='smooth', **dict(r, jaw=(6, 0, 0), scale_throat=ONE * 1.15, head=(-4, 0, 0)))
    c.key(p0, ease='smooth', **hold)
    c.key(m['frames'], ease='linear', **hold)

    def draw(f, ch):
        if p0 < f < m['frames']:
            w = sin(pi * (f - p0) / 9.0) ** 2
            ch['scale_cheekL'] = ch['scale_cheekL'] * (1.0 - 0.06 * w)
            ch['scale_cheekR'] = ch['scale_cheekR'] * (1.0 - 0.06 * w)
    c.layer(draw)
    _planted(c)
    c.mark(cry=p0)
    return c


def tsath_gulp_burst(sk, mod):
    """The burst: the jaw shut hard and the throat rebounding outward, the whole body jolted; the pressure is the game's ring about it."""
    m, hit = MOVES['tsath_gulp_burst'], MOVES['tsath_gulp_burst']['hit']
    f, (h0, h1) = m['frames'], hit['window']
    b = mod.base(sk)
    c = Clip('tsath_gulp_burst', f, base=b)
    r = rest(b)
    hold = gulp_hold(sk, mod)
    c.key(0, **hold)
    c.key(h0 - 4, ease='smooth', **dict(hold, jaw=(16, 0, 0), scale_throat=ONE * 1.3))
    shut = dict(r, hips=(0.0, -0.08, 0.06), chest=(4, 0, 0), head=(6, 0, 0), jaw=(0, 0, 0), lidL=(SHUT, 0, 0), lidR=(SHUT, 0, 0),
                scale_throat=ONE * 0.86, scale_cheekL=ONE * 1.18, scale_cheekR=ONE * 1.18, scale_belly=np.array([1.06, 0.95, 1.05]))
    c.key(h0, ease='in', **shut)
    c.key(h1, ease='out', **dict(shut, scale_throat=ONE * 1.12))
    c.key(h1 + 16, ease='smooth', **dict(r, lidL=(14, 0, 0), lidR=(14, 0, 0)))
    c.key(f, ease='smooth', **r)
    _planted(c)
    c.mark(hit0=h0, hit1=h1)
    return c


def made():
    return (tsath_tongue, tsath_belly, tsath_slime, tsath_miasma, tsath_slumber, tsath_ooze, tsath_yawn, tsath_wave, tsath_gulp,
            tsath_gulp_burst)
