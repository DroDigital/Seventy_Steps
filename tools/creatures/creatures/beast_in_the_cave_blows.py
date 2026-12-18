"""
The Beast in the Cave's blows (docs/creature_models/beast_in_the_cave.md; data/foeMovesLesser.ts), each on its move's frames, what
strikes held inside the game's hit sphere on every frame the simulation opens it (check.py). The tale gives it no blow but the spring
("the creature ... sprang"), and hands that "were not prehensile": so nothing it does grasps. The chop: the head tilted sharply to its
left, then darted low and the teeth snapped shut. The pin: the left arm opened from the ribs and swept round, the crook of the elbow
catching across the chest. The stumble: the right hand slapped low across the ground (`cave_stumble`), the left brushed back rising
(`cave_stumble_2`), and the right shoulder dropped through a fall (`cave_stumble_3`). The echo: risen on two feet for two steps, then
both palms brought down flat on the stone. The voice: a drawn breath, the jaw working on nothing, and a broken human note. All of it
invented to fit (the sheet lists it).
"""

from __future__ import annotations

import numpy as np

import biped_gait as gaitkit
from biped_blow import centre, place, point
from keykit import Clip

from beast_in_the_cave_clips import FEET, GAME, rest

MOVES = GAME['moves']


def _short(hit, fr, back):
    """The game's hit sphere's middle on frame `fr`, brought `back` metres toward it across the ground."""
    at = centre(hit, fr)
    return at - at * [1.0, 0.0, 1.0] * (back / max(np.linalg.norm(at * [1.0, 0.0, 1.0]), 1e-6))


def _bring(mod, sk, keys, anchor, target, most=0.4, rounds=4):
    """`keys` with the hips carried (up to `most` metres from where the keys had them) so that `anchor` comes to `target`: the whole
    body thrown at a point, the feet left where they stand."""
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


def cave_chop(sk, mod):
    """The chop: the head tilted sharply to its left (the tell), the lips drawn off the teeth; then the head darted low across before
    it, the trunk thrown after it, and the jaw snapped shut on the last frame; drawn back."""
    m, hit = MOVES['cave_chop'], MOVES['cave_chop']['hit']
    f, (h0, h1) = m['frames'], hit['window']
    b = mod.base(sk, hang=False)
    c = Clip('cave_chop', f, base=b)
    r = rest(b)
    c.key(0, **r)
    tilt = dict(r, hips_rot=(8, 10, 0), chest=(4, 8, 0), neck=(0, 10, 0), head=(-6, 14, -26), jaw=(4, 0, 0),
                handL=np.array([0.46, 0.72, 0.3]), handR=np.array([-0.42, 0.72, 0.28]))
    c.key(h0 - 9, ease='smooth', **tilt)
    c.key(h0 - 3, ease='smooth', **dict(tilt, head=(-4, 16, -28), jaw=(18, 0, 0)))  # held, the mouth opening
    for fr in range(h0, h1 + 1):
        p = (fr - h0) / max(1, h1 - h0)
        keys = dict(r, hips=(0.0, -0.18, 0.12), hips_rot=(34, 14 - 26 * p, 0), spine=(8, 4 - 8 * p, 0), chest=(8, 6 - 12 * p, 0),
                    neck=(12, 8 - 14 * p, 0), head=(4, 10 - 20 * p, -16 + 16 * p), jaw=(20 - 18 * p, 0, 0),
                    handL=np.array([0.5, 0.5, 0.5]), handR=np.array([-0.46, 0.5, 0.46]))
        keys = _bring(mod, sk, keys, 'mouth', _short(hit, fr, 0.14), most=0.32)
        c.key(fr, ease='in' if fr == h0 else 'linear', **keys)
        last = keys
    c.key(h1 + 6, ease='out', **dict(last, jaw=(0, 0, 0)))  # snapped shut
    c.key(f, ease='smooth', **r)
    gaitkit.stepped(c, mod, m['motion']['window'], m['motion']['distance'], 'L', after=12)
    c.mark(hit0=h0, hit1=h1)
    return c


def cave_pin(sk, mod):
    """The pin: the left arm opened away from the ribs, high and wide, the hand flat (the tell, with a breath), then swept round across
    before it at the height of a man's chest, the crook of the elbow leading, and held there drawn in against its own chest, as a
    thing that cannot grip holds; let go."""
    m, hit = MOVES['cave_pin'], MOVES['cave_pin']['hit']
    f, (h0, h1) = m['frames'], hit['window']
    b = mod.base(sk, hang=False)
    c = Clip('cave_pin', f, base=b)
    r = rest(b)
    c.key(0, **r)
    open_ = dict(r, hips_rot=(2, 18, 0), spine=(0, 6, 0), chest=(-4, 16, -2), clavL=(0, -6, 8), handL=np.array([0.78, 1.18, 0.0]),
                 elbowL=(0.4, 0.8, -0.4), curlL=(-6.0,), handR=r['handR'] + [-0.04, 0.06, 0.0])
    c.key(h0 - 16, ease='smooth', **open_)
    c.key(h0 - 6, ease='smooth', **dict(open_, chest=(-6, 20, -2)))  # held open: the tell
    prev = open_
    for fr in range(h0, h1 + 1):
        p = (fr - h0) / max(1, h1 - h0)
        keys = dict(r, hips=(0.0, -0.04, 0.06), hips_rot=(8, 18 - 30 * p, 0), spine=(2, 6 - 10 * p, 0), chest=(4, 18 - 34 * p, 2),
                    clavL=(0, 6 * p, 0), elbowL=(0.4, 0.8, -0.4), curlL=(0.0,), handR=r['handR'] + [-0.04, 0.06, 0.0])
        prev = place(mod, sk, keys, 'L', 'foreL', _short(hit, fr, 0.1), lean=0.2, within=0.25)
        c.key(fr, ease='in' if fr == h0 else 'linear', **prev)
    hold = dict(prev, chest=(4, -12, 2), handL=np.array([0.06, 0.92, 0.66]), elbowL=(0.6, 0.2, -0.6))
    c.key(h1 + 10, ease='out', **hold)  # drawn in against its chest, the hand still open
    c.key(h1 + 24, ease='smooth', **dict(hold, hips=(0.0, -0.03, 0.02)))
    c.key(f, ease='smooth', **r)
    gaitkit.stepped(c, mod, m['motion']['window'], m['motion']['distance'], 'L', after=10)
    c.mark(hit0=h0, hit1=h1)
    return c


def _stumble_end(b):
    """Where the slap leaves it: bent low over to its left, the right hand flat past the ground, the left drawn back to brush."""
    r = rest(b)
    return dict(r, hips=(0.0, -0.14, 0.08), hips_rot=(22, 14, 0), spine=(6, 6, 0), chest=(6, 10, 0), neck=(-6, 0, 0), head=(-8, 0, 0),
                handR=np.array([0.3, 0.42, 0.6]), elbowR=(-0.6, 0.2, -0.6), handL=np.array([0.5, 0.82, -0.12]), elbowL=(0.8, 0.2, -0.4))


def cave_stumble(sk, mod):
    """The slap: thrown forward off the left foot, the right arm swung down and round from its right, the open hand slapping across
    low before it through the dust."""
    m, hit = MOVES['cave_stumble'], MOVES['cave_stumble']['hit']
    f, (h0, h1) = m['frames'], hit['window']
    b = mod.base(sk, hang=False)
    c = Clip('cave_stumble', f, base=b)
    r = rest(b)
    c.key(0, **r)
    wind = dict(r, hips=(0.0, -0.06, 0.0), hips_rot=(10, -16, 0), chest=(4, -16, 0), handR=np.array([-0.66, 0.96, -0.18]),
                elbowR=(-0.8, 0.2, -0.4), curlR=(-6.0,), handL=r['handL'] + [0.04, 0.04, 0.06])
    c.key(h0 - 8, ease='smooth', **wind)
    prev = wind
    for fr in range(h0, h1 + 1):
        p = (fr - h0) / max(1, h1 - h0)
        keys = dict(r, hips=(0.0, -0.14, 0.08), hips_rot=(22, -12 + 26 * p, 0), spine=(6, -4 + 10 * p, 0), chest=(6, -10 + 20 * p, 0),
                    neck=(-6, 0, 0), head=(-8, 0, 0), elbowR=(-0.6, 0.2, -0.6), wristR=(-10, 0, 0), curlR=(0.0,),
                    handL=np.array([0.52, 0.8, 0.18]))
        prev = place(mod, sk, keys, 'R', 'palmR', _short(hit, fr, 0.12), lean=0.2, within=0.25)
        c.key(fr, ease='in' if fr == h0 else 'linear', **prev)
    c.key(f, ease='out', **_stumble_end(b))
    gaitkit.stepped(c, mod, m['motion']['window'], m['motion']['distance'], 'L', after=6)
    c.mark(hit0=h0, hit1=h1)
    return c


def _brush_end(b):
    """Where the brush leaves it: risen, turned to its right, the left arm thrown across and up, the right drawn back over its hip."""
    r = rest(b)
    return dict(r, hips=(0.0, -0.06, 0.06), hips_rot=(10, -22, 0), spine=(2, -10, 0), chest=(0, -26, 0),
                handL=np.array([-0.5, 0.8, 0.7]), elbowL=(0.6, 0.4, -0.4), handR=np.array([-0.4, 0.8, 0.24]), elbowR=(-0.8, 0.2, -0.4))


def cave_stumble_2(sk, mod):
    """The brush: from low on its left, the left arm swept back across and up before it, rising, the forearm leading, the hand open."""
    m, hit = MOVES['cave_stumble_2'], MOVES['cave_stumble_2']['hit']
    f, (h0, h1) = m['frames'], hit['window']
    b = mod.base(sk, hang=False)
    c = Clip('cave_stumble_2', f, base=b)
    start = _stumble_end(b)
    c.key(0, **start)
    c.key(h0 - 5, ease='smooth', **dict(start, handL=np.array([0.62, 0.7, 0.06]), hips_rot=(20, 10, 0), chest=(6, 10, 0)))
    for fr in range(h0, h1 + 1):
        p = (fr - h0) / max(1, h1 - h0)
        keys = dict(start, hips=(0.0, -0.1 + 0.04 * p, 0.08), hips_rot=(18 - 8 * p, 10 - 32 * p, 0), spine=(4, 4 - 14 * p, 0),
                    chest=(4 - 4 * p, 10 - 36 * p, 0), elbowL=(0.6, 0.4, -0.4), curlL=(0.0,),
                    handR=np.array([0.2, 0.46, 0.62]) + [-0.5 * p, 0.3 * p, -0.3 * p])
        keys = place(mod, sk, dict(keys, neck=(-12, 0, 0), head=(-6, 0, 0)), 'L', 'foreL', _short(hit, fr, -0.04), lean=0.15, within=0.25)
        c.key(fr, ease='in' if fr == h0 else 'linear', **keys)
    c.key(f, ease='out', **_brush_end(b))
    gaitkit.stepped(c, mod, m['motion']['window'], m['motion']['distance'], 'R', after=6)
    c.mark(hit0=h0, hit1=h1)
    return c


def cave_stumble_3(sk, mod):
    """The fall: gathered high on its toes, the right shoulder drawn up (the tell, long), then thrown down and forward through it, the
    whole weight dropped behind the right shoulder; it rolls up again off its hands, which push flat."""
    m, hit = MOVES['cave_stumble_3'], MOVES['cave_stumble_3']['hit']
    f, (h0, h1) = m['frames'], hit['window']
    b = mod.base(sk, hang=False)
    c = Clip('cave_stumble_3', f, base=b)
    r = rest(b)
    start = _brush_end(b)
    c.key(0, **start)
    gather = dict(r, hips=(0.0, 0.03, -0.04), hips_rot=(-4, -6, 8), spine=(-2, -2, 4), chest=(-4, -8, 8), clavR=(0, 0, 10),
                  handL=np.array([-0.1, 0.7, 0.68]), elbowL=(0.8, 0.2, -0.4), handR=np.array([-0.46, 1.22, -0.12]), elbowR=(-0.8, 0.4, -0.2))
    c.key(h0 - 18, ease='smooth', **gather)
    c.key(h0 - 6, ease='smooth', **dict(gather, hips=(0.0, 0.05, -0.06), clavR=(0, 0, 14)))  # drawn up: the tell
    for fr in range(h0, h1 + 1):
        p = (fr - h0) / max(1, h1 - h0)
        keys = dict(r, hips=(0.0, -0.3, 0.3), hips_rot=(40, -4 + 8 * p, -14), spine=(10, 0, -6), chest=(12, -4, -10), clavR=(0, 0, -8),
                    neck=(-16, 0, 0), head=(-14, 0, 0), handL=np.array([0.46, 0.36, 0.72]), elbowL=(0.8, 0.2, -0.4),
                    handR=np.array([-0.4, 0.5, 0.7]), elbowR=(-0.8, 0.2, -0.4))
        keys = _bring(mod, sk, keys, 'shoulderR', _short(hit, fr, 0.34), most=0.45)
        c.key(fr, ease='in' if fr == h0 else 'linear', **keys)
        last = keys
    c.key(h1 + 8, ease='out', **dict(last, hips=np.asarray(last['hips']) + [0.0, -0.04, 0.0], curlL=(-10.0,), curlR=(-10.0,)))  # pushed off its palms
    c.key(h1 + 24, ease='smooth', **dict(r, hips=(0.0, -0.08, 0.06), hips_rot=(14, 0, 0), chest=(6, 0, 0)))
    c.key(f, ease='smooth', **r)
    gaitkit.stepped(c, mod, m['motion']['window'], m['motion']['distance'], 'R', after=12, leave=0.7)
    c.mark(hit0=h0, hit1=h1)
    return c


def cave_echo(sk, mod):
    """The echo: it rises upright on two feet, as a man, and takes two short steps in its place (the tell); then drops forward onto
    both open palms on the stone before it, hard, the shock rung out on the game's frame; it crouches back."""
    m = MOVES['cave_echo']
    at = m['wave']['frame']
    b = mod.base(sk, hang=False)
    c = Clip('cave_echo', m['frames'], base=b)
    r = rest(b)
    c.key(0, **r)
    up = dict(r, hips=(0.0, -0.04, -0.02), hips_rot=(-6, 0, 0), spine=(-4, 0, 0), chest=(-6, 0, 0), neck=(4, 0, 0), head=(2, 0, 0),
              handL=np.array([0.4, 1.66, 0.14]), handR=np.array([-0.4, 1.66, 0.14]), elbowL=(0.8, 0.0, 0.2), elbowR=(-0.8, 0.0, 0.2),
              curlL=(-10.0,), curlR=(-10.0,))
    c.key(14, ease='smooth', **up)
    footL, footR = np.asarray(r['footL'], float), np.asarray(r['footR'], float)
    c.key(20, ease='smooth', **dict(up, footL=footL + [0.0, 0.12, 0.04], hips=(0.02, -0.04, -0.02)))  # the first step
    c.key(26, ease='smooth', **dict(up, hips=(0.0, -0.04, -0.02)))
    c.key(32, ease='smooth', **dict(up, footR=footR + [0.0, 0.12, 0.04], hips=(-0.02, -0.04, -0.02)))  # the second
    c.key(38, ease='smooth', **dict(up, hips=(0.0, -0.04, -0.03)))
    c.key(at - 12, ease='smooth', **dict(up, hips=(0.0, -0.04, -0.04), hips_rot=(-8, 0, 0), handL=np.array([0.42, 1.74, 0.08]),
                                          handR=np.array([-0.42, 1.74, 0.08])))
    c.key(at - 5, ease='in', **dict(up, hips=(0.0, -0.1, 0.04), hips_rot=(16, 0, 0), handL=np.array([0.3, 1.0, 0.56]),
                                     handR=np.array([-0.3, 1.0, 0.56]), elbowL=(0.8, 0.0, -0.4), elbowR=(-0.8, 0.0, -0.4)))
    down = dict(r, hips=(0.0, -0.38, 0.12), hips_rot=(40, 0, 0), spine=(10, 0, 0), chest=(10, 0, 0), neck=(-18, 0, 0), head=(-14, 0, 0),
                handL=np.array([0.22, 0.08, 0.62]), handR=np.array([-0.22, 0.08, 0.62]), elbowL=(0.8, 0.0, -0.4), elbowR=(-0.8, 0.0, -0.4),
                wristL=(-30, 0, 0), wristR=(-30, 0, 0), curlL=(-10.0,), curlR=(-10.0,))
    c.key(at, ease='linear', **down)
    c.key(at + 12, ease='smooth', **dict(down, hips=(0.0, -0.34, 0.1)))
    c.key(at + 30, ease='smooth', **dict(r, hips=(0.0, -0.1, 0.04), hips_rot=(14, 0, 0), chest=(4, 0, 0)))
    c.key(m['frames'], ease='smooth', **r)
    for a, lift in (('L', 14), ('R', 26)):  # each foot down but for its step, 12 frames from the key before it
        for part in ('heel', 'ball'):
            c.plant(part + a, 0, lift)
            c.plant(part + a, lift + 12, m['frames'])
    c.mark(cast=at, cry=20)
    return c


def cave_voice(sk, mod):
    """The voice: a long drawn breath, the head lifted, the jaw working on nothing (the tell); then the cry, the mouth wide and the head
    thrown forward, faltering; it sinks back to listen."""
    m = MOVES['cave_voice']
    s0, s1 = m['sanity']['window']
    b = mod.base(sk, hang=False)
    c = Clip('cave_voice', m['frames'], base=b)
    r = rest(b)
    c.key(0, **r)
    breath = dict(r, hips=(0.0, 0.0, -0.02), hips_rot=(-2, 0, 0), spine=(-4, 0, 0), chest=(-10, 0, 0), neck=(-8, 0, 0), head=(-14, 0, 4),
                  clavL=(0, 0, -6), clavR=(0, 0, 6), jaw=(2, 0, 0))
    c.key(26, ease='smooth', **breath)
    for k, fr in enumerate(range(32, s0 - 4, 6)):  # the jaw working, silently
        c.key(fr, ease='smooth', **dict(breath, jaw=(12.0 if k % 2 == 0 else 3.0, 0, 0), head=(-14, 0, 4 + (2 if k % 2 else -2))))
    c.key(s0 - 4, ease='smooth', **dict(breath, jaw=(4, 0, 0)))
    cry = dict(r, hips=(0.0, -0.04, 0.04), hips_rot=(8, 0, 0), spine=(4, 0, 0), chest=(6, 0, 0), neck=(8, 0, 0), head=(-6, 0, 0),
               jaw=(26, 0, 0), handL=r['handL'] + [0.08, 0.06, 0.0], handR=r['handR'] + [-0.08, 0.06, 0.0], curlL=(-8.0,), curlR=(-8.0,))
    c.key(s0, ease='out', **cry)
    c.key(s0 + 7, ease='smooth', **dict(cry, jaw=(18, 0, 0), head=(-4, 4, 2)))  # it falters
    c.key(s0 + 12, ease='smooth', **dict(cry, jaw=(24, 0, 0), head=(-6, -3, -2)))
    c.key(s1, ease='smooth', **dict(cry, jaw=(14, 0, 0)))
    c.key(s1 + 14, ease='smooth', **dict(r, jaw=(4, 0, 0)))
    c.key(m['frames'], ease='smooth', **r)
    for a in FEET:
        c.plant(a, 0, m['frames'])
    c.mark(cry=s0)
    return c


def made():
    return (cave_chop, cave_pin, cave_stumble, cave_stumble_2, cave_stumble_3, cave_echo, cave_voice)
