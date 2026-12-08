"""
Mother Hydra's blows (docs/creature_models/mother_hydra.md; data/bossMovesDream.ts), keyed at a man's measure (mother_hydra.py `Unit`,
`USK`: the game's volumes are divided by K here, and check.py holds what strikes inside them at her size). The tale gives her kind
"long paws ... webbed", "flailing arms", "They hopped irregularly, sometimes on two legs and sometimes on four", "the ground almost
shaking with their alien-rhythmed footfalls", "croaking, baying voices": so she clasps with both paws, sweeps one long arm across the
ground and then the other back, leaps and lands, calls her children up, spits sea-water, and goes under and rises. How each is staged
is invented to fit those words (the sheet lists it). After a blow that opens her head the game lays her `stoop` over the clip's end.
"""

from __future__ import annotations

from math import sin

import numpy as np

from biped_blow import centre, place, polar
from keykit import Clip

from mother_hydra_clips import GAME
from mother_hydra_poses import carried_to, four, gills, raised, rest, spun, turned, way, yawed

K = 10.5 / 1.8
MOVES = GAME['moves']
OTHER = {'L': 'R', 'R': 'L'}
PAW = 0.42  # from the palm to the webbed fingers' tips, at a man's measure
END = 0.6  # how far she leans at a sweep's end, the arm across her: the head kept up over it
SIGN = {'L': 1.0, 'R': -1.0}


def hit(name):
    """A move's hit volume at a man's measure."""
    h = dict(MOVES[name]['hit'])
    for k in ('reach', 'radius', 'height'):
        h[k] = h[k] / K
    return h


def clasp(sk, mod):
    """Both long paws brought together on the ground before her ("their long paws were webbed"): she draws up and spreads them, and comes
    down on what is between them."""
    m, h = MOVES['hydra_clasp'], hit('hydra_clasp')
    w0, w1 = h['window']
    b = mod.base(sk, hang=False)
    c = Clip('hydra_clasp', m['frames'], base=b)
    r = rest(b)
    spread = gills(dict(r, hips=(0.0, 0.05, -0.05), hips_rot=(-6, 0, 0), spine=(-4, 0, 0), chest=(-8, 0, 0), neck=(4, 0, 0), head=(6, 0, 0), jaw=(10, 0, 0),
                        handL=(0.92, 1.3, 0.12), handR=(-0.92, 1.3, 0.12), elbowL=(0.3, -1.0, -0.3), elbowR=(-0.3, -1.0, -0.3),
                        wristL=(0, 0, 0), wristR=(0, 0, 0), curlL=(0.0,), curlR=(0.0,), thumbL=(0.0,), thumbR=(0.0,)), 14.0, 8.0)
    c.key(0, **r)
    c.key(22, ease='smooth', **spread)
    c.key(w0 - 9, ease='smooth', **dict(spread, hips=(0.0, 0.06, -0.07), handL=(0.96, 1.26, 0.06), handR=(-0.96, 1.26, 0.06)))  # held wide: the tell
    down = dict(r, hips=(0.0, -0.26, 0.42), hips_rot=(40, 0, 0), spine=(12, 0, 0), chest=(12, 0, 0), neck=(-24, 0, 0), head=(-26, 0, 0), jaw=(16, 0, 0),
                kneeL=(1.0, 0.0, 0.6), kneeR=(-1.0, 0.0, 0.6), elbowL=(1.0, 0.4, -0.2), elbowR=(-1.0, 0.4, -0.2),
                wristL=(0, 0, 0), wristR=(0, 0, 0), curlL=(6.0,), curlR=(6.0,), thumbL=(0.0,), thumbR=(0.0,))
    ahead = h['reach'] - h['radius'] * 0.15  # the paws close near the volume's middle, well before her own head
    for f, wide in ((w0, 0.62), (w0 + 3, 0.5), (w1, 0.4)):  # the paws close on the ground where the game wounds
        keys = dict(down, handL=(wide + 0.1, 0.45, ahead - 0.1), handR=(-wide - 0.1, 0.45, ahead - 0.1), curlL=(6.0 + (0.62 - wide) * 60,), curlR=(6.0 + (0.62 - wide) * 60,))
        for s in 'LR':
            keys = place(mod, sk, keys, s, 'palm' + s, (SIGN[s] * wide, 0.3, ahead))
        c.key(f, ease='in' if f == w0 else 'linear', **keys)
        last = keys
    c.key(w1 + 10, ease='smooth', **dict(last, jaw=(8, 0, 0)))  # held shut on it
    c.key(w1 + 30, ease='smooth', **way(last, r, 0.6, hands=(0.52, 0.6, 0.5)))
    c.key(m['frames'], ease='smooth', **r)
    c.mark(hit0=w0, hit1=w1)
    return c


def _reach(mod, sk, r, s, bearing, out, up, lean=1.0):
    """The long `s` arm laid out over the ground along `bearing` (degrees to her right), its webbed fingers `out` from her middle and
    `up` off the ground: the whole trunk turned that way from the planted feet and pitched down along the arm, the other arm flung back."""
    across = float(np.clip(SIGN[s] * bearing / 50.0, 0.0, 1.0))  # (reaching over to the other side: the trunk turns further, to carry
    yaw = float(np.clip(-bearing * (0.55 + 0.35 * across) - SIGN[s] * (12.0 + 12.0 * across), -118.0, 118.0))  # the arm clear of the head,
    lean, lift = lean * (1.0 - 0.25 * across), 14.0 * across  # and pitches less, the head held up over it; the long arm goes the rest)
    o = OTHER[s]
    step = float(np.sign(yaw)) * max(0.0, abs(yaw) - 64.0) * 0.8  # (turned far round, the feet come round under her too)
    keys = dict(r, root_rot=(0.0, yaw, 0.0), hips=(0.0, -0.2 * lean, 0.24 * lean), hips_rot=(26.0 * lean, 0.0, SIGN[s] * -6.0), spine=(10.0 * lean, 0.0, 0.0),
                chest=(12.0 * lean, SIGN[s] * -10.0, 0.0), neck=(-18.0 * lean - lift * 0.4, 0.0, 0.0), head=(-20.0 * lean - lift * 0.6, 0.0, 0.0), jaw=(12, 0, 0),
                footL=spun(r['footL'], step), footR=spun(r['footR'], step),
                footL_rot=np.asarray(r['footL_rot']) + [0.0, yaw * 0.5 + step * 0.5, 0.0], footR_rot=np.asarray(r['footR_rot']) + [0.0, yaw * 0.5 + step * 0.5, 0.0],
                kneeL=spun((1.0, 0.0, 0.6), yaw * 0.6), kneeR=spun((-1.0, 0.0, 0.6), yaw * 0.6))
    keys['hand' + o] = spun((SIGN[o] * 0.72, 1.12, -0.05), yaw)  # (out level from the shoulder and a little back: clear of the legs)
    keys['elbow' + o] = spun((SIGN[o] * 0.8, 0.2, -0.6), yaw)
    keys['hand' + s] = spun((SIGN[s] * 0.3, 0.4, 0.9), yaw)
    keys['elbow' + s] = spun((SIGN[s] * 1.0, 0.5, -0.2), yaw)
    keys.update({'wrist' + s: (0.0, 0.0, 45.0 * SIGN[s]), 'curl' + s: (0.0,), 'thumb' + s: (0.0,), 'curl' + o: (12.0,), 'wrist' + o: (0.0, 0.0, 0.0)})
    keys = place(mod, sk, keys, s, 'palm' + s, polar(bearing, out - PAW, up))  # (the paw turned flat to the ground at the wrist, laid out beyond it)
    for n in ('handL', 'handR', 'elbowL', 'elbowR'):  # (kept in the trunk's own turn: `yawed` carries them round)
        keys[n] = spun(keys[n], -yaw)
    return keys


def _out(h):
    """How far out her webbed fingers go through a sweep: toward the volume's middle, as far as the long arm and the lean carry them."""
    return h['reach'] - h['radius'] * 0.2


def _sweep(name, s, begins=None):
    """One long arm swept flat across the ground from one side to the other ("flailing arms"): the `s` arm, through the move's arc."""
    def make(sk, mod):
        m, h = MOVES[name], hit(name)
        w0, w1 = h['window']
        a0, a1 = h['arc']
        b = mod.base(sk, hang=False)
        c = Clip(name, m['frames'], base=b)
        r = rest(b)
        out = _out(h)
        first = _reach(mod, sk, r, s, a0, out, 0.4)
        if begins:
            start, pre = begins(sk, mod), dict(_reach(mod, sk, r, s, a0 * 1.12, out * 0.8, 0.75, lean=0.8), jaw=(4, 0, 0))
            mid = {n: (np.asarray(start[n], float) + np.asarray(pre[n], float)) / 2 for n in pre}
            mid.update({'hand' + s: np.array([SIGN[s] * 0.72, 0.8, 0.42]), 'elbow' + s: np.array([SIGN[s] * 1.0, 0.35, -0.3]),  # (brought round wide of the shoulder,
                        'hand' + OTHER[s]: np.array([-SIGN[s] * 0.8, 0.5, 0.7]), 'elbow' + OTHER[s]: np.array([-SIGN[s] * 1.0, 0.4, -0.2])})  # the other back low and wide before her)
            c.key(0, **start)
            c.key((w0 - 6) // 2, ease='smooth', **mid)
            c.key(w0 - 6, ease='smooth', **pre)  # the other arm drawn back and up
        else:
            c.key(0, **r)
            c.key(18, ease='smooth', **dict(_reach(mod, sk, r, s, a0 * 1.15, out * 0.7, 0.95, lean=0.55), jaw=(4, 0, 0)))  # turned aside, the arm drawn back and up
            c.key(w0 - 6, ease='smooth', **dict(_reach(mod, sk, r, s, a0 * 1.12, out * 0.8, 0.8, lean=0.8), jaw=(6, 0, 0)))  # held: the tell
        for f in range(w0, w1 + 1):  # every active frame keyed: the fingers go round with the game's volume
            bearing = a0 + (a1 - a0) * (f - w0) / (w1 - w0)
            c.key(f, ease='in' if f == w0 else 'linear', **(first if f == w0 else _reach(mod, sk, r, s, bearing, out, 0.4)))
        end = _reach(mod, sk, r, s, a1 * 1.05, out * 0.9, 0.42, lean=END)
        if MOVES[name].get('then'):
            c.key(m['frames'], ease='out', **end)  # carried on round: the other arm follows
        else:
            c.key(w1 + 8, ease='out', **end)
            back = _reach(mod, sk, r, s, a1 * 0.5, out * 0.72, 0.6, lean=0.55)
            back.update({'hand' + OTHER[s]: np.array([-SIGN[s] * 0.8, 0.95, 0.22])})  # (the other paw brought down wide before the knee)
            c.key(w1 + 24, ease='smooth', **back)  # unwound by the way it came
            c.key(m['frames'], ease='smooth', **r)
        c.mark(hit0=w0, hit1=w1)
        return c.layer(yawed)
    return make


def _paws_end(sk, mod):
    """Where the first sweep leaves her: what the second begins from (seams.py)."""
    h = hit('hydra_paws')
    return _reach(mod, sk, rest(mod.base(sk, hang=False)), 'R', h['arc'][1] * 1.05, _out(h) * 0.9, 0.42, lean=END)


def hop(sk, mod):
    """She leaps and lands ("They hopped irregularly"; "the ground almost shaking with their alien-rhythmed footfalls"): down into her
    haunches, off both feet, and down again on all four where the game carries her; the blow is the ground about her landing."""
    m, h = MOVES['hydra_hop'], hit('hydra_hop')
    w0, w1 = h['window']
    g0, g1 = m['motion']['window']  # the frames the game carries her over: she is in the air for them
    b = mod.base(sk, hang=False)
    c = Clip('hydra_hop', m['frames'], base=b)
    r = rest(b)
    back = dict(handL=(0.62, 0.44, 0.36), handR=(-0.62, 0.44, 0.36), elbowL=(1.0, 0.3, -0.5), elbowR=(-1.0, 0.3, -0.5), curlL=(10.0,), curlR=(10.0,))  # the paws low before her
    sat = gills(dict(r, hips=(0.0, -0.3, -0.1), hips_rot=(26, 0, 0), spine=(8, 0, 0), chest=(8, 0, 0), neck=(-12, 0, 0), head=(-14, 0, 0),
                     kneeL=(1.0, 0.0, 0.7), kneeR=(-1.0, 0.0, 0.7), **back), 12.0, 10.0)
    c.key(0, **r)
    c.key(20, ease='smooth', **sat)  # down into the haunches, the paws toward the ground: the tell
    c.key(g0 - 4, ease='smooth', **dict(sat, hips=(0.0, -0.34, -0.12)))
    fore = dict(handL=(0.78, 1.04, 0.42), handR=(-0.78, 1.04, 0.42), elbowL=(0.9, -0.2, -0.4), elbowR=(-0.9, -0.2, -0.4), curlL=(0.0,), curlR=(0.0,))
    off = dict(r, hips=(0.0, 0.04, 0.1), hips_rot=(14, 0, 0), spine=(-2, 0, 0), chest=(-6, 0, 0), neck=(-8, 0, 0), head=(-10, 0, 0), jaw=(14, 0, 0),
               toeL=(30.0,), toeR=(30.0,), **fore)
    c.key(g0, ease='in', **off)  # off both feet
    air = dict(off, hips=(0.0, -0.08, 0.04), hips_rot=(20, 0, 0), toeL=(0.0,), toeR=(0.0,), footL=np.asarray(r['footL']) + [0.03, 0.1, 0.06],
               footR=np.asarray(r['footR']) + [-0.03, 0.1, 0.06], footL_rot=(-14, 0, 0), footR_rot=(-14, 0, 0), kneeL=(1.0, 0.0, 0.7), kneeR=(-1.0, 0.0, 0.7))
    top = g0 + (g1 - g0) * 0.45
    c.key(top, ease='out', **gills(raised(air, 0.4), 20.0, 4.0))  # at the top of it, the legs gathered under her
    fall = dict(air, hips=(0.0, -0.2, -0.06), hips_rot=(30, 0, 0), handL=(0.56, 0.5, 0.6), handR=(-0.56, 0.5, 0.6), wristL=(-30, 0, 0), wristR=(-30, 0, 0))
    c.key(g1 - 3, ease='in', **raised(fall, 0.16))  # coming down, the paws reaching for the ground
    land = gills(dict(four(b, low=0.05), jaw=(18, 0, 0)), 22.0, 6.0)
    c.key(g1 - 1, ease='linear', **dict(land, hips=(0.0, -0.36, -0.24), handL=np.asarray(land['handL']) + [0.0, 0.08, 0.0], handR=np.asarray(land['handR']) + [0.0, 0.08, 0.0]))
    c.key(g1 + 3, ease='out', **land)  # down on all four, the weight taken deep
    c.key(g1 + 18, ease='smooth', **gills(four(b), 10.0, 4.0))
    c.key(g1 + 32, ease='smooth', **way(four(b), r, 0.55))
    c.key(m['frames'], ease='smooth', **r)
    c.mark(hit0=w0, hit1=w1, leap=g0, land=g1 - 1)
    return c


def spawn(sk, mod):
    """She calls her children up ("croaking, baying voices"): drawn up to her height, the head back, the jaw wide and the gills stood
    out, the paws spread low; their arms break the water where the game marks it."""
    m = MOVES['hydra_spawn']
    at = m['marks']['frame']
    b = mod.base(sk, hang=False)
    c = Clip('hydra_spawn', m['frames'], base=b)
    r = rest(b)
    up = dict(r, hips=(0.0, 0.06, -0.03), hips_rot=(-5, 0, 0), spine=(-5, 0, 0), chest=(-10, 0, 0), neck=(-8, 0, 0), head=(-14, 0, 0),
              handL=(0.62, 0.84, 0.2), handR=(-0.62, 0.84, 0.2), elbowL=(0.6, 0.2, -0.8), elbowR=(-0.6, 0.2, -0.8), wristL=(-20, 0, 0), wristR=(-20, 0, 0),
              curlL=(0.0,), curlR=(0.0,), thumbL=(0.0,), thumbR=(0.0,))
    c.key(0, **r)
    c.key(16, ease='smooth', **gills(dict(up, jaw=(4, 0, 0)), 8.0, 16.0))  # the breath drawn, the throat's pouch full
    for i, f in enumerate(range(at - 16, at + 1, 4)):  # the call: the jaw wide, shaken
        c.key(f, ease='smooth', **gills(dict(up, jaw=(32 + 5 * (-1) ** i, 0, 0), head=(-16 + 3 * (-1) ** i, 0, 0)), 22.0 + 5.0 * (-1) ** i, 8.0 - 5.0 * (-1) ** i))
    c.key(at + 12, ease='smooth', **gills(dict(up, jaw=(10, 0, 0), hips=(0.0, 0.0, 0.0), chest=(-2, 0, 0), head=(-4, 0, 0)), 10.0, 4.0))
    c.key(m['frames'], ease='smooth', **r)
    c.mark(cry=at - 16, marks=at)
    return c


def spit(sk, mod):
    """A gout of sea-water from her wide mouth: the throat's pouch filled and the head drawn back, then thrust forward and low with the
    jaw wide; the water leaves her mouth where the game looses its volley, on that frame."""
    m = MOVES['hydra_spit']
    at = m['volley']['frame']
    b = mod.base(sk, hang=False)
    c = Clip('hydra_spit', m['frames'], base=b)
    r = rest(b)
    full = gills(dict(r, hips=(0.0, 0.03, -0.06), hips_rot=(-6, 0, 0), spine=(-4, 0, 0), chest=(-6, 0, 0), neck=(-4, 0, 0), head=(-4, 0, 0),
                      handL=r['handL'] + [0.0, 0.05, -0.09], handR=r['handR'] + [0.0, 0.05, -0.09]), 6.0, 24.0)
    c.key(0, **r)
    c.key(18, ease='smooth', **full)
    c.key(at - 8, ease='smooth', **gills(dict(full, hips=(0.0, 0.03, -0.08), head=(-8, 0, 0)), 4.0, 30.0))  # held, swollen: the tell
    out = gills(dict(r, hips_rot=(10, 0, 0), spine=(4, 0, 0), chest=(4, 0, 0), neck=(-8, 0, 0), head=(-12, 0, 0), jaw=(38, 0, 0), kneeL=(1.0, 0.0, 0.8), kneeR=(-1.0, 0.0, 0.8),
                     handL=(0.64, 0.66, 0.3), handR=(-0.64, 0.66, 0.3)), 24.0, -4.0)
    aim = (0.0, GAME['aim'] / K, (GAME['radius'] + 0.3) / K)  # (systems/projectiles.ts launch: the volley's source)
    out = carried_to(mod, sk, out, 'mouth', aim)
    c.key(at, ease='in', **out)
    c.key(at + 8, ease='smooth', **dict(out, jaw=(30, 0, 0)))
    c.key(m['frames'], ease='smooth', **r)
    c.mark(loose=at)
    return c


def under(b):
    """Gone under: on all four, sunk until the back, the ridge and the eyes show."""
    return gills(turned(dict(four(b, low=0.03, head=-8.0), jaw=(4, 0, 0)), 0.0, sink=0.4), 4.0, 2.0)


def depths(sk, mod):
    """She goes under, and the water goes down after her (the game's pull): onto all four and down, no turning."""
    m = MOVES['hydra_depths']
    b = mod.base(sk, hang=False)
    c = Clip('hydra_depths', m['frames'], base=b)
    c.key(0, **rest(b))
    c.key(9, ease='smooth', **way(rest(b), four(b, head=8.0), 0.45))
    c.key(20, ease='smooth', **gills(four(b, head=8.0), 14.0, 8.0))
    c.key(40, ease='smooth', **under(b))
    c.key(m['frames'], ease='hold', **under(b))
    c.layer(lambda f, ch: ch.add('hips', (0.0, 0.012 * sin(f / 9.0) * min(1.0, max(0.0, (f - 40) / 10.0)) * min(1.0, (m['frames'] - f) / 6.0), 0.0)))
    c.mark(under=40)
    return c


def burst(sk, mod):
    """Her rising: up out of the water whole, the long arms flung up and out and brought down on it all round her."""
    m, h = MOVES['hydra_depths_burst'], hit('hydra_depths_burst')
    w0, w1 = h['window']
    b = mod.base(sk, hang=False)
    c = Clip('hydra_depths_burst', m['frames'], base=b)
    r = rest(b)
    c.key(0, **under(b))
    c.key(7, ease='in', **gills(turned(four(b, head=10.0), 0.0, sink=0.26), 10.0, 6.0))
    high = gills(dict(r, hips=(0.0, 0.07, 0.0), hips_rot=(-6, 0, 0), spine=(-5, 0, 0), chest=(-10, 0, 0), neck=(-6, 0, 0), head=(-12, 0, 0), jaw=(30, 0, 0),
                      handL=(0.8, 1.36, 0.2), handR=(-0.8, 1.36, 0.2), elbowL=(0.8, -0.4, -0.5), elbowR=(-0.8, -0.4, -0.5), wristL=(0, 0, 0), wristR=(0, 0, 0),
                      curlL=(0.0,), curlR=(0.0,), thumbL=(0.0,), thumbR=(0.0,)), 26.0, 10.0)
    c.key(w0, ease='out', **high)
    slap = dict(high, hips=(0.0, -0.1, 0.04), hips_rot=(12, 0, 0), spine=(4, 0, 0), chest=(6, 0, 0), neck=(-6, 0, 0), head=(-8, 0, 0),
                handL=(0.81, 0.72, 0.28), handR=(-0.81, 0.72, 0.28), elbowL=(0.6, 0.8, -0.3), elbowR=(-0.6, 0.8, -0.3), wristL=(-20, 0, 0), wristR=(-20, 0, 0))
    c.key(w1, ease='in', **slap)  # the paws brought down on the water
    c.key(w1 + 10, ease='out', **dict(slap, hips=(0.0, -0.14, 0.04), jaw=(14, 0, 0)))
    c.key(m['frames'], ease='smooth', **r)
    c.mark(hit0=w0, hit1=w1, rise=7)
    return c


def made():
    return (clasp, hop, _sweep('hydra_paws', 'R'), _sweep('hydra_paws_2', 'L', begins=_paws_end), spawn, spit, depths, burst)
