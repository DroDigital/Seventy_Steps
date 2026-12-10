"""
The Outsider's blows of the paw (their numbers data/bossMovesFirst.ts; its table docs/CREATURE_REVIEWS.md §4): each on its move's frames,
what strikes inside the game's hit sphere on every frame the simulation opens it (check.py), its feet stepping as the simulation carries
it (biped_gait.stepped). The tale gives it "the rotting outstretched paw" and a stagger ("The Outsider"), and no other weapon. The
rake: the right paw drawn back high at its right and raked across and far round to its left, the body turning after it. The clutch:
both paws outstretched, it staggers forward onto them and they close on what they find. The maul: the right paw, then the left
backhand, then the whole body pitching in after them, paws first (the lurch), each running on from the last without a seam.
"""

from __future__ import annotations

import numpy as np

import biped_gait as gaitkit
from biped_blow import centre, ease, held, place, polar, reachable
from keykit import Clip

from the_outsider_clips import GAME


def carried(b):
    return dict(held(b))


def paw(mod, sk, keys, s, at, lean=0.0, within=0.0, claws=True):
    """`keys` with the `s` paw's claws (or its palm) placed at `at`, its fingers hooked and spread to rake."""
    keys = dict(keys, **{'curl' + s: (26.0,), 'thumb' + s: (20.0,)})
    return place(mod, sk, keys, s, ('claw' if claws else 'palm') + s, at, lean=lean, within=within)


def swipe(c, mod, sk, hit, s, keys_at, start, lead, lean, within=0.25, settle=0.12):
    """The paw from `start` round the hit sphere's arc a frame at a time, `lead` frames before it opens, the body keyed by `keys_at(go)`."""
    h0, h1 = hit['window']
    prev = None
    for fr in range(h0 - lead, h1 + 1):
        go = ease((fr - h0 + lead) / (h1 - h0 + lead))
        if fr < h0:
            target = start + (centre(hit, h0) - start) * ease((fr - h0 + lead + 1) / (lead + 1))
        else:
            target = centre(hit, fr) + (np.array([0.0, hit['height'], 0.0]) - centre(hit, fr)) * settle  # (a little within the sphere, toward the body)
        prev = paw(mod, sk, keys_at(go), s, target, lean=lean, within=within)
        c.key(fr, ease='linear', **prev)
    return prev


def turned(p, deg):
    """`p` turned `deg` degrees about the upright as the trunk turns (a turn to its left carries its left side back): where a hand at its
    side goes as the hips and spine turn."""
    a = np.radians(deg)
    p = np.asarray(p, float)
    return np.array([p[0] * np.cos(a) + p[2] * np.sin(a), p[1], -p[0] * np.sin(a) + p[2] * np.cos(a)])


def outsider_rake(sk, mod):
    m = GAME['moves']['outsider_rake']
    f, hit = m['frames'], m['hit']
    h0, h1 = hit['window']
    b = mod.base(sk, hang=False)
    c = Clip('outsider_rake', f, base=b)
    rest = carried(b)
    c.key(0, **rest)
    start = polar(70, 0.62, 1.5)
    drawn = dict(rest, hips=(0.0, -0.03, -0.02), hips_rot=(0, -14, 0), spine=(0, -12, 0), chest=(-4, -22, 4), neck=(0, 8, 0), head=(-6, 14, -2),
                 wristR=(-20.0, 0.0, 20.0), elbowR=(-0.8, 0.2, -0.4), handL=b['handL'] + [0.04, 0.08, 0.1])
    c.key(h0 - 12, ease='smooth', **paw(mod, sk, drawn, 'R', start))  # drawn back high at its right

    def body(go):
        turn = -14 + 110 * go  # round after the paw, far round to its left
        return dict(rest, hips=(0.0, -0.04, 0.02 * go), hips_rot=(4 * go, turn * 0.35, 0), spine=(3 * go, turn * 0.3, 0), chest=(-4 + 10 * go, turn * 0.35, 4 - 6 * go),
                    neck=(0, 8 - 10 * go, 0), head=(-6, 14 - 20 * go, -2), wristR=(-20.0 + 30.0 * go, 0.0, 20.0 - 40.0 * go),
                    elbowR=(-0.8 + 0.6 * go, 0.2 - 0.6 * go, -0.4 + 0.6 * go), handL=turned(b['handL'] + [0.15 + 0.03 * go, 0.06, 0.02 - 0.04 * go],
                                                                                                     0.95 * max(0.0, turn)))  # (the left
    # carried round with the chest as it turns from it, out at its side: held where it was, the Tripo body's turning hip and
    # chest took it in)
    last = swipe(c, mod, sk, hit, 'R', body, start, 7, lean=0.3)
    held_ = dict(last, curlR=(50,), handL=turned(b['handL'] + [0.1, 0.06, 0.0], 0.95 * 96))
    c.key(h1 + 8, ease='out', **held_)  # carried on round, and held there a moment, the other arm drawn back out of its way
    c.key(h1 + 13, ease='smooth', **paw(mod, sk, held_, 'R', np.asarray(last['handR']) + [-0.04, 0.04, 0.22]))  # (the paw out before it first)
    c.key(h1 + 16, ease='smooth', handL=turned(b['handL'] + [0.22, -0.04, -0.02], 80))  # (the left kept out wide and low as the trunk turns back,
    # clear of the right brought before it)
    c.key(h1 + 18, ease='smooth', handL=turned(b['handL'] + [0.2, -0.02, 0.0], 40))  # (and round the outside of its thigh, not through it)
    back = dict(rest, hips_rot=(2, 20, 0), spine=(2, 16, 0), chest=(2, 20, 0), head=(-6, -4, 0), handL=b['handL'] + [0.12, 0.04, 0.02], curlR=(40,))
    c.key(h1 + 20, ease='smooth', **paw(mod, sk, back, 'R', np.array([-0.14, 1.16, 0.56])))  # (then drawn back before it, clear of the other arm)
    c.key(f - 16, ease='smooth', **dict(rest, hips_rot=(0, 10, 0), chest=(2, 10, 0), handR=b['handR'] + [0.06, 0.08, 0.1]))
    c.key(f, ease='smooth', **rest)
    for a in ('heelL', 'ballL', 'heelR', 'ballR'):
        c.plant(a, 0, f)
    c.mark(hit0=h0, hit1=h1, cry=h0 - 8)
    return c.layer(reachable(mod, sk))


def outsider_clutch(sk, mod):
    m = GAME['moves']['outsider_clutch']
    f, hit = m['frames'], m['hit']
    h0, h1 = hit['window']
    w0, w1 = m['motion']['window']
    b = mod.base(sk, hang=False)
    c = Clip('outsider_clutch', f, base=b)
    rest = carried(b)
    c.key(0, **rest)
    out = dict(rest, hips=(0.0, -0.05, -0.03), hips_rot=(2, 0, 0), chest=(-2, 0, 0), head=(-8, 0, 0), jaw=(10, 0, 0), curlL=(14,), curlR=(14,),
               thumbL=(10,), thumbR=(10,), wristL=(0, 0, -10), wristR=(0, 0, 10), elbowL=(0.8, -0.3, -0.3), elbowR=(-0.8, -0.3, -0.3))
    prev = place(mod, sk, out, 'R', 'palmR', [-0.16, 1.24, 0.42])
    prev = place(mod, sk, prev, 'L', 'palmL', [0.16, 1.24, 0.42])
    c.key(h0 - 14, ease='smooth', **prev)  # both paws outstretched
    at = np.array([0.0, 1.12, 0.62])  # (before it: within the sphere as it crosses from its right to its left)
    for fr in range(h0 - 8, h1 + 1):  # it staggers forward onto them, and they close
        go = ease((fr - h0 + 8) / (h1 - h0 + 8))
        keys = dict(out, hips=(0.0, -0.05 - 0.05 * go, -0.03 + 0.16 * go), hips_rot=(2 + 12 * go, 0, 0), spine=(4 * go, 0, 0), chest=(-2 + 10 * go, 0, 0),
                    head=(-8 - 8 * go, 0, 0), curlL=(14 + 60 * max(0.0, (fr - h0) / (h1 - h0)),), curlR=(14 + 60 * max(0.0, (fr - h0) / (h1 - h0)),))
        target = np.array([0.0, 1.24, 0.42]) + (at - [0.0, 1.24, 0.42]) * ease((fr - h0 + 9) / 9)
        prev = place(mod, sk, keys, 'R', 'palmR', target + [-0.1, 0.0, 0.0], lean=0.2, within=0.3)
        prev = place(mod, sk, prev, 'L', 'palmL', target + [0.1, 0.0, 0.0])
        c.key(fr, ease='linear', **prev)
    c.key(h1 + 10, ease='smooth', **dict(prev, curlL=(80,), curlR=(80,)))  # held closed
    c.key(f - 14, ease='smooth', **dict(rest, hips=(0.0, -0.04, 0.04), handL=b['handL'] + [0.04, 0.1, 0.12], handR=b['handR'] + [-0.04, 0.1, 0.12]))
    c.key(f, ease='smooth', **rest)
    gaitkit.stepped(c, mod, (w0, w1), m['motion']['distance'], 'L', lift=0.07, after=16, roll=18, leave=0.6)
    c.mark(hit0=h0, hit1=h1, cry=h0 - 10)
    return c.layer(reachable(mod, sk))


MAUL_END = dict(hips=(0.0, -0.06, 0.06), hips_rot=(4, 14, 0), spine=(3, 12, 0), chest=(6, 18, -3), neck=(0, -6, 0), head=(-8, -10, 0), jaw=(8, 0, 0))
MAUL2_END = dict(hips=(0.0, -0.08, 0.04), hips_rot=(6, -12, 0), spine=(4, -10, 0), chest=(8, -16, 3), neck=(0, 6, 0), head=(-10, 8, 0), jaw=(10, 0, 0))


def maul_end(mod, sk, b):
    """The maul carried through low at its left: where the backhand takes it up."""
    keys = dict(carried(b), **MAUL_END, wristR=(0.0, 0.0, -20.0), elbowR=(-0.3, -0.8, 0.5), wristL=(-10.0, 0.0, -10.0), elbowL=(0.3, -0.9, -0.2))
    keys = paw(mod, sk, keys, 'R', polar(-60, 0.5, 0.96))
    return paw(mod, sk, keys, 'L', [0.62, 1.3, -0.14])  # the left drawn back far out at its left for the backhand


def maul2_end(mod, sk, b):
    """The backhand carried through low at its right: where the lurch takes it up."""
    keys = dict(carried(b), **MAUL2_END, wristR=(0.0, 0.0, 10.0), elbowR=(-0.8, -0.2, -0.3), wristL=(0.0, 0.0, 20.0), elbowL=(0.3, -0.8, 0.5))
    keys = paw(mod, sk, keys, 'L', polar(70, 0.5, 0.9))
    return paw(mod, sk, keys, 'R', [-0.5, 0.96, 0.26])  # (out before its right side, clear of the turned chest)


def outsider_maul(sk, mod):
    m = GAME['moves']['outsider_maul']
    f, hit = m['frames'], m['hit']
    h0, h1 = hit['window']
    b = mod.base(sk, hang=False)
    c = Clip('outsider_maul', f, base=b)
    rest = carried(b)
    c.key(0, **rest)
    start = polar(112, 0.76, 1.36)
    drawn = dict(rest, hips=(0.0, -0.03, -0.02), hips_rot=(0, -12, 0), spine=(0, -10, 0), chest=(-3, -18, 3), neck=(0, 6, 0), head=(-6, 12, -2),
                 wristR=(-20.0, 0.0, 20.0), elbowR=(0.4, -0.5, -0.77), handL=b['handL'] + [0.04, 0.08, 0.1])
    c.key(6, ease='smooth', elbowR=(0.4, -0.5, -0.77))  # (the elbow turned back and in first, square to the arm's way up and out: never along it)
    c.key(h0 - 12, ease='smooth', **paw(mod, sk, drawn, 'R', start))  # the right paw drawn back high at its right
    end = maul_end(mod, sk, b)

    def body(go):
        return dict(rest, **{k: tuple(np.array(drawn[k], float) + (np.array(MAUL_END[k], float) - np.array(drawn[k], float)) * go) for k in MAUL_END},
                    wristR=(-20.0 + 20.0 * go, 0.0, 20.0 - 40.0 * go), elbowR=tuple(np.array([0.4, -0.5, -0.77]) + (np.array([-0.3, -0.8, 0.5]) - [0.4, -0.5, -0.77]) * go),
                    handL=np.asarray(drawn['handL']) + (np.asarray(end['handL']) - np.asarray(drawn['handL'])) * go, wristL=end['wristL'], elbowL=end['elbowL'])
    swipe(c, mod, sk, hit, 'R', body, start, 7, lean=0.2)
    c.key(f, ease='smooth', **end)
    gaitkit.stepped(c, mod, m['motion']['window'], m['motion']['distance'], 'L', after=min(5, f - m['motion']['window'][1] - 1), roll=12)
    c.mark(hit0=h0, hit1=h1, cry=h0 - 8)
    return c.layer(reachable(mod, sk))


def outsider_maul_2(sk, mod):
    m = GAME['moves']['outsider_maul_2']
    f, hit = m['frames'], m['hit']
    h0, h1 = hit['window']
    b = mod.base(sk, hang=False)
    c = Clip('outsider_maul_2', f, base=b)
    first = maul_end(mod, sk, b)
    c.key(0, **first)
    end = maul2_end(mod, sk, b)
    start = np.array([0.62, 1.3, -0.14])

    def body(go):
        return dict(first, **{k: tuple(np.array(MAUL_END[k], float) + (np.array(MAUL2_END[k], float) - np.array(MAUL_END[k], float)) * go) for k in MAUL_END},
                    wristL=(-10.0 + 10.0 * go, 0.0, -10.0 + 30.0 * go), elbowL=(0.3, -0.9 + 0.1 * go, -0.2 + 0.7 * go),
                    handR=np.asarray(first['handR']) + (np.asarray(end['handR']) - np.asarray(first['handR'])) * go + np.array([-0.12, 0.0, 0.12]) * np.sin(np.pi * go),
                    wristR=end['wristR'], elbowR=end['elbowR'])  # (the right arced out before the chest as it turns to that side, not through it)
    swipe(c, mod, sk, hit, 'L', body, start, 10, lean=0.2)
    c.key(f, ease='smooth', **end)
    gaitkit.stepped(c, mod, m['motion']['window'], m['motion']['distance'], 'R', after=min(5, f - m['motion']['window'][1] - 1), roll=10)
    c.mark(hit0=h0, hit1=h1, cry=h0 - 6)
    return c.layer(reachable(mod, sk))


def outsider_lurch(sk, mod):
    m = GAME['moves']['outsider_lurch']
    f, hit = m['frames'], m['hit']
    h0, h1 = hit['window']
    w0, w1 = m['motion']['window']
    b = mod.base(sk, hang=False)
    c = Clip('outsider_lurch', f, base=b)
    rest = carried(b)
    first = maul2_end(mod, sk, b)
    c.key(0, **first)
    gather = dict(rest, hips=(0.0, -0.1, -0.04), hips_rot=(8, 0, 0), spine=(4, 0, 0), chest=(6, 0, 0), head=(-12, 0, 0), jaw=(12, 0, 0), curlL=(26,), curlR=(26,),
                  wristL=(0, 0, -10), wristR=(0, 0, 10), elbowL=(0.8, -0.3, -0.3), elbowR=(-0.8, -0.3, -0.3))
    prev = place(mod, sk, gather, 'R', 'palmR', [-0.2, 1.2, 0.3])
    prev = place(mod, sk, prev, 'L', 'palmL', [0.2, 1.2, 0.3])
    mid = dict(first, **{k: tuple(np.array(v, float) * 0.5) for k, v in MAUL2_END.items()})
    c.key((w0 - 6) // 2, ease='smooth', **place(mod, sk, mid, 'L', 'palmL', [-0.08, 1.12, 0.48]))  # (the left brought round well out before it)
    c.key(w0 - 6, ease='smooth', **prev)  # gathered, both paws before it
    for fr in range(w0, h1 + 1):  # it pitches in after them, paws first
        go = ease((fr - w0) / (h1 - w0))
        keys = dict(gather, hips=(0.0, -0.1 - 0.08 * go, -0.04 + 0.2 * go), hips_rot=(8 + 10 * go, 0, 0), spine=(4 + 4 * go, 0, 0), chest=(6 + 4 * go, 0, 0),
                    head=(-12 - 30 * go, 0, 0))  # (pitched less, the head lifted more: the Tripo body's face stands forward, onto its arms)
        at = np.array([0.0, 1.2, 0.3]) + (centre(hit, max(fr, h0)) + [0.0, -0.03, -0.24] - [0.0, 1.2, 0.3]) * ease((fr - w0) / max(1, h0 - w0))
        prev = place(mod, sk, keys, 'R', 'palmR', at + [-0.12, 0.0, 0.0], lean=0.25, within=0.3)
        prev = place(mod, sk, prev, 'L', 'palmL', at + [0.12, 0.0, 0.0])
        c.key(fr, ease='linear', **prev)
    c.key(h1 + 8, ease='out', **dict(prev, curlL=(60,), curlR=(60,), head=(-40, 0, 0), handL=np.asarray(prev['handL']) + [0.06, -0.12, 0.04],
                                     handR=np.asarray(prev['handR']) + [-0.06, -0.12, 0.04]))  # (the paws let fall and the face lifted off them)
    c.key(h1 + 16, ease='smooth', **dict(prev, curlL=(60,), curlR=(60,), handL=b['handL'] + [0.08, 0.1, 0.26], handR=b['handR'] + [-0.08, 0.1, 0.26]))  # (the
    # paws let down out before it while it is still pitched, not drawn back past the rising face)
    c.key(f - 16, ease='smooth', **dict(rest, hips=(0.0, -0.05, 0.04), chest=(6, 0, 0), handL=b['handL'] + [0.04, 0.1, 0.12], handR=b['handR'] + [-0.04, 0.1, 0.12]))
    c.key(f, ease='smooth', **rest)
    gaitkit.stepped(c, mod, (w0, w1), m['motion']['distance'], 'R', lift=0.08, after=18, roll=20, leave=0.5)
    c.mark(hit0=h0, hit1=h1, cry=w0 - 4)
    return c.layer(reachable(mod, sk))


def blows():
    return (outsider_rake, outsider_clutch, outsider_maul, outsider_maul_2, outsider_lurch)
