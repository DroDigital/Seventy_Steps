"""
The Innsmouth man's blows (docs/creature_models/innsmouth_hybrid.md; data/foeMovesLesser.ts), each on its move's frames, what strikes held
inside the game's hit sphere on every frame the simulation opens it (check.py). The tale gives the hands, "large and heavily veined", the
fingers' "tendency to curl closely into the huge palm"; the hunt, "lanterns bobbing in the darkness"; the night at the Gilman House, "a
firm knock came at my outer door ... with growing insistence ... Instantly the outside knocking became a violent battering"; and the
voices, "croaking and jabbering in some hateful guttural patois". So: the cuff, the huge hand swung across with the fingers curled in;
the seize, both hands closing on the prey; two knocks of the fist, then the whole weight thrown in at the left shoulder; the lantern
swung back and flung underhand; the jabber. How each is staged is invented to fit those words (the sheet lists it).
"""

from __future__ import annotations

import numpy as np

import biped_gait as gaitkit
from biped_blow import centre, held, place, point, polar
from keykit import Clip

from innsmouth_hybrid_clips import GAME

MOVES = GAME['moves']


def rest(b):
    return {k: np.asarray(v, float) for k, v in dict(held(b), lantern=(0, 0, 0)).items()}


def _carried(mod, sk, keys, anchor, target):
    """`keys` with the hips moved so that `anchor` is on `target` (the body carried whole from its planted feet: its hands with it)."""
    miss = np.asarray(target, float) - point(mod, sk, keys, anchor)
    out = dict(keys)
    for n in ('hips', 'handL', 'handR'):
        out[n] = np.asarray(keys[n], float) + miss
    return out


def hybrid_cuff(sk, mod):
    """The cuff: the right hand drawn back to its right (the tell), then swung across before it, the short fingers curled into the palm."""
    m, hit = MOVES['hybrid_cuff'], MOVES['hybrid_cuff']['hit']
    f, (h0, h1) = m['frames'], hit['window']
    b = mod.base(sk, hang=False)
    c = Clip('hybrid_cuff', f, base=b)
    r = rest(b)
    c.key(0, **r)
    drawn = dict(r, hips_rot=(0, -8, 0), chest=(-2, -18, 2), head=(-2, 10, 0), jaw=(6, 0, 0), handR=np.array([-0.62, 1.3, -0.12]), elbowR=(-0.8, 0.2, -0.6),
                 curlR=(80.0,), thumbR=(30.0,), lantern=(0, 0, 10))
    c.key(h0 - 6, ease='smooth', **drawn)
    for fr in range(h0, h1 + 1):  # the knuckles go round with the sphere
        p = (fr - h0) / max(1, h1 - h0)
        keys = dict(r, hips=(0.0, -0.02, 0.04), hips_rot=(4, -8 + 28 * p, 0), chest=(4, -16 + 44 * p, -2), head=(-4, 8 - 16 * p, 0), jaw=(10, 0, 0),
                    elbowR=(-0.7, -0.2, -0.5), curlR=(80.0,), thumbR=(30.0,), lantern=(0, 0, 10 - 20 * p))
        keys = place(mod, sk, keys, 'R', 'knuckleR', centre(hit, fr), lean=0.15, within=0.2)
        c.key(fr, ease='in' if fr == h0 else 'linear', **keys)
        last = keys
    c.key(h1 + 8, ease='out', **dict(last, handR=np.asarray(last['handR']) + [0.06, -0.12, -0.06]))
    c.key(f, ease='smooth', **r)
    gaitkit.stepped(c, mod, m['motion']['window'], m['motion']['distance'], 'R', after=10)
    c.mark(hit0=h0, hit1=h1)
    return c


def hybrid_seize(sk, mod):
    """The seize: both large hands raised and opened (the tell), then closed on the prey from either side and held."""
    m, hit = MOVES['hybrid_seize'], MOVES['hybrid_seize']['hit']
    f, (h0, h1) = m['frames'], hit['window']
    b = mod.base(sk, hang=False)
    c = Clip('hybrid_seize', f, base=b)
    r = rest(b)
    c.key(0, **r)
    up = dict(r, hips=(0.0, 0.0, -0.03), hips_rot=(-2, 0, 0), chest=(-6, 0, 0), head=(-8, 0, 0), jaw=(14, 0, 0), handL=np.array([0.5, 1.5, 0.22]),
              handR=np.array([-0.5, 1.5, 0.22]), elbowL=(0.7, -0.5, -0.4), elbowR=(-0.7, -0.5, -0.4), curlL=(30.0,), curlR=(0.0,), thumbR=(0.0,), lantern=(-20, 0, 0))
    c.key(18, ease='smooth', **up)
    c.key(h0 - 6, ease='smooth', **dict(up, handL=np.array([0.54, 1.54, 0.2]), handR=np.array([-0.54, 1.54, 0.2])))  # held: the tell
    for fr in range(h0, h1 + 1):
        p = (fr - h0) / max(1, h1 - h0)
        a = hit['arc'][0] + (hit['arc'][1] - hit['arc'][0]) * p
        keys = dict(r, hips=(0.0, -0.06, 0.08), hips_rot=(10, 0, 0), spine=(4, 0, 0), chest=(6, 0, 0), neck=(-6, 0, 0), head=(-8, 0, 0), jaw=(16, 0, 0),
                    elbowL=(0.9, 0.1, -0.4), elbowR=(-0.9, 0.1, -0.4), curlL=(30.0,), curlR=(20.0 + 40 * p,), lantern=(10, 0, 0))
        keys = place(mod, sk, keys, 'R', 'palmR', polar(max(a, 8.0), hit['reach'], hit['height']), lean=0.12, within=0.25)
        keys = place(mod, sk, keys, 'L', 'palmL', polar(min(a, -8.0), hit['reach'], hit['height']), lean=0.12, within=0.25)
        c.key(fr, ease='in' if fr == h0 else 'linear', **keys)
        last = keys
    c.key(h1 + 16, ease='smooth', **dict(last, handL=np.array([0.24, 1.12, 0.46]), handR=np.array([-0.24, 1.12, 0.46]), curlR=(70.0,), jaw=(20, 0, 0)))  # held fast
    c.key(f, ease='smooth', **r)
    gaitkit.stepped(c, mod, m['motion']['window'], m['motion']['distance'], 'R', after=10)
    c.mark(hit0=h0, hit1=h1)
    return c


def _cocked(b):
    """The fist cocked at the shoulder: where a knock begins its blow, and where the first leaves it for the second."""
    r = rest(b)
    return dict(r, hips_rot=(2, -4, 0), chest=(0, -8, 0), head=(-4, 4, 0), jaw=(8, 0, 0), handR=np.array([-0.52, 1.3, -0.14]), elbowR=(-0.8, -0.2, -0.6),
                curlR=(80.0,), thumbR=(30.0,), lantern=(0, 0, 6))


def _knock(name, begins_cocked):
    def make(sk, mod):
        """A knock: the fist cocked (the tell) and driven straight at the prey, as at a door; then cocked again for the next."""
        m, hit = MOVES[name], MOVES[name]['hit']
        f, (h0, h1) = m['frames'], hit['window']
        b = mod.base(sk, hang=False)
        c = Clip(name, f, base=b)
        r = rest(b)
        c.key(0, **(_cocked(b) if begins_cocked else r))
        c.key(h0 - 7, ease='smooth', **dict(_cocked(b), handR=np.array([-0.54, 1.34, -0.2])))
        for fr in range(h0, h1 + 1):
            keys = dict(r, hips=(0.0, -0.02, 0.06), hips_rot=(4, 6, 0), chest=(4, 10, 0), head=(-6, -4, 0), jaw=(10, 0, 0), elbowR=(-0.8, -0.3, -0.5),
                        curlR=(80.0,), thumbR=(30.0,), lantern=(-6, 0, 0))
            keys = place(mod, sk, keys, 'R', 'knuckleR', centre(hit, fr), lean=0.15, within=0.2)
            c.key(fr, ease='smooth' if fr == h0 else 'linear', **keys)
        c.key(h1 + 3, ease='smooth', **dict(_cocked(b), handR=np.array([-0.64, 1.16, 0.22]), elbowR=(-0.9, -0.3, -0.3)))  # drawn back wide of the face
        c.key(f, ease='smooth', **_cocked(b))
        gaitkit.stepped(c, mod, m['motion']['window'], m['motion']['distance'], 'R', after=min(6, f - m['motion']['window'][1] - 1))
        c.mark(hit0=h0, hit1=h1)
        return c
    make.__name__ = name
    return make


def hybrid_batter(sk, mod):
    """The battering: from the knock the left shoulder dropped and turned to the prey (the tell), and its whole weight thrown in at it."""
    m, hit = MOVES['hybrid_batter'], MOVES['hybrid_batter']['hit']
    f, (h0, h1) = m['frames'], hit['window']
    b = mod.base(sk, hang=False)
    c = Clip('hybrid_batter', f, base=b)
    r = rest(b)
    c.key(0, **_cocked(b))
    low = dict(r, hips=(0.0, -0.08, -0.04), hips_rot=(10, -30, 0), spine=(6, -10, 0), chest=(8, -14, -6), neck=(-6, 10, 0), head=(-8, 16, 0), jaw=(12, 0, 0),
               handL=np.array([0.16, 1.14, 0.46]), handR=np.array([-0.5, 1.02, -0.22]), elbowL=(0.8, -0.2, -0.4), elbowR=(-0.8, 0.0, -0.4),
               curlR=(80.0,), thumbR=(30.0,), lantern=(10, 0, 0))
    c.key(h0 - 8, ease='smooth', **low)
    for fr in range(h0, h1 + 1):  # the shoulder carried into the sphere
        keys = dict(low, hips=(0.0, -0.06, 0.1), hips_rot=(16, -36, 0), spine=(8, -10, 0), chest=(10, -14, -8), lantern=(-14, 0, 0))
        keys = _carried(mod, sk, keys, 'shoulderL', centre(hit, fr) + [0.0, -0.12, -0.56])  # (the shoulder low: the hips carried on, not up off its feet)
        c.key(fr, ease='in' if fr == h0 else 'linear', **keys)
        last = keys
    c.key(h1 + 12, ease='out', **dict(last, hips=np.asarray(last['hips']) + [0.0, -0.02, -0.08]))
    c.key(f, ease='smooth', **r)
    gaitkit.stepped(c, mod, m['motion']['window'], m['motion']['distance'], 'L', after=12)
    c.mark(hit0=h0, hit1=h1)
    return c


def hybrid_lantern(sk, mod):
    """The lantern swung back (the tell) and flung underhand at the prey: it leaves the left hand where the game looses its bolt."""
    m = MOVES['hybrid_lantern']
    f, at = m['frames'], m['volley']['frame']
    b = mod.base(sk, hang=False)
    c = Clip('hybrid_lantern', f, base=b)
    r = rest(b)
    c.key(0, **r)
    back = dict(r, hips_rot=(4, 14, 0), chest=(4, 16, 0), head=(-4, -12, 0), jaw=(8, 0, 0), handL=np.array([0.36, 0.86, -0.34]), elbowL=(0.8, 0.2, -0.5),
                lantern=(-30, 0, 0))
    c.key(at - 22, ease='smooth', **back)
    c.key(at - 10, ease='smooth', **dict(back, handL=np.array([0.38, 0.9, -0.4]), lantern=(-40, 0, 0)))  # held back: the tell
    c.key(at - 5, ease='smooth', **dict(back, hips_rot=(6, 4, 0), chest=(4, 4, 0), handL=np.array([0.5, 0.94, 0.08]), lantern=(-10, 0, 0)))  # swung through, wide of the leg
    out = dict(r, hips=(0.0, -0.04, 0.06), hips_rot=(8, -6, 0), chest=(6, -8, 0), head=(-6, 4, 0), jaw=(12, 0, 0), elbowL=(0.8, -0.3, -0.5), lantern=(36, 0, 0))
    out = place(mod, sk, out, 'L', 'palmL', (0.0, GAME['aim'], GAME['radius'] + 0.3), lean=0.2, within=0.1)  # (systems/projectiles.ts launch)
    c.key(at, ease='linear', **out)
    c.key(at + 8, ease='out', **dict(out, handL=np.asarray(out['handL']) + [0.04, 0.08, 0.02], lantern=(30, 0, 0)))
    c.key(f, ease='smooth', **r)
    c.key(at - 1, morph_stowed=(0.0,))
    c.key(at, ease='linear', morph_stowed=(1.0,))  # it has left the hand: the one in the hand put away (the shot is the lantern now)
    c.key(f, ease='linear', morph_stowed=(1.0,))
    c.mark(loose=at)
    return c


def hybrid_jabber(sk, mod):
    """The jabber: the head thrust at the prey, the long lip working, croaking and jabbering (the game takes the mind)."""
    m = MOVES['hybrid_jabber']
    w0, w1 = m['sanity']['window']
    b = mod.base(sk, hang=False)
    c = Clip('hybrid_jabber', m['frames'], base=b)
    r = rest(b)
    c.key(0, **r)
    out = dict(r, hips=(0.0, -0.02, 0.03), hips_rot=(4, 0, 0), chest=(6, 0, 0), neck=(-8, 0, 0), head=(-10, 0, 0), handR=np.array([-0.34, 1.02, 0.36]),
               curlR=(40.0,), lantern=(4, 0, 0))
    c.key(w0 - 12, ease='smooth', **dict(out, jaw=(8, 0, 0)))
    for i, fr in enumerate(range(w0 - 6, w1 + 1, 3)):  # the jaw worked fast and unevenly, the head jerked with it
        c.key(fr, ease='smooth', **dict(out, jaw=(10 + 12 * ((i * 7) % 3) / 2, 0, 0), head=(-10 + 3 * (-1) ** i, 2 * ((i * 5) % 3 - 1), 0)))
    c.key(w1 + 12, ease='smooth', **dict(out, jaw=(6, 0, 0), head=(-6, 0, 0)))
    c.key(m['frames'], ease='smooth', **r)
    c.mark(cry=w0)
    return c


def made():
    return (hybrid_cuff, hybrid_seize, _knock('hybrid_knock', False), _knock('hybrid_knock_2', True), hybrid_batter, hybrid_lantern, hybrid_jabber)
