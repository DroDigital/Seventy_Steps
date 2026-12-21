"""
The Man of Leng's blows from afar (docs/creature_models/man_of_leng.md; data/foeMovesLesser.ts). The javelin: the moon's "scattered
spears and javelins"; it throws the spear it carries, flat, and draws another from behind its back. Held overhand the spear lies
through the fist with its shorter head forward (it has a leaf at each end): the arm drawn back high behind the right shoulder, the
torch held out before it at what it aims for (the tell: the draw, held), then the arm driven forward and down past the head and the
spear let go where the game looses its bolt (the spear is shrunk away on that frame: the game draws it flying); then the hand reaches
back over the shoulder, and the new spear grows out of the fist there, hidden behind the turban, and is swung up over into the carry.
The brand: the torch swung back low behind the left hip and lobbed underhand, let go where the game looses its bolt (the game draws it
burning where it lands); then another drawn from the robe's sash at the left hip, brought up before the wide mouth and breathed alight.
The tale stages neither: invented to fit.
"""

from __future__ import annotations

import numpy as np

from keykit import Clip

from man_of_leng_clips import FEET, GAME, rest
from man_of_leng_hold import hold, kept, rides

MOVES = GAME['moves']


def _leaves(m):
    """Where the game looses a bolt from (check.py: 0.3 m before its capsule at its aim's height, unless the move says)."""
    return np.array([0.0, GAME.get('aim') or GAME['height'] * 0.6, GAME['radius'] + 0.3])


def _spear(mod, sk, keys, palm, way, room=0.1):
    """`keys` with the right palm at `palm` (or as near as an easy wrist wants it) and the spear's longer head turned toward `way`."""
    return hold(mod, sk, keys, 'R', 'palmR', palm, 'spear', way, room=room, cost=0.0015, near=np.asarray(keys.get('wristR'), float))


def _torch(mod, sk, keys, at, way, anchor='palmL', room=0.1):
    """`keys` with the torch's `anchor` at `at` (or as near as an easy wrist wants it), its head turned toward `way`."""
    return hold(mod, sk, keys, 'L', anchor, at, 'torch', way, room=room, cost=0.0015, near=np.asarray(keys.get('wristL'), float))


def leng_javelin(sk, mod):
    m = MOVES['leng_javelin']
    f, at = m['frames'], m['volley']['frame']
    b = mod.base(sk, hang=False)
    c = Clip('leng_javelin', f, base=b)
    r = rest(b)
    c.key(0, **r)
    aim = dict(r, elbowL=(0.8, -0.2, -0.5))
    out = np.array([0.06, -0.08, 0.44])  # the torch held out before it at what it throws at, riding the trunk
    rising = _spear(mod, sk, dict(aim, hips=(0.0, -0.02, -0.02), hips_rot=(-2, -14, 0), chest=(-2, -16, 0), head=(0, 14, 0), elbowR=(-0.9, 0.3, -0.1)),
                    (-0.42, 1.66, 0.1), (0.1, 0.6, 1.0))  # (the hand kept out from its shoulder: an arm folded shut flips)
    rising = rides(mod, sk, rising, 'L', out)
    c.key(12, ease='smooth', **rising)
    drawn = _spear(mod, sk, dict(aim, hips=(0.0, -0.05, -0.06), hips_rot=(-4, -24, 0), spine=(-2, -6, 0), chest=(-4, -26, 0), head=(-2, 24, 0),
                                 jaw=(8, 0, 0), elbowR=(-0.9, 0.4, 0.2), wristR=rising['wristR']), (-0.34, 1.84, -0.26), (0.1, 0.05, 1.0))
    drawn = rides(mod, sk, drawn, 'L', out)
    c.key(26, ease='smooth', **drawn)  # drawn back high behind the shoulder, and held
    c.key(at - 9, ease='smooth', **rides(mod, sk, _spear(mod, sk, dict(drawn, hips=(0.0, -0.06, -0.08), hips_rot=(-5, -27, 0), chest=(-5, -29, 0), wristR=drawn['wristR']),
                                           (-0.36, 1.86, -0.3), (0.1, 0.05, 1.0)), 'L', out + [0.0, 0.0, 0.02]))
    over = _spear(mod, sk, dict(aim, hips=(0.0, -0.06, 0.02), hips_rot=(4, -8, 0), spine=(2, -2, 0), chest=(6, -6, 0), head=(-4, 8, 0), jaw=(20, 0, 0),
                                elbowR=(-0.9, 0.2, -0.2), wristR=drawn['wristR']), (-0.24, 1.78, 0.14), (0.0, -0.2, 1.0))
    over = rides(mod, sk, over, 'L', (0.12, -0.2, 0.3))
    c.key(at - 5, ease='smooth', **over)  # the arm driven forward over the shoulder
    thrown = dict(aim, hips=(0.0, -0.09, 0.08), hips_rot=(10, 12, 0), spine=(5, 4, 0), chest=(10, 14, 0), head=(-8, -10, 0), jaw=(26, 0, 0),
                  elbowR=(-0.8, 0.0, -0.6), wristR=over['wristR'], curlR=(40.0,), thumbR=(20.0,))
    thrown = hold(mod, sk, thrown, 'R', 'palmR', _leaves(m) + [-0.04, 0.02, -0.02], 'spear', (0.0, 0.35, 1.0), cost=0.0015, near=over['wristR'])
    thrown = rides(mod, sk, thrown, 'L', (0.2, -0.32, 0.08))  # (the shaft still laid along the throw as it leaves: never swung up through him)
    c.key(at - 2, ease='in', scale_spear=(0.0,))  # (the scale alone: gone as the arm drives, before the forearm's turn would swing the
    # shaft down through him: held across the fist, a spear turns with the forearm; the game draws it flying from the release)
    c.key(at, ease='in', **dict(thrown, scale_spear=(0.0,)))  # let go where the game looses it
    after = dict(thrown, hips=(0.0, -0.1, 0.1), hips_rot=(14, 20, 0), chest=(12, 22, 0), head=(-6, -16, 0), jaw=(14, 0, 0),
                 handR=np.array([0.12, 1.02, 0.46]), curlR=(30.0,), scale_spear=(0.0,))
    c.key(at + 6, ease='out', **after)  # carried on down across it
    up = dict(r, hips=(0.0, -0.05, 0.03), hips_rot=(6, 4, 0), chest=(4, 4, 0), head=(-2, -2, 0), handL=np.asarray(r['handL']) + [0.02, 0.0, 0.04],
              handR=np.array([-0.36, 1.56, 0.34]), elbowR=(-0.6, -0.7, 0.0), wristR=(0.0, 0.0, 10.0), curlR=(55.0,), scale_spear=(0.0,))
    c.key(at + 12, ease='cr', **up)  # the empty hand swung up before the shoulder (not through the chest, nor by the joint: it flips)
    lifted = _spear(mod, sk, dict(r, hips=(0.0, -0.03, 0.0), hips_rot=(2, -2, 0), chest=(0, -4, 0), head=(2, 8, 0), elbowR=(-0.7, 0.0, 0.7),
                                  curlR=(70.0,), handL=np.asarray(r['handL']) + [0.02, 0.0, 0.06], scale_spear=(0.0,)), (-0.38, 1.92, 0.04), (-0.1, 1.0, 0.1))
    c.key(at + 18, ease='cr', **lifted)  # and raised over it, closing on nothing ...
    c.key(at + 20, ease='linear', scale_spear=(0.0,))  # ... where another spear grows upright in the fist
    c.key(at + 25, ease='smooth', **dict(lifted, hips=(0.0, -0.02, 0.0), head=(0, 4, 0), scale_spear=(1.0,)))
    front = _spear(mod, sk, dict(r, hips_rot=(0, -2, 0), chest=(0, -2, 0), elbowR=(-0.6, -0.7, 0.0), wristR=lifted['wristR']), (-0.4, 1.5, 0.36),
                   (-0.05, 1.0, 0.15))
    c.key(at + 32, ease='smooth', **front)  # brought down before it,
    c.key(f, ease='smooth', **r)  # and into the carry
    for a in FEET:
        c.plant(a, 0, f)
    c.mark(loose=at, cry=26)
    return c


def leng_brand(sk, mod):
    m = MOVES['leng_brand']
    f, at = m['frames'], m['volley']['frame']
    b = mod.base(sk, hang=False)
    c = Clip('leng_brand', f, base=b)
    r = rest(b)
    c.key(0, **r)
    spear = np.asarray(r['handR']) + [0.0, 0.04, 0.08]
    held = dict(r, handR=spear)

    def key(fr, ease, **keys):  # (the spear's fist carried round with the trunk: left still while it turns, the shaft crosses the face)
        c.key(fr, ease=ease, **kept(mod, sk, held, keys, 'R'))
    back = _torch(mod, sk, dict(r, hips=(0.0, -0.06, -0.04), hips_rot=(6, 16, 0), spine=(2, 4, 0), chest=(4, 18, 0), head=(-2, -16, 0), handR=spear,
                                elbowL=(0.6, 0.2, -0.6)), (0.34, 0.98, -0.3), (0.8, 0.3, 0.2))
    key(16, 'smooth', **back)  # swung back low behind the hip
    key(26, 'smooth', **_torch(mod, sk, dict(back, hips_rot=(4, 10, 0), chest=(3, 10, 0), wristL=back['wristL']), (0.32, 1.0, -0.2), (0.8, 0.4, 0.3)))
    back2 = _torch(mod, sk, dict(back, hips=(0.0, -0.08, -0.06), hips_rot=(7, 20, 0), chest=(5, 22, 0), wristL=back['wristL']), (0.36, 0.98, -0.34),
                   (0.8, 0.3, 0.1))
    key(at - 8, 'smooth', **back2)  # and back again, further: the tell
    low = _torch(mod, sk, dict(back2, hips=(0.0, -0.09, 0.0), hips_rot=(8, 6, 0), chest=(6, 6, 0), head=(-4, -4, 0), wristL=back2['wristL']),
                 (0.3, 0.92, 0.18), (0.2, 0.6, 0.8))
    key(at - 3, 'in', **low)
    loosed = _torch(mod, sk, dict(low, hips=(0.0, -0.06, 0.06), hips_rot=(6, -4, 0), chest=(2, -6, 0), head=(-8, 0, 0), jaw=(16, 0, 0),
                                  wristL=low['wristL']), _leaves(m) + [0.03, 0.0, -0.02], (0.0, 0.6, 0.8), anchor='flame', room=0.0)
    c.key(at - 1, ease='linear', scale_torch=(1.0,))
    key(at, 'linear', **dict(loosed, curlL=(30.0,), thumbL=(10.0,), scale_torch=(0.0,)))  # let go where the game looses it
    key(at + 6, 'out', **dict(loosed, hips=(0.0, -0.04, 0.06), handL=np.array([0.2, 1.46, 0.46]), curlL=(20.0,), thumbL=(10.0,), scale_torch=(0.0,)))
    sash = dict(r, hips=(0.0, -0.02, 0.0), chest=(4, 6, 0), head=(10, 8, 0), handR=spear, handL=np.array([0.22, 0.98, 0.2]), elbowL=(0.8, 0.0, -0.6),
                curlL=(80.0,), thumbL=(40.0,), scale_torch=(0.0,))
    key(at + 14, 'smooth', **sash)  # the hand to the sash at its left hip
    key(at + 16, 'smooth', **dict(sash, scale_torch=(0.0,)))
    key(at + 22, 'smooth', **dict(sash, handL=np.array([0.24, 1.14, 0.26]), scale_torch=(1.0,)))  # another drawn up out of it
    mouth = _torch(mod, sk, dict(r, chest=(4, 6, 0), neck=(4, 4, 0), head=(12, 10, 0), jaw=(28, 0, 0), handR=spear, elbowL=(0.8, -0.2, -0.6)),
                   (0.12, 1.4, 0.3), (-0.4, 0.7, 0.3))
    key(at + 30, 'smooth', **mouth)  # before the wide mouth, breathed alight
    key(at + 34, 'smooth', **dict(mouth, jaw=(30, 0, 0)))
    key(at + 40, 'smooth', **dict(mouth, jaw=(6, 0, 0), head=(6, 6, 0)))
    c.key(f, ease='smooth', **r)
    for a in FEET:
        c.plant(a, 0, f)
    c.mark(loose=at, cry=at - 8)
    return c


def made():
    return (leng_javelin, leng_brand)
