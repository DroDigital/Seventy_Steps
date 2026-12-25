"""
The Black Man's hands (their numbers data/bossMovesFirst.ts; his table docs/CREATURE_REVIEWS.md §6): each on its move's frames, what
strikes inside the game's hit sphere on every frame the simulation opens it (check.py). The draw: he points, silent ("a dark open
doorway on the right, to which the black man silently pointed"), the right arm straight out at the investigator and held while they are
drawn; lowered as his hands come up for the choke. The choke and the seize: "seized and choked by the waiting black man": both long
hands at the throat, lifting, after a short step (the choke) or a long one (the seize). The strike: his long right arm swept across,
the back of the hand leading (what a tall man's arm plainly can, §3). The stride: long, even strides as the simulation carries him, the
long hands coming up before him as he arrives.
"""

from __future__ import annotations

import numpy as np

import biped_gait as gaitkit
from biped_blow import centre, ease, held, place, polar, reachable
from keykit import Clip

from black_man_clips import GAME, pointing


def carried(b):
    return dict(held(b), f2R=(0.0, 0.0, 0.0))


def within(hit, fr, pull):
    at = centre(hit, fr)
    return at + (np.array([0.0, hit['height'], 0.0]) - at) * pull


def blackman_draw(sk, mod):
    m = GAME['moves']['blackman_draw']
    f = m['frames']
    p0, p1 = m['pull']['window']
    b = mod.base(sk, hang=False)
    c = Clip('blackman_draw', f, base=b)
    rest = carried(b)
    c.key(0, **rest)
    c.key(p0 - 12, ease='smooth', **pointing(mod, sk, b, rest, [-0.36, 1.3, 0.36]))
    point = pointing(mod, sk, b, rest, [-0.16, 1.46, 0.72])
    c.key(p0, ease='out', **point)  # the arm straight out at them
    c.key(p1 - 16, ease='smooth', **point)  # held while they are drawn
    c.key(f - 2, ease='smooth', **dict(rest, handL=b['handL'] + [0.02, 0.1, 0.1], handR=b['handR'] + [-0.02, 0.1, 0.1]))  # lowered, the hands coming up
    c.key(f, ease='smooth', **rest)
    for a in ('heelL', 'ballL', 'heelR', 'ballR'):
        c.plant(a, 0, f)
    c.mark(cry=p0 - 4)
    return c.layer(reachable(mod, sk))


def throttle(name, lead):
    """The choke or the seize: both long hands up and open, then in at the throat as he steps in, lifting; held; let go."""
    def make(sk, mod):
        m = GAME['moves'][name]
        f, hit = m['frames'], m['hit']
        h0, h1 = hit['window']
        w0, w1 = m['motion']['window']
        b = mod.base(sk, hang=False)
        c = Clip(name, f, base=b)
        rest = carried(b)
        c.key(0, **rest)
        open_ = dict(rest, hips=(0.0, -0.03, 0.0), chest=(3, 0, 0), head=(-2, 0, 0), curlL=(8,), curlR=(8,), thumbL=(4,), thumbR=(4,),
                     elbowL=(0.9, -0.3, -0.2), elbowR=(-0.9, -0.3, -0.2))
        prev = place(mod, sk, open_, 'R', 'palmR', [-0.3, 1.22, 0.34])
        prev = place(mod, sk, prev, 'L', 'palmL', [0.3, 1.22, 0.34])  # both long hands up and open before him
        c.key(h0 - 12, ease='smooth', **prev)
        throat = within(hit, h1, 0.0) * [0.0, 1.0, 1.0] + [0.0, 0.0, -0.1]
        for fr in range(h0 - 6, h1 + 2):
            go = ease((fr - h0 + 6) / (h1 - h0 + 7))
            close = max(0.0, (fr - h0) / max(1, h1 - h0))
            keys = dict(rest, hips=(0.0, -0.03 - 0.01 * go, 0.12 * go),  # (kept low: the Tripo body's legs are 2 cm shorter)
                        hips_rot=(2 * go, 0, 0), chest=(3 + 3 * go, 0, 0), head=(-2, 0, 0),
                        curlL=(8 + 50 * close,), curlR=(8 + 50 * close,), thumbL=(4 + 30 * close,), thumbR=(4 + 30 * close,),
                        elbowL=(0.9, -0.3, -0.2), elbowR=(-0.9, -0.3, -0.2))
            near = ease((fr - h0 + 6) / 6)
            at = throat * near + np.array([0.0, 1.22, 0.34]) * (1 - near)
            spread = 0.3 - 0.2 * near
            prev = place(mod, sk, keys, 'R', 'palmR', at + [-spread, 0.0, 0.0], lean=0.2, within=0.3)
            prev = place(mod, sk, prev, 'L', 'palmL', at + [spread, 0.0, 0.0])
            c.key(fr, ease='linear', **prev)
        lift = dict(prev, chest=(0, 0, 0))  # (the hips not raised: the shorter legs lifted the heels off the ground)
        lift = place(mod, sk, lift, 'R', 'palmR', throat + [-0.1, 0.14, 0.0])
        lift = place(mod, sk, lift, 'L', 'palmL', throat + [0.1, 0.14, 0.0])
        c.key(h1 + 12, ease='smooth', **lift)  # lifting by the throat
        c.key(h1 + 24, ease='smooth', **lift)
        c.key(f - 14, ease='smooth', **dict(rest, handL=b['handL'] + [0.02, 0.08, 0.08], handR=b['handR'] + [-0.02, 0.08, 0.08]))
        c.key(f, ease='smooth', **rest)
        gaitkit.stepped(c, mod, (w0, w1), m['motion']['distance'], 'R', lift=0.08, after=14, roll=lead)
        c.mark(hit0=h0, hit1=h1, cry=h0 - 8)
        return c.layer(reachable(mod, sk))
    return make


def blackman_strike(sk, mod):
    m = GAME['moves']['blackman_strike']
    f, hit = m['frames'], m['hit']
    h0, h1 = hit['window']
    b = mod.base(sk, hang=False)
    c = Clip('blackman_strike', f, base=b)
    rest = carried(b)
    c.key(0, **rest)
    start = polar(110, 0.7, 1.32)
    drawn = dict(rest, hips=(0.0, -0.06, 0.0), hips_rot=(0, -3, 0), spine=(0, -8, 0), chest=(-2, -16, 2), head=(0, 10, 0), elbowR=(-0.8, 0.3, -0.4), handL=b['handL'] + [0.06, 0.04, 0.04])
    c.key(h0 - 12, ease='smooth', **place(mod, sk, drawn, 'R', 'backR', start))  # the long arm drawn back out at his right

    def body(go):
        turn = -10 + 60 * go
        return dict(rest, hips=(0.0, -0.06, 0.03 * go), hips_rot=(2 * go, turn * 0.3, 0), spine=(2 * go, turn * 0.3, 0), chest=(-2 + 5 * go, turn * 0.4, 2 - 4 * go),
                    head=(0, 10 - 16 * go, 0), elbowR=(-0.8 + 0.6 * go, 0.3 - 0.6 * go, -0.4 + 0.6 * go), handL=b['handL'] + [0.06 + 0.02 * go, 0.04, 0.04 - 0.1 * go])
    lead = 7
    prev = None
    for fr in range(h0 - lead, h1 + 1):
        go = ease((fr - h0 + lead) / (h1 - h0 + lead))
        target = start + (within(hit, h0, 0.25) - start) * ease((fr - h0 + lead + 1) / (lead + 1)) if fr < h0 else within(hit, fr, 0.25)
        prev = place(mod, sk, body(go), 'R', 'backR', target, lean=0.3, within=0.3)
        c.key(fr, ease='linear', **prev)
    c.key(h1 + 8, ease='out', **dict(prev, handL=b['handL'] + [0.08, 0.04, -0.08]))  # carried on across, held (the left hand
    # out from the robe as the hips sink and turn, 2026-12-10)
    back = place(mod, sk, dict(rest, hips=(0.0, -0.04, 0.0), hips_rot=(0, 10, 0), chest=(1, 14, 0), elbowR=(-0.8, -0.2, 0.4)), 'R', 'palmR', [0.0, 1.12, 0.56])
    c.key(h1 + 18, ease='smooth', **back)  # brought back round before him, the arm well out from his body
    c.key(f - 14, ease='smooth', **dict(rest, hips=(0.0, -0.03, 0.0), hips_rot=(0, 4, 0), chest=(1, 6, 0), handR=b['handR'] + [0.02, 0.08, 0.22],
                                       handL=b['handL'] + [0.04, 0.02, 0.0]))
    c.key(f, ease='smooth', **rest)
    for a in ('heelL', 'ballL', 'heelR', 'ballR'):
        c.plant(a, 0, f)
    c.mark(hit0=h0, hit1=h1, cry=h0 - 8)
    return c.layer(reachable(mod, sk))


def blackman_stride(sk, mod):
    """Long strides as the simulation carries him: the walk's feet keyed over the carry, the long hands coming up before him."""
    m = GAME['moves']['blackman_stride']
    f, hit = m['frames'], m['hit']
    h0, h1 = hit['window']
    w0, w1 = m['motion']['window']
    b = mod.base(sk, hang=False)
    c = Clip('blackman_stride', f, base=b)
    rest = carried(b)
    c.key(0, **rest)
    lean = dict(rest, hips=(0.0, -0.04, 0.02), hips_rot=(4, 0, 0), chest=(4, 0, 0), head=(-4, 0, 0), curlL=(10,), curlR=(10,),
                elbowL=(0.9, -0.3, -0.2), elbowR=(-0.9, -0.3, -0.2))
    reach = place(mod, sk, lean, 'R', 'palmR', [-0.2, 1.18, 0.6])
    reach = place(mod, sk, reach, 'L', 'palmL', [0.2, 1.18, 0.6])
    c.key(w0 - 4, ease='smooth', **dict(rest, hips=(0.0, -0.04, 0.0), chest=(3, 0, 0), handL=b['handL'] + [0.04, 0.02, 0.03],
                                          handR=b['handR'] + [-0.04, 0.02, 0.03]))  # (the hands out from the robe as the hips sink)
    c.key(h0 - 2, ease='smooth', **reach)  # the long hands up before him as he comes
    c.key(h1, ease='linear', **reach)
    c.key(h1 + 14, ease='smooth', **dict(rest, hips=(0.0, -0.02, 0.0), handL=b['handL'] + [0.02, 0.08, 0.08], handR=b['handR'] + [-0.02, 0.08, 0.08]))
    c.key(f, ease='smooth', **rest)
    gaitkit.stepped(c, mod, (w0, w1), m['motion']['distance'], 'R', lift=0.1, after=16, leave=0.1)
    c.mark(hit0=h0, hit1=h1, cry=w0)
    return c.layer(reachable(mod, sk))


def blows():
    return (blackman_draw, throttle('blackman_choke', 10), throttle('blackman_seize', 16), blackman_strike, blackman_stride)
