"""What his left hand does (2026-12-22): the revolver drawn and fired, a flask of oil thrown, the Powder of Ibn Ghazi flung, a match struck for the lamp, each made for every weapon, since the
other hand still has it; and the three things done as he walks on, the Laudanum, West's Reagent and six rounds into the cylinder, one clip each, of which the game takes the arm that does
it, the ribs and the head, and leaves the rest to his stride (src/render/playerPose.ts).

A thing is put where it goes by its own shape and not by the hand: the bottle's mouth to his lips, the needle's point to his neck, the match's head into the lamp (`touch`)."""
from functools import lru_cache
import numpy as np
import grip as G
from clipkit import timing
from clips import blow, stance
from motion import maths as M
from motion.take import Played, Take

WEAPONS = ('cane', 'axe', 'razor', 'cutlass', 'rapier')
LIPS = np.array([-0.004, 0.088, 0.187])  # in the head's frame, and where the needle goes in: his neck behind the jaw, over the collar's edge
VEIN = np.array([0.068, 0.088, -0.004])
MOUTH = np.array([0.0, -0.031, 0.02])  # of the bottle, in its own frame (model_gear.py)
NEEDLE = np.array([0.0, -0.274, 0.02])
SPARK = np.array([0.0, -0.139, 0.02])
DRUM = np.array([0.0, -0.105, 0.02])  # the revolver's cylinder
CAGE = np.array([0.345, -0.215, 0.035])  # the lantern's flame, from the waist's joint, as it hangs


def way(az, el):
    a, e = np.radians(az), np.radians(el)
    return np.array([-np.sin(a) * np.cos(e), np.sin(e), np.cos(a) * np.cos(e)])


def head_point(t, p):
    return t.head_at() + t.H @ np.asarray(p, float)


def touch(t, item, p, at, w=1.0):
    """The left wrist moved so the point `p` of what it holds is `at` (n, 3), by the share `w`."""
    o, W, _ = t.held('L', item)
    return t.put_wrist('L', t.wrist_at('L') + at - (o + W @ p), w)


def holding(k, item, p, at, aim, pole=(0.75, -0.6, 0.0), roll=None):
    """A key pose's left hand: the point `p` of `item` at the place `at`, the thing pointing `aim` (az, el), rolled about its own line and the elbow swung to where the wrist takes it best (or
    to `roll` degrees)."""
    d = way(*aim)
    up = np.array([0.0, 1.0, 0.0]) if abs(d[1]) < 0.9 else np.array([0.0, 0.0, 1.0])
    u = M.unit(np.cross(d, up))
    v = np.cross(u, d)
    k.pole['L'] = np.einsum('nji,nj->ni', k.C, M.unit(np.array([pole], float)))
    a = np.radians(np.arange(0.0, 360, 10) if roll is None else np.array([float(roll)]))
    t = k.at(np.zeros(len(a)))  # (every roll tried, a frame each)
    t.hand['L'] = M.T(t.C) @ M.look(np.broadcast_to(d, (len(a), 3)), u * np.cos(a)[:, None] + v * np.sin(a)[:, None]) @ M.T(t.held('L', item)[2])
    for _ in range(2):
        touch(t, item, p, np.asarray(at, float)[None])
    t.easy('L', most=70.0, apart=True)
    tw, bend = t.strain('L')
    far = np.maximum(0.0, np.linalg.norm(t.wrist['L'], axis=-1) - 0.575)
    cost = (np.maximum(0, np.abs(tw) - 30) / 45) ** 2 + (np.maximum(0, bend - 20) / 30) ** 2 + (far / 0.02) ** 2
    return t.at([float(np.argmin(cost))])


def run_on(keys, item):
    """Keys whose left hand has a round thing: each rolled about the thing's own line to be as near as may be to how the hand was in the key before, so that it goes from the one to the next the
    short way and never over its own back. (The first and the last, when it has nothing yet, as they are.)"""
    was = keys[0][1]
    for _, k in keys[1:-1]:
        o, W, g = k.held('L', item)
        m = M.T(k.C @ was.hand['L']) @ W  # (from the hand of the key before, carried round with his ribs)
        q = (M.T(g) @ m)[0]
        Wr = W @ M.euler([(0, np.degrees(np.arctan2(q[2, 0] - q[0, 2], q[0, 0] + q[2, 2])), 0)])  # (where the trace of what is between the two is greatest)
        H, c = Wr @ M.T(g), np.array([0.0, 0.0, 0.02])
        k.hand['L'] = M.T(k.C) @ H
        k.put_wrist('L', o + W @ c - Wr @ c - np.einsum('nij,nj->ni', H, k.grasp('L', item)[1]))
        was = k
    return keys


def bent(base, hips=(0, 0, 0), B=(0, 0, 0), T=(0, 0, 0), C=(0, 0, 0), H=None):
    """`base` with its hips moved, and its pelvis, waist and ribs turned further (degrees, in his own axes); the arms go with the ribs, the head looks where it did or as `H` says."""
    k = base.copy()
    k.shift([(0, hips)])
    for part, v in (('B', B), ('T', T), ('C', C)):
        k.add(part, v)
    if H is not None:
        k.H = M.euler([H])
    return k


def turned(base, yaw, lean=0.0, tilt=0.0, hips=None, H=(0, 0, 0), share=(0.45, 0.75)):
    """`base` with its ribs set square to `yaw` (degrees toward his left), leant and tilted, the waist and the pelvis going the shares of the way; both arms go with the ribs."""
    k = base.copy()
    now = float(M.euler_of(k.C)[0, 1])
    b = float(M.euler_of(k.B)[0, 1])
    pelvis = b + (yaw - b) * share[0]
    waist = pelvis + (yaw - pelvis) * share[1]
    k.B, k.T, k.C = M.euler([(lean * 0.4, pelvis, tilt * 0.3)]), M.euler([(lean * 0.8, waist, tilt * 0.7)]), M.euler([(lean, yaw, tilt)])
    if hips is not None:
        k.hips = k.hips + np.asarray(hips, float)
    k.H = M.euler([H])
    return k


def taken(t, first, last, item, about=None, roll=0.0, line=1.0, elbow=0.6, quick=2.0, pin=None, **kw):
    """His left arm's way from its guard to the thing (in his hand by `first`) and back again (from `last`), as a man's arm goes (motion/wrist.py): the point `about` of the thing where it was
    keyed, the thing turned about its own line as his wrist likes (`roll`: how dear that is; 0 for a round one) and off it by a little (`line`), and while there is nothing in the hand yet by
    as much as he will."""
    n = t.n - 1
    w = M.bump(t.t, max(0, first - 2), first + 1, last - 1, last + 2)
    t.calm('L').turn('L', 0, first).turn('L', last, n)
    return t.settle('L', item=item, hold='kept', about=about, roll=roll * w, line=0.12 + (line - 0.12) * w, elbow=elbow, quick=quick, pin=(0, n) if pin is None else pin, **kw)


# ---- the revolver -------------------------------------------------------------------------------------------------------------------------------------

def shoot(w):
    """Drawn off his left hip and up on a straight arm, his side to the mark and the weapon let hang behind him; the kick goes up through the wrist, the elbow and the shoulder."""
    m = timing(w, 'shoot')
    n, s = m.frames, m.shot
    r = stance.ready(w)
    yaw = -52.0 if w != 'rapier' else 2.0
    G = lambda k, at, aim, pole=(0.22, -0.97, -0.05), roll=90.0: holding(k, 'gun', np.array([0.0, -0.10, 0.02]), at, aim, pole, roll)
    ahead = 0.0 if w != 'rapier' else -0.12  # (square to it, he has not his shoulder's breadth to add to his arm)
    hip = G(turned(r, yaw * 0.35 if w != 'rapier' else 38, 7, hips=(0.0, -0.03, -0.01), H=(3, 0, 0)), (0.235, 1.035, 0.16), (-8, -58), (0.20, -0.25, -0.95))
    up = G(turned(r, yaw, 3, 2, hips=(0.01, -0.045, 0.02)), (0.075, 1.475, 0.80 + ahead), (1, 0))
    kick = G(turned(r, yaw + 9, -5, 4, hips=(0.0, -0.02, -0.045), H=(-3, 0, 3)), (0.085, 1.61, 0.67 + ahead), (4, 33))
    back = G(turned(r, yaw + 3, 1, 2, hips=(0.01, -0.045, 0.0)), (0.075, 1.49, 0.785 + ahead), (1, 4))
    down = G(turned(r, yaw * 0.4 if w != 'rapier' else 40, 5, hips=(0.0, -0.02, 0.0), H=(2, 0, 0)), (0.24, 1.08, 0.25), (-6, -52), (0.20, -0.30, -0.93))
    first, last = (3, s + 19) if w != 'rapier' else (4.5, s + 17)  # (his free hand has farther to come, from behind him)
    t = Take.keyed(n, [(0, r), (first, hip), (s - 1.6 if w != 'rapier' else s - 1, up), (s, up), (s + 2, kick), (s + 7, back), (s + 12, up), (last, down), (n, r)],
                   lag={'hips': -1.0, 'B': -0.8, 'T': -0.4, 'C': 0.0, 'H': 0.0, 'R': 1.0, 'L': 0.0, 'hand': 1.5})
    st = r.boots()
    t.steps('R', st['R'][0], [], out=.15, heel=[(0, 5), (s, 14), (s + 2, 2), (s + 8, 10), (n, 5)], pivot=[(0, 0), (s, -14 if w != 'rapier' else 0), (s + 14, -12 if w != 'rapier' else 0), (n - 2, 0)])
    t.steps('L', st['L'][0], [], out=.12)
    if w == 'axe':
        f = t.t
        k = t.copy().both(-0.235, pole=(0.5, -0.8, 0.1), pin=(0, n)).clasped(-0.235, pin=(0, n))
        t = Take.mix(t, k, np.maximum(M.ramp(f, 2, 0), M.ramp(f, n - 5, n)), legs=0.0)
    return Played(m, f'{w}.shoot', taken(t, int(np.ceil(first)), last, 'gun', about=(0, -0.105, 0.02), roll=2.5, line=0.7, elbow=2.5, quick=4.0, firm=(s, s + 1), edge=4.0), props=['gun'])


# ---- thrown -------------------------------------------------------------------------------------------------------------------------------------------

def throw(w):
    """A flask lobbed over the shoulder: taken back past his ear with the weight on the rear boot, the hips round first, the arm after them, the hand last, and he follows it over his front foot."""
    m = timing(w, 'throw')
    n, v = m.frames, m.volley
    f = np.arange(n + 1)
    r = stance.ready(w)
    side = 1 if w != 'rapier' else 0  # his left boot is ahead of him; the rapier's man has the other
    F = lambda k, at, aim, pole=(0.8, 0.2, -0.5), roll=None: holding(k, 'flask', np.array([0.0, -0.15, 0.02]), at, aim, pole, roll)
    dip = F(turned(r, 16, 6, hips=(0, -0.03, -0.02), H=(3, 0, 0)), (0.34, 1.02, 0.10), (-10, -78), (0.7, -0.4, -0.6))
    wind = F(turned(r, 62, -7, -5, hips=(0.02, -0.06, -0.10), H=(-4, 0, 0)), (0.42, 1.56, -0.36), (-135, 15), (0.6, -0.5, -0.4))
    cock = F(turned(r, 40, -4, -6, hips=(0.01, -0.06, 0.0), H=(-3, 0, 0), share=(0.75, 0.55)), (0.40, 1.74, -0.22), (-115, 18), (0.95, 0.2, 0.1))
    let = F(turned(r, -24, 9, 5, hips=(-0.01, -0.05, 0.12), H=(0, 0, 0)), (0.12, 1.86, 0.44), (-35, 10), (0.9, -0.1, 0.0))
    past = F(turned(r, -44, 21, 4, hips=(-0.02, -0.09, 0.15), H=(6, 0, 0)), (-0.13, 1.30, 0.66), (-4, -34), (0.6, -0.8, 0.0))
    over = F(turned(r, -40, 22, 3, hips=(-0.02, -0.10, 0.13), H=(6, 0, 0)), (-0.14, 1.00, 0.44), (20, -70), (0.5, -0.8, 0.0))
    first = 3 if w != 'rapier' else 4
    keys = [(0, r), (first, dip), (8.5 if w != 'rapier' else 9, wind), (v - 4, cock), (v, let), (v + 4, past), (v + 9, over)]
    if not side:
        keys.append((n - 7, F(turned(r, -16, 14, 2, hips=(-0.01, -0.07, 0.08), H=(4, 0, 0)), (0.36, 1.10, 0.26), (-20, -40), (0.7, -0.6, -0.4))))  # (round the front of him to where he carries it, behind)
    t = Take.keyed(n, run_on([*keys, (n, r)], 'flask'),
                   lag={'hips': -1.0, 'B': -1.0, 'T': -0.6, 'C': -0.2, 'H': 0.0, 'R': 0.6, 'L': 0.0, 'hand': 0.8})
    st = r.boots()
    if side:
        (x, z, y) = st['L'][0]
        t.steps('L', (x, z, y), [(6, v - 3, x + 0.01, z + 0.16, y + 2, .08), (n - 12, n - 3, x, z, y, .04)], out=.15)
        t.steps('R', st['R'][0], [], out=.2, heel=[(0, 5), (8, 0), (v - 1, 30), (v + 5, 42), (n - 13, 34), (n - 6, 8), (n, 5)], pivot=[(0, 0), (8, -10), (v, 16), (v + 8, 20), (n - 3, 0)])
    else:
        (x, z, y) = st['R'][0]
        t.steps('R', (x, z, y), [(6, v - 3, x, z + 0.12, y, .07), (n - 12, n - 3, x, z, y, .04)], out=.05)
        t.steps('L', st['L'][0], [], out=.2, heel=[(0, 0), (v - 1, 24), (v + 5, 36), (n - 13, 28), (n - 4, 0)], pivot=[(0, 0), (v, -30), (v + 8, -36), (n - 3, 0)])
    if w == 'axe':
        k = t.copy().both(-0.235, pole=(0.5, -0.8, 0.1), pin=(0, n)).clasped(-0.235, pin=(0, n))
        t = Take.mix(t, k, np.maximum(M.ramp(f, 2, 0), M.ramp(f, n - 5, n)), legs=0.0)
    return Played(m, f'{w}.throw', taken(t, first, v + 9, 'flask', line=0.45, quick=2.5), props=['flask'], marks={'volley': v, 'props': v + 1})


def scatter(w):
    """A pinch of the Powder of Ibn Ghazi: the fist drawn in across him, then the whole arm flung out and up in a half circle, the hand opening at the end of it."""
    m = timing(w, 'scatter')
    n = m.frames
    f = np.arange(n + 1)
    r = stance.ready(w)
    base = 0 if w != 'rapier' else 26
    F = lambda k, at, aim, pole=(0.7, -0.6, 0.0): holding(k, 'powder', np.array([0.0, -0.10, 0.03]), at, aim, pole)
    gather = F(turned(r, -46 + base, 8, -2, hips=(0, -0.045, -0.02), H=(4, 0, 0)), (-0.17, 1.22, 0.33), (55, -20), (0.55, -0.7, 0.45))
    sweep = F(turned(r, -8 + base, 6, 2, hips=(0, -0.06, 0.05), H=(0, 0, 0)), (0.15, 1.47, 0.55), (-6, -10), (0.7, -0.7, 0.0))
    fling = F(turned(r, 30 + base * 0.6, -3, 5, hips=(0.01, -0.03, 0.06), H=(-6, 0, 0)), (0.44, 1.64, 0.42), (-46, 26), (0.5, -0.8, -0.2))
    away = F(turned(r, 38 + base * 0.6, -2, 5, hips=(0.01, -0.025, 0.04), H=(-3, 0, 0)), (0.58, 1.54, 0.16), (-78, 0), (0.4, -0.85, -0.3))
    t = Take.keyed(n, [(0, r), (6, gather), (11, sweep), (14, fling), (19, away), (n, r)], lag={'R': 0.8, 'L': 0.0, 'hand': 1.0, 'H': 0.0})
    st = r.boots()
    lead = 'L' if w != 'rapier' else 'R'
    (x, z, y) = st[lead][0]
    t.steps(lead, (x, z, y), [(5, 10, x, z + 0.09, y, .05), (n - 10, n - 3, x, z, y, .04)], out=.15 if lead == 'L' else 0.05)
    rear = 'R' if lead == 'L' else 'L'
    t.steps(rear, st[rear][0], [], out=.2, heel=[(0, 4), (12, 24), (20, 20), (n - 3, 4)])
    if w == 'axe':
        k = t.copy().both(-0.235, pole=(0.5, -0.8, 0.1), pin=(0, n)).clasped(-0.235, pin=(0, n))
        t = Take.mix(t, k, np.maximum(M.ramp(f, 2, 0), M.ramp(f, n - 5, n)), legs=0.0)
    return Played(m, f'{w}.scatter', taken(t, 6, 19, 'powder', roll=0.3, line=0.45, quick=2.5), props=['powder'], marks={'props': 14})


def kindle(w):
    """The lamp lit again: a lucifer struck up the front of his coat, held off till it burns clean, and carried down to the lantern at his hip, which he has to bow to; shaken out as he straightens."""
    m = timing(w, 'kindle')
    n = m.frames
    f = np.arange(n + 1)
    r = stance.ready(w)
    sq = 0 if w != 'rapier' else 22
    F = lambda k, at, aim, pole=(0.75, -0.6, -0.1): holding(k, 'match', SPARK, at, aim, pole)
    look = lambda p, k: _gaze(k, p)
    low = turned(r, -4 + sq, 8, 0, hips=(0, 0.0, 0.0))
    strike0 = look((0.12, 1.02, 0.30), F(low, (0.13, 1.02, 0.205), (35, -48)))
    strike1 = look((0.14, 1.22, 0.36), F(turned(r, -8 + sq, 7, 0), (0.12, 1.24, 0.235), (40, -10)))
    flare = look((0.14, 1.46, 0.46), F(turned(r, -6 + sq, 3, 0), (0.15, 1.45, 0.45), (30, 52)))
    down = turned(r, 14 + sq * 0.6, 27, -17, hips=(0.03, -0.11, -0.07), share=(0.5, 0.6))
    cage = down.hips[0] + (down.T[0] @ np.array([0.29, -0.005, 0.02])) + np.array([0.035, -0.175, 0.012])  # the lamp hangs plumb from his belt, whichever way he leans
    bow = look(cage, F(down, cage, (28, -62), (0.85, -0.2, -0.45)))
    catch = look(cage, F(bent(down, (0, -0.008, 0)), cage + (0, -0.008, 0), (24, -66), (0.85, -0.2, -0.45)))
    shake = F(turned(r, 4 + sq, 10, -4, hips=(0.01, -0.03, -0.02), H=(4, 0, 0)), (0.52, 0.98, 0.14), (-50, -50), (0.6, -0.4, -0.7))
    first = 4 if w != 'rapier' else 6
    t = Take.keyed(n, run_on([(0, r), (first, strike0), (first + 3, strike1), (11, flare), (14, flare.copy()), (20, bow), (25, catch), (31, shake), (n, r)], 'match'), lag={'R': 0.6, 'L': 0.0, 'hand': 0.8, 'H': 0.0, 'hips': -0.5, 'B': -0.5})
    t.steps('R', r.boots()['R'][0], [], out=.2)
    t.steps('L', r.boots()['L'][0], [], out=.25)
    if w == 'axe':
        k = t.copy().both(-0.235, pole=(0.5, -0.8, 0.1), pin=(0, n)).clasped(-0.235, pin=(0, n))
        t = Take.mix(t, k, np.maximum(M.ramp(f, 2, 0), M.ramp(f, n - 5, n)), legs=0.0)
    return Played(m, f'{w}.kindle', taken(t, first, 31, 'match', about=SPARK, roll=0.0, line=0.5), props=['match'], marks={'props': 30})


def _gaze(k, p, most=34.0):
    """The head turned to look at the place `p`, its chin no lower than `most` degrees."""
    d = np.asarray(p, float) - (k.head_at()[0] + (0, 0.12, 0.08))
    yaw, pitch = np.degrees(np.arctan2(d[0], d[2])), -np.degrees(np.arctan2(d[1], np.hypot(d[0], d[2])))
    k.H = M.euler([(float(np.clip(pitch * 0.72, -30, most)), float(np.clip(yaw, -60, 60)) * 0.8, 0)])
    return k


# ---- as he walks on -----------------------------------------------------------------------------------------------------------------------------------

@lru_cache(None)
def walking():
    """What these three are laid over: square to the way he goes, his head up."""
    k = stance.ease('cane').copy()
    k.hips = np.array([[0.0, 0.90, 0.0]])
    k.B, k.T, k.C, k.H = (M.euler([v]) for v in ((1, 0, 0), (2, 0, 0), (4, 0, 0), (2, 0, 0)))
    return k


def belt(k, item, p, el=-70):
    """The hand at the pouches at the front of his belt, left of the buckle."""
    return holding(k, item, p, (0.175, 1.01 if item != 'gun' else 1.02, 0.205), (-6, el), (0.7, -0.3, -0.65))


def over_walk(cid, m, t, **kw):
    r = walking().boots()
    for s in 'RL':
        t.steps(s, r[s][0], [], out=.15)
    return Played(m, cid, t, **kw)


def drink():
    """The Laudanum: up from his belt with the thumb already off the cork, the neck of it to his lips and the head going back with it, one long pull, and the taste of it afterwards."""
    m = timing('cane', 'drink')
    n, it = m.frames, m.item
    b = walking()
    grip = np.array([0.0, -0.14, 0.02])
    H = lambda k, at, aim, pole=(0.85, -0.5, 0.1): holding(k, 'laudanum', grip, at, aim, pole)

    def lips(pitch, tip, lean, yaw=0.0):
        k = bent(b, C=(lean, yaw, 0), T=(lean * 0.5, yaw * 0.5, 0), H=(pitch, 0, 0))
        return holding(k, 'laudanum', MOUTH, head_point(k, LIPS)[0], (-5, tip), (0.85, -0.5, 0.15))

    keys = [(0, b), (4, belt(bent(b, C=(5, 4, 0), H=(15, 6, 0)), 'laudanum', grip, -78)), (9, H(bent(b, C=(1, 0, 0), H=(2, 2, 0)), (0.15, 1.42, 0.35), (-8, -38))), (13, lips(-8, 4, -2)),
            (17, lips(-22, 34, -5)), (it - 5, lips(-27, 44, -7)), (it - 2, lips(-31, 50, -8)), (it, lips(-26, 46, -5)), (it + 2, lips(-20, 32, -3)),
            (it + 6, H(bent(b, C=(5, -5, 2), H=(12, -11, 5)), (0.20, 1.36, 0.36), (6, -44))), (it + 10, H(bent(b, C=(5, 4, -1), H=(9, 9, -3)), (0.24, 1.15, 0.29), (4, -64))),
            (it + 14, belt(bent(b, C=(3, 2, 0), H=(4, -2, 0)), 'laudanum', grip, -80)), (n, b)]
    t = Take.keyed(n, run_on(keys, 'laudanum'), lag={k: 0.0 for k in ('hips', 'B', 'T', 'C', 'H', 'R', 'L', 'hand')})
    touch(t, 'laudanum', MOUTH, head_point(t, LIPS), M.bump(t.t, 11, 13, it + 2, it + 4))
    return over_walk('drink', m, taken(t, 4, it + 14, 'laudanum', about=MOUTH, line=0.8, quick=1.6), props=['laudanum'])


def inject():
    """West's Reagent: held to the light and flicked, then round to the vein behind his jaw with the elbow high and the head laid over; the plunger goes home, and it takes him like a blow."""
    m = timing('cane', 'inject')
    n, it = m.frames, m.item
    b = walking()
    grip = np.array([0.0, -0.11, 0.02])
    H = lambda k, at, aim, pole=(0.85, -0.5, 0.1): holding(k, 'syringe', grip, at, aim, pole)

    def neck(out, C, head, aim=(94, -14)):
        k = bent(b, C=C, T=(C[0] * 0.5, C[1] * 0.5, C[2] * 0.5), H=head)
        return holding(k, 'syringe', NEEDLE, head_point(k, VEIN)[0] - way(*aim) * out, aim, (0.8, 0.25, 0.1))

    keys = [(0, b), (4, belt(bent(b, C=(5, 4, 0), H=(15, 6, 0)), 'syringe', grip, -72)), (10, H(bent(b, C=(2, 2, 0), H=(4, 8, -2)), (0.17, 1.54, 0.36), (-10, 70))),
            (13, H(bent(b, C=(2, 2, 0), H=(4, 8, -2)), (0.17, 1.545, 0.36), (-10, 72))), (14.5, H(bent(b, C=(3, 2, 0), H=(6, 8, -2)), (0.165, 1.525, 0.365), (-4, 66))),
            (16.5, H(bent(b, C=(2, 2, 0), H=(4, 8, -2)), (0.17, 1.54, 0.36), (-10, 72))), (22, neck(0.05, (0, -6, 5), (0, -16, 15))), (25, neck(0.0, (0, -7, 6), (0, -18, 18))),
            (it - 2, neck(-0.012, (4, -8, 7), (5, -20, 20))), (it, neck(-0.016, (6, -8, 8), (9, -21, 21))), (it + 2, neck(-0.008, (-7, -2, 5), (-12, -10, 13))),
            (it + 6, H(bent(b, C=(-9, 4, 2), H=(-17, 5, 4)), (0.44, 1.50, 0.26), (-30, 30))), (it + 11, H(bent(b, C=(9, 2, -1), H=(15, -4, -2)), (0.40, 1.20, 0.26), (-20, -30))),
            (it + 17, belt(bent(b, C=(4, 2, 0), H=(6, 2, 0)), 'syringe', grip, -76)), (n, b)]
    t = Take.keyed(n, run_on(keys, 'syringe'), lag={k: 0.0 for k in ('hips', 'B', 'T', 'C', 'H', 'R', 'L', 'hand')})
    into = np.interp(t.t, [22, 25, it - 2, it, it + 2], [0.05, 0.0, -0.012, -0.016, -0.008])
    aim = way(94, -14)
    touch(t, 'syringe', NEEDLE, head_point(t, VEIN) - aim * into[:, None], M.bump(t.t, 20, 22, it + 2, it + 4))
    f = t.t.astype(float)
    shiver = np.exp(-np.maximum(f - it - 3, 0) / 7.0) * (f > it) * np.sin(2 * np.pi * (f - it) / 4.6)
    taken(t, 4, it + 17, 'syringe', about=NEEDLE, line=0.8, quick=1.6)
    t.add('C', np.stack([0.9 * shiver, 0 * f, 1.5 * shiver], -1)).add('H', np.stack([1.2 * shiver, 1.8 * shiver, 0 * f], -1))
    return over_walk('inject', m, t, props=['syringe'])


def reload():
    """Six rounds, by feel: the gun before his belt with its gate up, muzzle down, that elbow by his ribs, the right hand with the weapon stood up out of the way in it dipping once to the loops at his belt and thumbing them in, two
    and two and two, the drum turned on between; then a flick of the wrist to shut it and down to the leather."""
    m = timing('cane', 'reload')
    n, it = m.frames, m.item
    b = walking()
    grip = np.array([0.0, -0.10, 0.02])
    U = (112, 58)  # which way his weapon stands, up and out past his shoulder, clear of his hat

    def key(gun, aim, right, C, head, roll=90.0, blade=U, pole=(0.30, -0.90, -0.30)):
        k = bent(b, C=C, T=(C[0] * 0.5, C[1] * 0.5, 0), H=head)
        k = holding(k, 'gun', grip, gun, aim, pole, roll)
        stance.wrist(k, 'R', right, blade, (-20, 25), (-0.8, -0.55, -0.1))
        return k

    open_, gate = ((0.085, 1.150, 0.340), (28, -34)), 112.0  # (turned a little in his palm, the side he loads it from uppermost)
    feed = np.array([-0.092, 1.165, 0.305])
    keys = [(0, b), (5, key((0.19, 1.05, 0.21), (-8, -66), (-0.27, 1.10, 0.20), (6, 3, 0), (16, 8, 0), blade=(80, 30))),
            (12, key(*open_, (-0.215, 1.045, 0.175), (9, -4, 0), (27, -8, 0), gate, (110, 62))), (15, key(*open_, (-0.225, 1.035, 0.165), (9, -5, 0), (26, -10, 0), gate, (110, 62)))]
    for i, f0 in enumerate((21, 29, 37)):
        g = (open_[0], (28 - 3 * i, -34 + i))
        keys += [(f0, key(*g, feed, (10, 0, 0), (27, 6, 0), gate)), (f0 + 2, key((0.090, 1.143, 0.340), g[1], feed + (0.026, -0.008, 0.012), (11.5, 0, 0), (29, 7, 0), gate)),
                 (f0 + 5, key(*g, feed + (-0.012, 0.012, -0.004), (10, 0, 0), (27, 5, 0), gate))]
    keys += [(it - 2, key((0.08, 1.20, 0.335), (34, -26), (-0.17, 1.16, 0.24), (8, 0, 0), (24, 5, 0), 105.0)), (it, key((0.11, 1.245, 0.35), (4, 12), (-0.20, 1.17, 0.22), (4, 3, 0), (12, 5, 0))),
             (it + 5, key((0.12, 1.25, 0.36), (2, 18), (-0.23, 1.14, 0.21), (2, 2, 0), (4, 3, 0))), (it + 12, key((0.20, 1.08, 0.23), (-8, -58), (-0.28, 1.05, 0.16), (4, 4, 0), (8, 6, 0), blade=(80, 20))),
             (it + 17, key((0.185, 1.03, 0.20), (-6, -76), (-0.30, 1.00, 0.13), (5, 4, 0), (9, 6, 0), blade=(60, -20))), (n, b)]
    t = Take.keyed(n, keys, lag={k: 0.0 for k in ('hips', 'B', 'T', 'C', 'H', 'R', 'L', 'hand')})
    i = np.clip(np.arange(n + 1), 5, it + 13)  # (the game brings his right arm to it from his stride, and gives it back: here it is there from the first)
    for part in ('clav', 'wrist', 'pole', 'hand'):
        getattr(t, part)['R'] = getattr(t, part)['R'][i]
    t.hold = np.repeat(G.fist(G.TILT)[None], n + 1, 0)
    t.settle('R', roll=0.0, line=0.35, quick=1.6)
    return over_walk('reload', m, taken(t, 5, it + 17, 'gun', about=DRUM, roll=2.0, line=0.7, elbow=2.0, quick=2.5), props=['gun'], both=1)


def build():
    return [c for w in WEAPONS for c in (shoot(w), throw(w), scatter(w), kindle(w))] + [drink(), inject(), reload()]
