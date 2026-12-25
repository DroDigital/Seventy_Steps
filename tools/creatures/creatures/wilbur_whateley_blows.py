"""
Wilbur Whateley's blows (their numbers data/bossMovesMiddle.ts; his table docs/CREATURE_REVIEWS.md §27, decided 2026-12-08), each on its
move's frames, what strikes held inside the game's hit sphere on every frame the simulation opens it (check.py). The tale never shows him
fight a man (only dogs, and the pistol he carried against them), so how each is staged is invented to fit what it gives: his long
"very man-like hands"; the book and its formulas ("the Dho-Hna formula"; "the Aklo for the Sabaoth"; "They from the air told me at
Sabbat"; "I can see it a little when I make the Voorish sign" (the Weird Tales text has "Yoorish")); "that strange, resonant fashion which
hinted at sound-producing organs unlike the run of mankind's"; and under the coat the feelers "with red sucking mouths" and the trunk
"with many evidences of being an undeveloped mouth or throat".

His first phase (the coat buttoned, the book in his left hand):
- `wilbur_words`: he lifts the book before him and reads from it, his right hand making the Voorish sign, and thrusts the open book out
  as two words of it fly (`LOOSES`: from the book, on the volley's frame).
- `wilbur_hands`: he tucks the book under his arm, crouches with both long hands drawn back, and sweeps them out and across before him
  (made for each phase: in his second the book stays tucked and the feelers stir).
- `summon`: the book held high, the other hand raised, his head thrown back calling the hill-chant.
- `wilbur_sabbat`: both arms raised high with the book, the Aklo called, and brought down as the thunder falls.
His second phase (the coat burst, the feelers out):
- `wilbur_feelers`: the ten feelers drawn back to his right, then lashed across before him far out to his left; `wilbur_feelers_2`:
  and back again, and they sink to hang.
- `wilbur_bleat` (re-staged ¶): the resonant inhuman roar out of organs not wholly human: his head thrown back and his mouth wide,
  his chest swelling, the trunk raised up behind him with its throat open, the feelers splayed and trembling.
- `wilbur_draw`: he throws his arms wide and braces, the feelers reaching far out before him and curling in, again and again, drawing
  you in; `wilbur_draw_burst`: drawn in tight before him, they snap out all about him at once.
"""

from __future__ import annotations

import numpy as np

from biped_blow import centre, place
from keykit import Clip

import wilbur_whateley_feelers as feelers
from wilbur_whateley_clips import FEET, GAME
from wilbur_whateley_fall import TUCK, _jaw
from wilbur_whateley_poses import aimed, bearing, rest, sent, staged, stir

MOVES = GAME['moves']


def _planted(c, f0, f1):
    for a in FEET:
        c.plant(a, f0, f1)


def _sign(keys, mod, sk):
    """The right hand raised before his chest, its long fingers spread and bent: the Voorish sign."""
    out = dict(keys, curlR=(-6.0,), thumbR=(-10.0,), wristR=(20.0, -10.0, -30.0), elbowR=(-0.8, -0.3, -0.4))
    return place(mod, sk, out, 'R', 'palmR', [-0.5, 1.72, 0.84])


def wilbur_words(sk, mod):
    m = MOVES['wilbur_words']
    f, at = m['frames'], m['volley']['frame']
    b = mod.base(sk, hang=False)
    c = Clip('wilbur_words', f, base=b)
    r = rest(b)
    c.key(0, **r)
    reading = dict(r, neck=(8, 0, 0), head=(10, 0, 0), elbowL=(0.6, -0.2, -0.6))
    reading = place(mod, sk, reading, 'L', 'palmL', [0.3, 1.83, 0.84])  # the book lifted before him
    c.key(14, ease='smooth', **reading)
    signed = _sign(dict(reading, chest=(-2, 0, 0)), mod, sk)
    c.key(24, ease='smooth', **signed)
    c.key(at - 8, ease='smooth', **dict(signed, neck=(2, 0, 0), head=(0, 0, 0)))
    thrust = dict(signed, hips=(0.0, -0.02, 0.06), hips_rot=(4, 0, 0), chest=(6, 0, 0), neck=(-6, 0, 0), head=(-8, 0, 0), elbowL=(0.6, -0.4, -0.4))
    thrust = place(mod, sk, thrust, 'L', 'palmL', [0.08, 2.03, 0.74])  # the open book thrust out before him as the words fly (where the
    # game looses them: check.py, LOOSES)
    c.key(at - 2, ease='out', **thrust)
    c.key(at + 6, ease='smooth', **thrust)
    c.key(at + 22, ease='smooth', **reading)
    c.key(f, ease='smooth', **r)
    c.layer(_jaw(16, at + 4, size=8.0, beats=7.0))  # the formula read aloud
    c.mark(cry=at - 4, loose=at)
    _planted(c, 0, f)
    return c


def wilbur_hands(sk, mod):
    m, hit = MOVES['wilbur_hands'], MOVES['wilbur_hands']['hit']
    f, (h0, h1) = m['frames'], hit['window']
    b = mod.base(sk, hang=False)
    c = Clip('wilbur_hands', f, base=b)
    r = rest(b)
    holds = float(np.asarray(b['book']).ravel()[0]) > 0.5  # (his first phase: the book in his hand, tucked away first and taken again after)
    c.key(0, **r)
    if holds:
        tuck = place(mod, sk, dict(r, elbowL=(0.9, 0.1, -0.3)), 'L', 'palmL', TUCK)
        c.key(4, ease='smooth', **place(mod, sk, dict(r, elbowL=(0.9, 0.1, -0.3)), 'L', 'palmL', [0.72, 1.4, 0.3]))  # (out past his thigh)
        c.key(8, ease='smooth', **tuck)
        c.key(17, ease='smooth', **dict(tuck, book=(0.0,)))
        r_ = dict(r, book=(0.0,))
    else:
        r_ = r
    drawn = dict(r_, hips=(0.0, -0.1, -0.06), hips_rot=(6, -3, 0), spine=(6, -10, 0), chest=(8, -11, 0), neck=(-22, 4, 0), head=(-26, 6, 0), jaw=(6, 0, 0),
                 elbowL=(0.8, 0.1, -0.5), elbowR=(-0.8, 0.1, -0.5), curlL=(16.0,), curlR=(16.0,), feel=(-0.06, 0.06, 0.04))
    drawn = place(mod, sk, drawn, 'R', 'clawR', [-1.0, 1.25, -0.2])
    drawn = place(mod, sk, drawn, 'L', 'clawL', [0.32, 1.15, 1.0])  # crouched, the right long hand drawn back to his right, the left low before him (the tell)
    c.key(h0 - 16, ease='smooth', **place(mod, sk, dict(r_, elbowL=(0.8, 0.1, -0.5)), 'L', 'clawL', [0.55, 1.35, 0.9]))  # (the left hand brought out before him first)
    c.key(h0 - 10, ease='smooth', **drawn)
    if not holds:  # (2026-12-13, his second phase, carried higher: the right hand brought round before him, wide, not across his chest)
        c.key(h0 - 7, ease='smooth', **place(mod, sk, drawn, 'R', 'clawR', [-0.75, 1.3, 0.85]))
    reach = dict(r_, hips=(0.0, -0.12, 0.12), hips_rot=(8, 0, 0), spine=(4, 0, 0), chest=(8, 0, 0), neck=(-12, 0, 0), head=(-14, 0, 0), jaw=(14, 0, 0),
                 elbowL=(0.7, -0.2, -0.5), elbowR=(-0.7, -0.2, -0.5), curlL=(8.0,), curlR=(8.0,), feel=(0.1, 0.06, 0.06))
    last = None
    for fr in [h0 - 4] + list(range(h0, h1 + 1, 2)):  # the long hands swept out and across before him, where the game seizes
        at = centre(hit, min(max(fr, h0), h1))
        way = at / np.linalg.norm(at[[0, 2]])
        to = np.array([way[0] * 1.42, 1.3, way[2] * 1.42])
        yaw = float(np.degrees(np.arctan2(to[0], to[2])))
        side = np.array([way[2], 0.0, -way[0]]) / np.linalg.norm(way[[0, 2]])  # (to his left across the sweep: each hand on its own side of it)
        turned = dict(reach, hips_rot=(8, yaw * 0.15, 0), spine=(4, yaw * 0.25, 0), chest=(8, yaw * 0.25, 0))  # (his body turned after his hands,
        # above the hips: what hangs from them stays clear of his planted legs)
        keys = place(mod, sk, turned, 'R', 'clawR', to - side * 0.26, lean=0.35, within=0.05)
        keys = place(mod, sk, keys, 'L', 'clawL', to + side * 0.26 + [0.0, 0.04, 0.0], lean=0.2, within=0.05)
        c.key(fr, ease='smooth' if fr < h0 else 'linear', **keys)
        last = keys
        reached = (to, side, way)
    closed = dict(last, hips=(0.0, -0.08, 0.06), jaw=(6, 0, 0), curlL=(40.0,), curlR=(40.0,))  # closed on nothing
    if not holds:  # (2026-12-13, his second phase: the hands left out where they closed, not drawn back into his chest as his hips sink)
        to, side, way = reached
        closed = place(mod, sk, closed, 'R', 'clawR', to - side * 0.3 + way * 0.1, lean=0.35, within=0.05)
        closed = place(mod, sk, closed, 'L', 'clawL', to + side * 0.3 + way * 0.15, lean=0.2, within=0.05)
    c.key(h1 + 12, ease='out', **closed)
    if holds:
        back = place(mod, sk, dict(r_, elbowL=(0.9, 0.1, -0.3)), 'L', 'palmL', TUCK)
        c.key(f - 24, ease='smooth', **back)
        c.key(f - 14, ease='smooth', **dict(back, book=(1.0,)))  # the book taken again
        c.key(f - 6, ease='smooth', **place(mod, sk, dict(r, elbowL=(0.9, 0.1, -0.3)), 'L', 'palmL', [0.72, 1.4, 0.3]))  # (out past his thigh)
    c.key(f, ease='smooth', **r)
    c.layer(stir(f, 0.8, loop=False, f0=0, f1=f, phase=2.0))
    c.mark(hit0=h0, hit1=h1, cry=h0 - 6)
    _planted(c, 0, f)
    return c


def summon(sk, mod):
    m = MOVES['summon']
    f, (e0, e1) = m['frames'], m['effect']['window']
    b = mod.base(sk, hang=False)
    c = Clip('summon', f, base=b)
    r = rest(b)
    c.key(0, **r)
    raised = dict(r, hips=(0.0, 0.04, -0.02), spine=(-4, 0, 0), chest=(-8, 0, 0), neck=(-8, 0, 0), head=(-16, 0, 0), jaw=(16, 0, 0),
                  elbowL=(0.7, -0.3, -0.4), elbowR=(-0.7, -0.3, -0.4), curlR=(0.0,))
    raised = place(mod, sk, raised, 'L', 'palmL', [0.5, 2.6, 0.5])
    raised = place(mod, sk, raised, 'R', 'palmR', [-0.7, 2.5, 0.4])  # the book held high, the other hand raised, the head thrown back
    c.key(e0 - 16, ease='smooth', **dict(raised, jaw=(6, 0, 0)))
    c.key(e0, ease='smooth', **raised)
    c.key(e1 + 16, ease='smooth', **dict(raised, head=(-12, 0, 0), jaw=(12, 0, 0)))
    c.key(f - 14, ease='smooth', **dict(r, neck=(4, 0, 0), head=(4, 0, 0)))
    c.key(f, ease='smooth', **r)
    c.layer(_jaw(e0 - 14, e1 + 22, size=10.0, beats=5.0))  # the hill-chant called
    c.mark(cry=e0 - 6)
    _planted(c, 0, f)
    return c


def wilbur_sabbat(sk, mod):
    m = MOVES['wilbur_sabbat']
    f, at = m['frames'], m['marks']['frame']
    b = mod.base(sk, hang=False)
    c = Clip('wilbur_sabbat', f, base=b)
    r = rest(b)
    c.key(0, **r)
    high = dict(r, hips=(0.0, 0.05, -0.03), spine=(-5, 0, 0), chest=(-10, 0, 0), neck=(-8, 0, 0), head=(-14, 0, 0), jaw=(14, 0, 0),
                elbowL=(0.6, -0.4, -0.3), elbowR=(-0.6, -0.4, -0.3), curlR=(10.0,))
    high = place(mod, sk, high, 'L', 'palmL', [0.6, 2.95, 0.05])
    high = place(mod, sk, high, 'R', 'palmR', [-0.6, 2.95, 0.05])  # both arms raised high with the book: the Aklo for the Sabaoth
    out = place(mod, sk, dict(r, elbowL=(0.6, -0.4, -0.3), elbowR=(-0.6, -0.4, -0.3)), 'L', 'palmL', [1.0, 2.05, 0.2])
    out = place(mod, sk, out, 'R', 'palmR', [-1.0, 2.05, 0.2])  # (raised out at his sides first: clear of his face)
    c.key(at - 32, ease='smooth', **out)
    c.key(at - 22, ease='smooth', **high)
    c.key(at - 4, ease='smooth', **dict(high, head=(-18, 0, 0), jaw=(18, 0, 0)))
    down = dict(r, hips=(0.0, -0.1, 0.04), hips_rot=(8, 0, 0), spine=(8, 0, 0), chest=(12, 0, 0), neck=(6, 0, 0), head=(8, 0, 0), jaw=(8, 0, 0))
    down = place(mod, sk, down, 'L', 'palmL', [0.45, 1.25, 0.7])
    down = place(mod, sk, down, 'R', 'palmR', [-0.45, 1.2, 0.7])
    c.key(at + 2, ease='out', **down)  # brought down as the thunder falls
    c.key(at + 24, ease='smooth', **dict(down, hips=(0.0, -0.05, 0.02)))
    c.key(f, ease='smooth', **r)
    c.layer(_jaw(at - 30, at, size=10.0, beats=6.0))
    c.mark(cry=at - 20)
    _planted(c, 0, f)
    return c


def _clear(mod, sk, keys):
    """His long arms raised out and back, clear of the feelers that lash before him."""
    out = dict(keys, elbowL=(0.8, 0.4, -0.3), elbowR=(-0.8, 0.4, -0.3))
    out = place(mod, sk, out, 'L', 'palmL', [1.05, 2.05, -0.35])
    return place(mod, sk, out, 'R', 'palmR', [-1.05, 2.05, -0.35])


def _fan(deg, spread=4.0, far=2.2, high=1.3, bow=(0.0, 0.0, 0.3)):
    """The ten feelers sent round the bearing `deg` (degrees to his right), fanned a little, each at its own height."""
    out = {}
    for k, name in enumerate(feelers.FEELS):
        a = deg + spread * (k - 4.5)
        out.update(sent(name, bearing(a, far + 0.05 * (k % 3), high + 0.07 * ((k * 3) % 5 - 2)), bow))
    return out


def _lash(mod, sk, r):
    """The lash's two body poses: drawn back to his right (the tell), and swung through to his left, leant 24 cm in; the arms raised
    clear in both (each placed once, so the chain's two clips meet exactly)."""
    drawn = _clear(mod, sk, dict(r, hips=(0.0, -0.04, -0.04), hips_rot=(0, 22, 0), spine=(0, 10, 0), chest=(-4, 10, 0), head=(-4, -12, 0), jaw=(8, 0, 0),
                                 tail=(0.0, 0.0, 0.1)))
    swung = dict(drawn, hips=(0.0, -0.06, 0.24), hips_rot=(0, -10, 0), spine=(0, -6, 0), chest=(-4, -8, 0), head=(-6, 6, 0), jaw=(14, 0, 0))
    return drawn, swung


def _across(name, most):
    """The bearing a feeler is splayed to, `most` degrees either side: each to the side it hangs on (2026-12-12: they were splayed by
    their names' order, the rightmost sent furthest left, through the others and his chest)."""
    x = feelers.joints(name)[-1][0]
    return -most * float(np.clip(x / 0.4, -1.0, 1.0))


def _waves(size, beat, f=0.0):
    return {f'wave_{n}': np.array([size, beat * f, 1.2 if beat == 0.0 else 1.0]) for n in feelers.FEELS}


def _left():
    return dict(**_fan(-66.0, far=2.0, high=1.4, bow=(0.0, 0.1, 0.1)), **_waves(0.06, 0.0))  # (before his left hip, not behind it)


def _swept(c, keys0, keys1, hit, sign):
    """The lash across before him, each frame from just before the window to its end: the body from `keys0` to `keys1`, the feelers
    fanned round the game's own arc, where it strikes."""
    (h0, h1) = hit['window']
    for fr in range(h0 - 3, h1 + 1):
        u = min(1.0, max(0.0, (fr - h0) / (h1 - h0)))
        t = (fr - (h0 - 3)) / (h1 - (h0 - 3))
        body = {k: np.asarray(keys0[k], float) + (np.asarray(keys1[k], float) - np.asarray(keys0[k], float)) * t for k in ('hips', 'hips_rot', 'spine', 'chest', 'head')}
        at = hit['arc'][0] + (hit['arc'][1] - hit['arc'][0]) * u
        way = float(np.clip(at + sign * 8.0, -66.0, 66.0))  # (the fan's outermost never behind his hips: from his belly it would go through his thigh)
        c.key(fr, ease='linear', **dict(keys1, **body, **_fan(way, far=2.25), **_waves(0.05, 0.4, fr)))


def wilbur_feelers(sk, mod):
    m, hit = MOVES['wilbur_feelers'], MOVES['wilbur_feelers']['hit']
    f, (h0, h1) = m['frames'], hit['window']
    b = mod.base(sk, hang=False, stage=1)
    c = Clip('wilbur_feelers', f, base=b)
    r = rest(b)
    drawn, swung = _lash(mod, sk, r)
    back = dict(**_fan(80.0, far=1.3, high=1.45, bow=(0.0, 0.25, 0.1)), **_waves(0.06, 0.0))  # (beside him, before his hip: never back through his legs)
    c.key(0, **r)
    c.key(2, ease='linear', **aimed(back))
    out = dict(r, elbowL=(0.8, 0.2, -0.3), elbowR=(-0.8, 0.2, -0.3))
    out = place(mod, sk, place(mod, sk, out, 'L', 'palmL', [1.1, 1.6, 0.35]), 'R', 'palmR', [-1.1, 1.6, 0.35])
    c.key(11, ease='smooth', **out)  # (the long arms swung out at his sides first, clear of the flung coat)
    c.key(h0 - 10, ease='smooth', **dict(drawn, **back))  # drawn back to his right (the tell)
    _swept(c, drawn, swung, hit, 1.0)  # lashed across before him, far out, where the game strikes
    c.key(f - 5, ease='smooth', **dict(swung, **_left()))  # held out to his left, where the lash back begins (held its last frames, so
    c.key(f, ease='linear', **dict(swung, **_left()))  # the feelers pushed apart settle where wilbur_feelers_2 takes them up: seams.py)
    c.mark(hit0=h0, hit1=h1, cry=h0 - 6)
    _planted(c, 0, f)
    return c


def wilbur_feelers_2(sk, mod):
    m, hit = MOVES['wilbur_feelers_2'], MOVES['wilbur_feelers_2']['hit']
    f, (h0, h1) = m['frames'], hit['window']
    b = mod.base(sk, hang=False, stage=1)
    c = Clip('wilbur_feelers_2', f, base=b)
    r = rest(b)
    drawn, swung = _lash(mod, sk, r)
    start = dict(swung, **_left())
    c.key(0, **start)
    c.key(h0 - 8, ease='smooth', **dict(start, **_fan(-66.0, far=2.0, high=1.4, bow=(0.0, 0.1, 0.1))))  # (drawn back as far out as they were held: never slack, never looped back into him)
    _swept(c, swung, drawn, hit, -1.0)  # and back again
    held = dict(drawn, **_fan(60.0, far=2.1, high=1.45, bow=(0.0, 0.15, 0.1)), **_waves(0.04, 0.0))
    c.key(h1 + 14, ease='out', **held)
    sink = {k: np.array([*v[:6], 0.0]) for k, v in _fan(60.0, far=2.1, high=1.45, bow=(0.0, 0.15, 0.1)).items()}
    sunk = dict(r, head=(-2, 0, 0), **sink)
    mid = {k: (np.asarray(v, float) + np.asarray(sunk[k], float)) / 2 for k, v in held.items() if k in sunk and np.shape(v) == np.shape(sunk[k])}
    mid = place(mod, sk, dict(mid, elbowL=(0.8, 0.2, -0.3)), 'L', 'palmL', [1.1, 1.45, -0.15])  # (the left arm let down wide of his chest, not
    # through it)
    c.key((h1 + 14 + f - 14) // 2, ease='smooth', **mid)
    c.key(f - 14, ease='smooth', **sunk)  # they sink to hang
    c.key(f, ease='smooth', **r)
    c.layer(stir(f, 0.8, loop=False, f0=h1, f1=f, phase=4.0))
    c.mark(hit0=h0, hit1=h1, cry=h0 - 6)
    _planted(c, 0, f)
    return c


def wilbur_bleat(sk, mod):
    m = MOVES['wilbur_bleat']
    f, (s0, s1) = m['frames'], m['sanity']['window']
    b = mod.base(sk, hang=False, stage=1)
    c = Clip('wilbur_bleat', f, base=b)
    r = rest(b)
    c.key(0, **r)
    swell = dict(r, hips=(0.0, -0.04, -0.02), spine=(4, 0, 0), chest=(8, 0, 0), neck=(6, 0, 0), head=(10, 0, 0), jaw=(4, 0, 0), curlL=(50.0,), curlR=(50.0,),
                 feel=(-0.05, 0.1, 0.05), tail=(0.1, 0.0, 0.2))
    throat = sent(feelers.TRUNK, (0.0, 2.2, -1.4), (0.0, 0.25, 0.2))  # the trunk reared up behind him, its throat open over his shoulder
    splay = {}
    for k, name in enumerate(feelers.FEELS):  # the feelers splayed and trembling
        splay.update(sent(name, bearing(_across(name, 70.0), 1.8, 1.0 + 0.12 * (k % 3)), (0.0, 0.05, 0.3)))
    behind = (feelers.TRUNK, (0.0, 1.35, -1.6), (0.0, 0.25, 0.2))
    swell.update(aimed(splay), **sent(*behind, 0.35))  # (the chains keep where they are aimed while they gather: never drawn back through their roots)
    c.key(2, ease='linear', **aimed({**splay, **sent(*behind)}))
    c.key(s0 - 8, ease='smooth', **swell)  # drawn in on itself, the chest swelling
    c.key(s0 - 3, ease='smooth', **sent(*behind, 0.8))  # (the trunk swung up behind him on its way, rising as the roar comes)
    roar = dict(r, hips=(0.0, 0.03, -0.04), spine=(-6, 0, 0), chest=(-14, 0, 0), neck=(-10, 0, 0), head=(-24, 0, 0), jaw=(26, 0, 0), curlL=(0.0,), curlR=(0.0,))
    roar = place(mod, sk, roar, 'L', 'palmL', [1.1, 1.8, -0.1])
    roar = place(mod, sk, roar, 'R', 'palmR', [-1.1, 1.8, -0.1])  # the head thrown back, the mouth wide, the arms flung back
    c.key(s0, ease='smooth', **dict(roar, **sent(feelers.TRUNK, (0.0, 1.8, -1.55), (0.0, 0.25, 0.2)), **splay, **{f'wave_{n}': (0.04, 0.0, 2.0) for n in feelers.NAMES}))
    for k, fr in enumerate(range(s0 + 4, s1 + 1, 4)):
        c.key(fr, ease='smooth', **dict(roar, head=(-24 + 2 * (k % 2), 2 * (-1) ** k, 0), jaw=(24 + 2 * (k % 2), 0, 0), **throat, **splay,
                                         **{f'wave_{n}': (0.05, 1.3 * (k + 1), 2.0) for n in feelers.NAMES}))
    low = sent(feelers.TRUNK, (0.0, 1.6, -1.2), (0.0, 0.25, 0.2), 0.5)
    c.key(s1 + 14, ease='smooth', **dict(swell, jaw=(8, 0, 0), **low))
    c.key(f - 8, ease='smooth', **dict(r, **aimed({**splay, **low})))  # (let go where they are, to hang)
    c.key(f, ease='smooth', **r)
    c.layer(stir(f, 0.6, loop=False, f0=s1, f1=f, phase=6.0))
    c.mark(cry=s0)
    _planted(c, 0, f)
    return c


def _reaching(k, u, far=2.4, lift=0.0):
    """The feelers reaching out before him, each curling in on its own beat (`u`: how far through the draw; `lift`: the least each is
    bowed up, so as they first swing up from their hang no end bone turns back through itself)."""
    out = {}
    for j, name in enumerate(feelers.FEELS):
        a = _across(name, 30.0)
        beat = 0.5 + 0.5 * np.cos(2 * np.pi * (u * 3.0 + 0.13 * j))
        out.update(sent(name, bearing(a, far * (0.7 + 0.3 * beat), 1.1 + 0.1 * (j % 3)), (0.0, max(lift, 0.15 * (1.0 - beat)), 0.25 * (1.0 - beat))))  # (curled out
        # before him, never back into his chest)
        out['wave_' + name] = np.array([0.06, 6.0 * u + j, 1.5])
    return out


def _gathered():
    """Drawn in tight before him, coiled, the tension before they snap out."""
    out = {}
    for j, name in enumerate(feelers.FEELS):
        a = _across(name, 30.0)
        out.update(sent(name, bearing(a, 1.05, 1.05 + 0.08 * (j % 3)), (0.0, 0.1, 0.3)))
        out['wave_' + name] = np.array([0.03, float(j), 1.0])
    out.update(sent(feelers.TRUNK, (0.25, 0.9, -1.0), (0.1, 0.2, 0.0)))
    return out


LIFT = 0.2  # (wilbur_draw: the least the feelers are bowed up as they first swing out)


def wilbur_draw(sk, mod):
    m = MOVES['wilbur_draw']
    f, (p0, p1) = m['frames'], m['pull']['window']
    b = mod.base(sk, hang=False, stage=1)
    c = Clip('wilbur_draw', f, base=b)
    r = rest(b)
    c.key(0, **r)
    braced = dict(r, hips=(0.0, -0.1, -0.06), hips_rot=(-4, 0, 0), spine=(-4, 0, 0), chest=(-6, 0, 0), neck=(-4, 0, 0), head=(-6, 0, 0), jaw=(10, 0, 0))
    braced = _clear(mod, sk, braced)  # the arms thrown wide, braced on his legs
    c.key(2, ease='linear', **aimed(_reaching(0, 0.0, far=1.6, lift=LIFT)))
    c.key(p0 - 6, ease='smooth', **dict(braced, **_reaching(0, 0.0, far=1.6, lift=LIFT)))
    for k, fr in enumerate(range(p0, p1 - 6, 6)):  # reaching far out before him and curling in, again and again
        c.key(fr, ease='smooth', **dict(braced, jaw=(10 + 4 * (k % 2), 0, 0), **_reaching(k, (fr - p0) / (p1 - p0))))
    c.key(f, ease='smooth', **dict(braced, jaw=(6, 0, 0), **_gathered()))  # drawn in tight before him
    c.mark(cry=p0)
    _planted(c, 0, f)
    return c


def wilbur_draw_burst(sk, mod):
    m, hit = MOVES['wilbur_draw_burst'], MOVES['wilbur_draw_burst']['hit']
    f, (h0, h1) = m['frames'], hit['window']
    b = mod.base(sk, hang=False, stage=1)
    c = Clip('wilbur_draw_burst', f, base=b)
    r = rest(b)
    braced = _clear(mod, sk, dict(r, hips=(0.0, -0.1, -0.06), hips_rot=(-4, 0, 0), spine=(-4, 0, 0), chest=(-6, 0, 0), neck=(-4, 0, 0), head=(-6, 0, 0), jaw=(6, 0, 0)))
    start = dict(braced, **_gathered())
    c.key(0, **start)
    c.key(h0 - 5, ease='smooth', **dict(start, hips=(0.0, -0.13, -0.06), jaw=(4, 0, 0)))
    ring = {}
    for j, name in enumerate(feelers.NAMES):  # snapped out all about him at once
        if name == feelers.TRUNK:
            ring.update(sent(name, (0.4, 1.0, -1.7), (0.2, 0.3, 0.0)))
        else:
            ring.update(sent(name, bearing(_across(name, 70.0), 2.1, 0.9 + 0.12 * (j % 3)), (0.0, 0.15, 0.0)))
        ring['wave_' + name] = np.array([0.03, 0.0, 1.0])
    burst = dict(braced, hips=(0.0, -0.02, -0.02), jaw=(22, 0, 0), head=(-14, 0, 0), **ring)
    half = {k: (np.array([*(np.asarray(v[:3]) * [0.92, 1.0, 0.92]), 0.0, 0.0, 0.3, 1.0]) if k.startswith('reach_') else v) for k, v in ring.items()}
    c.key(h0 - 2, ease='smooth', **dict(start, hips=(0.0, -0.08, -0.04), **half))  # (on their way out, each round its own way)
    c.key(h0, ease='out', **burst)
    c.key(h1, ease='linear', **burst)
    c.key(h1 + 16, ease='smooth', **dict(burst, jaw=(8, 0, 0), **{('reach_' + n): np.array([*np.asarray(ring['reach_' + n][:6]), 0.5]) for n in feelers.NAMES}))
    c.key(f - 10, ease='smooth', **dict(r, **aimed(ring)))  # (let go where they are, to hang)
    c.key(f, ease='smooth', **r)
    c.layer(stir(f, 0.7, loop=False, f0=h1, f1=f, phase=8.0))
    c.mark(hit0=h0, hit1=h1, cry=h0)
    _planted(c, 0, f)
    return c


def made():
    return (wilbur_words, wilbur_hands, staged(wilbur_hands), summon, wilbur_sabbat, wilbur_feelers, wilbur_feelers_2, wilbur_bleat, wilbur_draw,
            wilbur_draw_burst)
