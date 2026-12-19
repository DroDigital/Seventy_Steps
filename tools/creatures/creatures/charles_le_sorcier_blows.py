"""
Charles le Sorcier's blows of the hand (their numbers data/bossMovesFirst.ts; his table docs/CREATURE_REVIEWS.md §3): each on its move's
frames, what strikes inside the game's hit sphere on every frame the simulation opens it (check.py), his feet stepping as the simulation
carries him (biped_gait.stepped). Both are the tale's ("The Alchemist"). The splash: "he drew from his tunic a phial of colourless liquid
which he threw in the face of his father's slayer", then "leapt backward into the black wood": the right hand goes into the tunic at
his breast and comes out closed on the phial, is drawn back by his right ear and dashed at the face at arm's length; then both legs,
a leap backward, the arms flung out for balance, landing crouched. The poison: Robert, "seized ... and forced poison down his throat"
(by his own account): both long hands reach and close at the throat, and the right, the phial in it, is carried up to the mouth.
"""

from __future__ import annotations

import numpy as np

import biped_gait as gaitkit
from biped_blow import centre, ease, held, place, reachable
from keykit import Clip

from charles_le_sorcier_clips import GAME


def carried(b):
    return dict(held(b))


def closed(keys, s):
    """`keys` with the `s` hand closed about a phial."""
    return dict(keys, **{'curl' + s: (70.0,), 'thumb' + s: (44.0,)})


def drawn(mod, sk, rest, s='R'):
    """The hand gone into the tunic at the breast: where a phial is drawn from."""
    keys = dict(rest, chest=(2, 6, 0), head=(4, 4, 0), **{'wrist' + s: (-20.0, 0.0, -30.0), 'elbow' + s: (-0.9, -0.3, 0.3)})  # (the elbow out and forward: the forearm lies across before the breast, not through his side)
    return place(mod, sk, closed(keys, s), s, 'palm' + s, [-0.17, 1.17, 0.24])  # (at the right breast, clear of the beard that hangs before it)


def charles_splash(sk, mod):
    m = GAME['moves']['charles_splash']
    f, hit = m['frames'], m['hit']
    h0, h1 = hit['window']
    w0, w1 = m['motion']['window']
    b = mod.base(sk, hang=False)
    c = Clip('charles_splash', f, base=b)
    fl, fr_ = np.asarray(b['footL']), np.asarray(b['footR'])
    rest = carried(b)
    legs = dict(footL=fl, footR=fr_, kneeL=b['kneeL'], kneeR=b['kneeR'])  # (keyed from the first frame: the leap keys them later)
    c.key(0, **rest, **legs)
    c.key(9, ease='smooth', **drawn(mod, sk, rest))  # into the tunic for a phial
    c.key(13, ease='smooth', **drawn(mod, sk, dict(rest, chest=(4, 4, 0))))
    back = closed(dict(rest, hips=(0.0, -0.03, -0.04), hips_rot=(0, -10, 0), spine=(0, -8, 0), chest=(-4, -16, 2), neck=(0, 8, 0), head=(-6, 14, -2),
                       wristR=(-30.0, 0.0, 20.0), elbowR=(-0.8, -0.2, -0.5), handL=b['handL'] + [0.04, 0.12, 0.12], curlL=(50,)), 'R')
    c.key(17, ease='smooth', **place(mod, sk, dict(back, chest=(-2, -8, 1), head=(-3, 7, -1)), 'R', 'phial', [-0.3, 1.36, 0.2]))  # out before his right shoulder
    prev = place(mod, sk, back, 'R', 'phial', [-0.38, 1.58, -0.1])  # drawn back by his right ear (out from it: a folded arm turns over)
    c.key(h0 - 9, ease='smooth', **prev)
    for fr in range(h0 - 8, h1 + 1):  # dashed: the trunk unwinds after the hand, flung out at the face at arm's length, the knees bending for the leap
        go = ease((fr - h0 + 8) / (h1 - h0 + 8))
        keys = closed(dict(rest, hips=(0.0, -0.04 - 0.05 * go, -0.04 + 0.1 * go), hips_rot=(4 * go, -10 + 18 * go, 0), spine=(3 * go, -8 + 14 * go, 0),
                           chest=(-4 + 10 * go, -16 + 26 * go, 2 - 4 * go), neck=(0, 8 - 10 * go, 0), head=(-6 - 2 * go, 14 - 18 * go, -2),
                           wristR=(-30.0 + 50.0 * go, 0.0, 20.0 - 20.0 * go), elbowR=(-0.8 + 0.3 * go, -0.2 - 0.4 * go, -0.5 + 0.6 * go),
                           handL=b['handL'] + [0.04 - 0.02 * go, 0.12, 0.12], curlL=(50,)), 'R')
        if fr < h0:
            target = np.array([-0.38, 1.58, -0.1]) + (centre(hit, h0) + [0.0, 0.0, -0.3] - [-0.38, 1.58, -0.1]) * ease((fr - h0 + 9) / 9)
        else:
            target = centre(hit, fr) + [0.0, 0.0, -0.3]  # (at arm's length, never locked straight)
        prev = place(mod, sk, keys, 'R', 'phial', target, lean=0.12, within=0.3)
        c.key(fr, ease='linear', **prev)
    # and as it strikes he leaps backward off both legs, up and back, the arms flung out, the phial let go; landing crouched; then up again
    crouch = dict(rest, hips=(0.0, -0.14, 0.04), hips_rot=(10, 0, 0), spine=(6, 0, 0), chest=(8, 0, 0), head=(-14, 0, 0),
                  handL=b['handL'] + [0.08, 0.1, 0.1], handR=b['handR'] + [-0.08, 0.1, 0.1], curlR=(30,), thumbR=(14,))
    flight = dict(rest, hips=(0.0, 0.12, 0.0), hips_rot=(-8, 0, 0), spine=(-4, 0, 0), chest=(-6, 0, 0), head=(4, 0, 0),
                  handL=b['handL'] + [0.24, 0.3, -0.04], handR=b['handR'] + [-0.24, 0.3, -0.04], curlL=(20,), curlR=(20,), wristL=(0, 0, 20), wristR=(0, 0, -20),
                  footL=fl + [0.0, 0.14, 0.12], footR=fr_ + [0.0, 0.16, 0.1], kneeL=(0.15, -0.2, 1.0), kneeR=(-0.15, -0.2, 1.0))
    c.key(w0, ease='linear', **legs)  # (the feet on the ground until he leaves it)
    arms = ('handL', 'handR', 'wristL', 'wristR', 'elbowL', 'elbowR', 'curlL', 'curlR', 'thumbL', 'thumbR')
    c.key(w0 + 7, ease='out', **{k: v for k, v in flight.items() if k not in arms})
    c.key(w0 + 7, ease='smooth', **{k: v for k, v in flight.items() if k in arms})  # (the arm, flung out at its full length, eased back: from there a
    # sudden start turned the forearm 75 degrees in a frame, past what the player takes)
    land = dict(crouch, hips=(0.0, -0.16, -0.02), chest=(12, 0, 0), handL=b['handL'] + [0.14, 0.14, 0.06], handR=b['handR'] + [-0.14, 0.14, 0.06],
                footL=fl, footR=fr_)
    c.key(w1, ease='in', **land)
    c.key(w1 + 12, ease='smooth', **dict(land, hips=(0.0, -0.06, 0.0), chest=(6, 0, 0)))
    c.key(f, ease='smooth', **rest)
    for a in ('heelL', 'ballL', 'heelR', 'ballR'):  # (in the air while the simulation carries him back: both feet leave and land together)
        c.plant(a, 0, w0)
        c.plant(a, w1, f)
    c.mark(hit0=h0, hit1=h1, cry=h0 - 6)
    return c.layer(reachable(mod, sk))


THROAT = np.array([0.0, 1.22, 0.62])  # where a throat is before him, as the poison seizes it


def charles_poison(sk, mod):
    m = GAME['moves']['charles_poison']
    f, hit = m['frames'], m['hit']
    h0, h1 = hit['window']
    w0, w1 = m['motion']['window']
    b = mod.base(sk, hang=False)
    c = Clip('charles_poison', f, base=b)
    rest = carried(b)
    c.key(0, **rest)
    c.key(12, ease='smooth', **drawn(mod, sk, rest))  # the phial drawn from his tunic first
    wide = dict(rest, hips=(0.0, -0.06, -0.04), hips_rot=(4, 0, 0), spine=(2, 0, 0), chest=(4, 0, 0), head=(-10, 0, 0), curlL=(10,), thumbL=(6,),
                wristL=(10, 0, -10), wristR=(10, 0, 10), elbowL=(0.9, -0.2, -0.3), elbowR=(-0.9, -0.2, -0.3))
    prev = place(mod, sk, closed(wide, 'R'), 'R', 'palmR', [-0.3, 1.3, 0.3])
    prev = place(mod, sk, prev, 'L', 'palmL', [0.3, 1.3, 0.3])  # both hands up and open before him, the right closed on the phial
    c.key(h0 - 9, ease='smooth', **prev)
    for fr in range(h0 - 6, h1 + 2):  # the seize: he lurches in and both hands close at the throat as the sphere crosses before him
        go = ease((fr - h0 + 6) / (h1 - h0 + 7))
        keys = dict(rest, hips=(0.0, -0.06 - 0.04 * go, -0.04 + 0.18 * go), hips_rot=(4 + 4 * go, 0, 0), spine=(2 + 2 * go, 0, 0), chest=(4 + 2 * go, 0, 0),
                    head=(-10 - 8 * go, 0, 0),  # (bowed no further: his own face stays above and behind his hands) curlL=(10 + 60 * max(0.0, (fr - h0) / max(1, h1 - h0)),), thumbL=(6 + 30 * go,), curlR=(70,), thumbR=(44,),
                    wristL=(10, 0, -10), wristR=(10, 0, 10), elbowL=(0.9, -0.2, -0.3), elbowR=(-0.9, -0.2, -0.3))
        near = ease((fr - h0 + 6) / 6)
        at = THROAT + (np.array([0.0, 1.3, 0.3]) - THROAT) * (1 - near)  # (the throat before him: both paws within the sphere as it crosses)
        spread = 0.3 - 0.18 * near  # (the hands come in from wide apart, and close a hand's breadth apart, neither through the other)
        prev = place(mod, sk, keys, 'R', 'palmR', at + [-spread, 0.0, 0.0], lean=0.2, within=0.3)
        prev = place(mod, sk, prev, 'L', 'palmL', at + [spread, 0.0, 0.0])
        c.key(fr, ease='linear', **prev)
    held_ = dict(prev)
    c.key(h1 + 8, ease='smooth', **held_)  # held at the throat
    up = dict(held_, hips=(0.0, -0.08, 0.06), hips_rot=(4, 0, 0), spine=(0, 0, 0), chest=(-2, 0, 0), neck=(-4, 0, 0), head=(-18, 0, 0),
              wristR=(-20, 0, 10), elbowR=(-0.4, -0.9, -0.1))
    up = place(mod, sk, up, 'L', 'palmL', THROAT + [0.12, 0.0, 0.0])  # (the left keeps its hold)
    mouth = place(mod, sk, up, 'R', 'palmR', THROAT + [-0.1, 0.2, 0.04])  # he draws himself up from it to pour, the elbow under the phial
    c.key(h1 + 18, ease='smooth', **mouth)  # the right carries the phial up to the mouth, and tips it
    c.key(h1 + 26, ease='smooth', **dict(mouth, wristR=(-40, 0, 20)))
    c.key(f - 14, ease='smooth', **dict(rest, hips=(0.0, -0.03, 0.04), handL=b['handL'] + [0.04, 0.1, 0.1], handR=b['handR'] + [-0.04, 0.1, 0.1]))
    c.key(f, ease='smooth', **rest)
    gaitkit.stepped(c, mod, (w0, w1), m['motion']['distance'], 'R', lift=0.08, after=14, roll=14)
    c.mark(hit0=h0, hit1=h1, cry=h0 - 8)
    return c.layer(reachable(mod, sk))


def blows():
    return (charles_splash, charles_poison)
