"""The quiet ones (2026-12-22): the sword-cane's blade put away when a fight is over (`cane.sheathe`), the kneel before an Elder Sign with whatever weapon he leans
on or lays by (`<weapon>.kneel`, the game reads it by how far down he is), and the two long acts of the last fights, the incantation out of the little black book and his ten seconds at the
Alert's wheel. What is held in two hands is put together by its own shape, the blade down the middle of its sheath, each hand on the wheel's rim."""
import numpy as np
import grip as G
from clipkit import Timing, timing, LENGTH
from clips import stance
from clips.items import run_on, turned, way
from model_arms import ends
from motion import maths as M
from motion.take import AT, SIDES, SIGN, Played, Take, through
from motion.wrist import MIRROR, bend
from grip import PINCH

WEAPONS = ('cane', 'axe', 'razor', 'cutlass', 'rapier')
COLLAR = 0.124  # how far down the sword-cane the sheath's mouth is when the blade is home (model_arms.py), and the blade's length to its point
POINT = 0.90


# ---- the sword-cane -----------------------------------------------------------------------------------------------------------------------------------

def sheathe():
    """The blade put away: the sheath held level before him in the palm of his left hand, its foot out past his thumb, the point laid into its mouth from the right and run home across him by
    the half, then the stick, whole again, set down beside his boot and his palm come over the knob."""
    n, home, up = 46, 22, 33
    m = Timing('cane', 'sheathe', {'frames': n})
    r, e = stance.ready('cane'), stance.ease('cane')
    f = np.arange(n + 1.0)
    to = (-72, -7)  # which way the sheath lies, its foot out to his left
    lip = np.array([0.0, 0.0, 0.02])  # the sheath's mouth, in its own frame

    def pair(k, mouth, depth, pole=(-0.6, -0.55, -0.5)):
        """Both hands: the sheath's mouth at a place, the blade `depth` metres down from the hilt at that mouth."""
        stance.wrist(k, 'L', mouth, to, None, (0.55, -0.8, -0.1))
        o, W, _ = k.held('L', 'sheath')
        k.put_wrist('L', k.wrist_at('L') + np.array([mouth]) - (o + W @ lip)).settle('L', hold='kept', roll=0.0, line=0.7, about=lip)
        o, W, _ = k.held('L', 'sheath')
        k.pole['R'] = np.einsum('nji,nj->ni', k.C, M.unit(np.array([pole], float)))
        k.hold = G.fist(np.array([20.0]))
        return k.carry(o + W @ (lip + [0, depth, -0.02]), W).settle('R', roll=0.0, line=4.0)

    look = lambda k, h: setattr(k, 'H', M.euler([h])) or k
    over = pair(look(turned(r, -22, 5, 0, hips=(0, 0.01, 0.0)), (12, 8, 0)), (0.20, 1.08, 0.33), POINT + 0.04)
    enter = pair(look(turned(r, -20, 6, 0, hips=(0, 0.015, 0.0)), (16, 10, 0)), (0.19, 1.08, 0.33), POINT - 0.03)
    seat = pair(look(turned(r, 6, 6, 0, hips=(0, 0.03, 0.005)), (15, 6, 0)), (0.10, 1.06, 0.34), COLLAR)
    lift = e.copy()
    lift.C, lift.H = M.euler([(5, -8, 0)]), M.euler([(8, -6, 0)])
    stance.wrist(lift, 'R', (-0.25, 1.06, 0.27), (30, -74), None, (-0.7, -0.5, -0.5)).settle('R', roll=0.0)
    stance.wrist(lift, 'L', (0.27, 1.02, 0.15), None, None, (0.7, -0.4, -0.6))
    t = Take.keyed(n, run_on([(0, r), (7, over), (9, enter), (home - 2, seat), (home + 2, seat.copy()), (up, lift), (n, e)], 'sheath'),
                   lag={k: 0.0 for k in ('hips', 'B', 'T', 'C', 'H', 'R', 'L', 'hand')}).calm('L').turn('L', 0, 7)
    has = M.ramp(f, home + 4, home)  # (the sheath in his left hand, until it is one stick)
    t.settle('L', hold='kept', roll=0.0, about=lip, line=0.1 + 0.6 * has, elbow=0.6, quick=2.0, pin=(0, n))
    # the blade kept in the sheath's line from when its point is in until it is home
    w = M.bump(f, 6, 9, home + 1, home + 5)
    depth = np.interp(f, [0, 7, 9, home - 2, n], [POINT + 0.04, POINT + 0.04, POINT - 0.03, COLLAR, COLLAR])
    o, W, _ = t.held('L', 'sheath')
    d, mouth = -W[:, :, 1], o + W @ lip
    o, W = t.weapon()
    at = o + W @ (0, 0, 0.02)
    W = M.along(W[0], M.unit(-W[:, :, 1] * (1 - w)[:, None] + d * w[:, None]))
    at += (mouth - d * depth[:, None] - at) * w[:, None]
    a = t.copy().carry(at - W @ (0, 0, 0.02), W).cut(0, up).settle('R', roll=0.0, line=1.0 + 60.0 * w[:up + 1], quick=2.0, pin=(0,))
    # then the whole stick let down to its place on the ground, and his palm come up over the knob of it
    b = t.cut(up, n)
    g = f[up:]
    o, W = a.weapon()
    foot = lambda o, W: o + W @ (0, -LENGTH['cane'], 0.02)
    o1, W1 = e.weapon()
    go = M.ramp(g, up, n - 5)[:, None]
    at = foot(o, W)[-1] * (1 - go) + foot(o1, W1)[0] * go
    W = M.along(W[-1], M.unit(-W[-1, :, 1] * (1 - go) - W1[0, :, 1] * go), W1[0])
    b.hold = M.between(np.repeat(a.hold[-1:], len(g), 0), np.repeat(e.hold, len(g), 0), M.ramp(g, up + 2, n - 1))
    for k in ('wrist', 'pole', 'hand'):
        getattr(b, k)['R'][0] = getattr(a, k)['R'][-1]
    b.carry(at - W @ (0, -LENGTH['cane'], 0.02), W).settle('R', hold='kept', roll=0.0, line=2.0, about=(0, -LENGTH['cane'], 0.02), quick=1.6, pin=(0, len(g) - 1))
    return Played(m, 'cane.sheathe', a.cut(0, up - 1).then(b), root=np.zeros((n + 1, 3)), props=['sheath'], drawn=True, marks={'props': home})


# ---- before an Elder Sign ------------------------------------------------------------------------------------------------------------------------------

BOWS = {'cane': (-0.02, 0.885, 0.46), 'cutlass': (-0.02, 0.725, 0.44), 'axe': (-0.02, 0.955, 0.46)}  # what he stands on the ground and bows over, and where the top of it is from his hips (their height off the ground)

OUT = {'cane': (0.05, 0.02), 'cutlass': (0.08, 0.10), 'axe': (0.05, 0.28)}  # how far up, and out before him, his hand takes it on the way there
OVER = {'cane': (4, 25), 'cutlass': (5, 22), 'axe': (1, 24)}  # the frames over which his palm goes from the grip to the top of it
PAST = {'axe': [(0.25, way(-10, 68)), (0.5, way(-20, 0)), (0.75, way(-20, -38))]}  # and by what it points on the way down


def foot_of(t, w):
    """(n,) how high the far end of the weapon in his right hand is."""
    o, W = t.weapon()
    return np.min([o[:, 1] + (W @ np.array(p, float))[:, 1] for p in ends(w)], axis=0)


def laid(t, go):
    """His left palm brought from where it hangs, by the share `go`, out round the front of his coat to lie over the back of the right hand, its fingers whichever way his wrist likes."""
    H, own = t.C @ t.hand['L'], G.palm() * MIRROR  # (as if it had there already what it will lie upon)
    W, at = H @ own, t.wrist_at('L') + H @ (G.PALM * [-1, 1, 1])
    R = t.C @ t.hand['R']
    on = t.wrist_at('R') + R @ (0.010, -0.066, 0.0)
    g = go[:, None]
    line = M.along(W[0], -W[:, :, 1] * (1 - g) + R[:, :, 0] * g)
    t.pole['L'] = M.unit(t.pole['L'] * (1 - g) + M.unit(np.array([[0.75, -0.65, 0.0]])) * g)
    return t.settle('L', thing=(at + (on - at) * g + np.stack([0.2 * go * (1 - go), 0.1 * go * (1 - go), 0.62 * go * (1 - go)], -1), line), hold='palm', roll=0.0, elbow=0.7, quick=1.4, pin=(0, 1, 2))


def gripped(t, go, w, under=0.114):
    """His left hand brought from where it hangs, by the share `go`, out round the front of his coat to close about the shaft `under` the top of what the other's palm is on, its thumb up."""
    H = t.C @ t.hand['L']
    own = H @ (G.fist(30.0) * MIRROR)  # (as if it had a stick in it already)
    o, W = t.weapon()
    at, on = t.wrist_at('L') + H @ (G.CENTRE * [-1, 1, 1]), o + W @ (G.knob(w) - [0, under, 0])
    g = go[:, None]
    hangs = -own[:, :, 1]
    whole = np.arccos(np.clip((hangs * W[:, :, 1]).sum(-1, keepdims=True), -0.999, 0.999))
    line = M.along(own[0], hangs * np.sin((1 - g) * whole) + W[:, :, 1] * np.sin(g * whole))  # (as evenly as it goes there: a straight way between the two would turn it nearly all at once)
    t.pole['L'] = M.unit(t.pole['L'] * (1 - g) + M.unit(np.array([[0.75, -0.65, 0.0]])) * g)
    return t.settle('L', thing=(at + (on - at) * g + np.stack([0.2 * go * (1 - go), 0.1 * go * (1 - go), 0.5 * go * (1 - go)], -1), line), roll=0.0, elbow=0.8, quick=1.4, slant=(-8.0, 55.0), rest=22.0, pin=(0, 1, 2))


def kneel(w):
    """Down on the right knee: the weapon stood on its point (or the axe on its head) before him, his palm on the top of it and the left hand about the shaft under that (over it, on a
    cutlass), his weight let down upon them, and last of all his brow bent to them; the razor's hand goes to his thigh, the rapier's down beside it with the point laid to the ground before him, and the other to his knee. Backward, as he gets up, his head comes up first and his hands stay where they are until he is half way up."""
    n = 54
    m = Timing(w, 'kneel', {'frames': n})
    f = np.arange(n + 1.0)
    e = stance.ease(w)
    body = Take.perform('kneel', through([(0, 1), (8, 7), (20, 20), (32, 32), (44, 45), (n, 57)], n), still=True, weapon=w)
    body.slide((-body.hips[0, 0], 0, -body.hips[0, 2]))
    down = M.ramp(f, 20, n - 4)
    body.add('spine', np.stack([9 * down, 0 * down, 0 * down], -1))
    body.H = M.between(M.between(body.H, M.euler(np.repeat([[9.0, 0.0, 0.0]], n + 1, 0)), 0.8), M.euler(np.repeat([[34.0, 0.0, 0.0]], n + 1, 0)), M.ramp(f, 29, n - 1))
    last = body.at([n])
    hips = last.hips[0] * [1, 0, 1]
    every = lambda v: np.repeat(np.asarray(v), n + 1, 0)

    # his arms as they hang while the rest of him begins to go down
    t = Take.mix(e.at(np.zeros(n + 1)), body, M.ramp(f, -1, 14), legs=M.ramp(f, 0, 14))
    bows = w in BOWS
    go = {'R': M.ramp(f, 3, 28), 'L': M.ramp(f, 8, 32)} if bows else {'R': M.ramp(f, 13, 32), 'L': M.ramp(f, 9, 32)}  # when each hand goes to its place, where it stays while he goes down behind it
    for s in SIDES:
        t.hand[s], t.pole[s], t.wrist[s] = every(e.hand[s]), every(e.pole[s]), every(e.wrist[s])
        t.clav[s] = M.between(every(e.clav[s]), every(last.clav[s]), go[s])
    t.hold = every(e.hold)
    o, W = t.weapon()
    at = o + np.einsum('nij,nj->ni', W, G.seat(t.hold, w))
    g = go['R'][:, None]

    if bows:
        top = hips + BOWS[w]
        d = way(-4, -np.degrees(np.arcsin((top[1] - 0.012) / (LENGTH[w] + G.KNOBS[w]))))
        last.hold = G.palm()[None]
        stand = M.look(d[None], np.array([[0.0, 0.0, 1.0]]))
        last.pole['R'] = np.einsum('nji,nj->ni', last.C, M.unit(np.array([[-0.8, -0.62, -0.1]])))
        last.carry(top - stand @ G.knob(w), stand).settle('R', hold='palm', roll=0.0, elbow=0.4)
        # the axe lifted off his shoulder and its head let down before him; the others a hand's breadth off the ground and set there
        past = PAST.get(w, [])
        lift, out = OUT[w]
        line = M.curve([(0, -W[0, :, 1]), *past, (1, d)], go['R']) - (W[:, :, 1] - W[0, :, 1]) * (1 - g)
        W = M.along(W[0], line)
        at = at + (top - at) * g + np.stack([0 * f, lift + 0 * f, out + 0 * f], -1) * (4 * g * (1 - g))
        # from his fist to under his palm by way of his fingers, as a hand goes over the top of a post: slid up till it lies along it, and then bent back
        t.hold = M.along(t.hold[0], M.curve([(0, -t.hold[0, :, 1]), (0.5, (0.30, -0.93, 0.20)), (1, -last.hold[0, :, 1])], M.ramp(f, *OVER[w])))
        t.pole['R'] = M.unit(t.pole['R'] + (last.pole['R'] - t.pole['R']) * g)
        put = lambda up: t.carry(at + up - np.einsum('nij,nj->ni', W, G.seat(t.hold, w)), W)
        put(0.0)
        for _ in range(2):  # nothing goes through the floor, and it stands on it at the last
            by = 0.012 - foot_of(t, w)
            at[:, 1] += np.maximum(by, 0) * (1 - M.ramp(f, 22, 29)) + by * M.ramp(f, 22, 29)
            put(0.0)
            t.settle('R', hold='palm' if w == 'cane' else 'kept', roll=0.0, line=1.0 + 3.0 * M.ramp(f, 18, 28), elbow=0.4, quick=1.8, pin=(0, 1, 2))
            W = t.weapon()[1]
        laid(t, go['L']) if w == 'cutlass' else gripped(t, go['L'], w)
    else:
        if w == 'razor':
            stance.wrist(last, 'R', hips + (-0.20, 0.60, 0.20), (20, -20), (30, 40), (-0.8, 0.0, -0.6)).settle('R', roll=0.3)
        else:
            place = hips + (-0.27, 0.60, 0.06)
            for _ in range(4):
                stance.wrist(last, 'R', place, (14, -np.degrees(np.arcsin((place[1] - 0.012) / LENGTH[w]))), None, (-0.7, -0.2, -0.7)).settle('R', roll=0.3)
                place[1] += 0.012 - float(foot_of(last, w)[0])
        o1, W1 = last.weapon()
        W = M.between(W, every(W1), go['R'])
        at = at + (o1 + W1[0] @ G.SEAT - at) * g + np.stack([0 * f, 0.12 * go['R'] * (1 - go['R']), 0 * f], -1)
        t.hold = M.between(t.hold, every(last.hold), go['R'])
        t.pole['R'] = M.unit(t.pole['R'] + (last.pole['R'] - t.pole['R']) * g)
        t.carry(at - W @ G.SEAT, W)
        low = np.maximum(0.012 - foot_of(t, w), 0)
        t.carry(at - W @ G.SEAT + np.stack([0 * low, low, 0 * low], -1), W).settle('R', roll=0.3, quick=1.5, pin=(0, 1, 2))
        if w == 'rapier':  # (its point on the ground at the last)
            t.put_wrist('R', t.wrist_at('R') + np.stack([0 * f, (0.012 - foot_of(t, w)) * M.ramp(f, 24, 32), 0 * f], -1))
        stance.wrist(last, 'L', hips + (0.12, 0.625, 0.40), None, None, (0.8, 0.1, -0.5))
        last.loose('L', bend=(-6.0, 0.0, 0.0))
        g = go['L'][:, None]
        turn = t.C @ t.hand['L']
        t.put_wrist('L', t.wrist_at('L') * (1 - g) + last.wrist_at('L') * g + np.stack([0 * f, 0.12 * go['L'] * (1 - go['L']), 0 * f], -1))
        hangs, near = t.wrist_at('L'), M.ramp(f, 0, 9)[:, None]
        t.within('L')  # (his knee is out of his reach until he is some way down: the hand waits over it)
        t.put_wrist('L', hangs * (1 - near) + t.wrist_at('L') * near)  # (and he begins as he stood, the arm hung to its length)
        t.hand['L'] = M.T(t.C) @ M.between(turn, every(last.C @ last.hand['L']), go['L'])
        t.pole['L'] = np.einsum('nji,nj->ni', t.C, M.unit(np.einsum('nij,nj->ni', t.C, t.pole['L']) * (1 - g) + (last.C[0] @ last.pole['L'][0]) * g))
        t.limber('L')
    return Played(m, f'{w}.kneel', t, root=np.zeros((n + 1, 3)), marks={})


# ---- the incantation ---------------------------------------------------------------------------------------------------------------------------------

def chant():
    """Read aloud from the little black book held open on his left palm: the other arm rises with his voice until he is reading to the sky, and comes down like a sentence on the thing before him."""
    m = timing('cane', 'chant')
    n = m.frames
    r = stance.ready('cane')
    f = np.arange(n + 1.0)

    def key(C, H, book, R, hips=(0, 0, 0), T=None):
        k = r.copy()
        k.shift([(0, hips)])
        T = T or (C[0] * 0.5, C[1] * 0.6, C[2] * 0.5)
        k.B, k.T, k.C, k.H = M.euler([(C[0] * 0.2, C[1] * 0.35 - 6, 0)]), M.euler([T]), M.euler([C]), M.euler([H])
        k.pole['L'] = np.einsum('nji,nj->ni', k.C, M.unit(np.array([[0.7, -0.7, -0.15]])))
        at, tip = book
        for _ in range(2):
            k.aim([(0, (4, -90 + tip, 4, tip))], s='L', item='book')
            o, W, _g = k.held('L', 'book')
            k.put_wrist('L', k.wrist_at('L') + np.array([at]) - (o + W @ np.array([0, -0.095, 0.09])))
        k.easy('L')
        stance.wrist(k, 'R', *R)
        return k

    low = ((0.05, 1.24, 0.40), 38)
    keys = [(0, r), (15, key((10, -8, 0), (25, 4, 0), low, ((-0.42, 1.00, 0.08), (40, -28), (110, -30), (-0.7, -0.4, -0.6)))),
            (42, key((9, -6, 0), (27, 3, 0), low, ((-0.50, 1.14, 0.14), (52, -8), (100, -40), (-0.6, -0.7, -0.4)))),
            (68, key((5, -8, 0), (22, 4, 0), ((0.05, 1.26, 0.40), 40), ((-0.54, 1.38, 0.14), (66, 24), (80, -50), (-0.5, -0.8, -0.3)))),
            (92, key((-3, -10, -2), (4, 6, 0), ((0.06, 1.31, 0.41), 44), ((-0.47, 1.78, 0.12), (62, 58), (60, -30), (-0.7, -0.5, -0.4)), (0, 0.02, -0.02))),
            (116, key((-10, -8, -3), (-20, 4, 0), ((0.07, 1.36, 0.42), 48), ((-0.27, 1.95, 0.12), (40, 78), (20, -10), (-0.8, -0.2, -0.4)), (0, 0.035, -0.035))),
            (132, key((-11, 6, 4), (-23, -3, 0), ((0.09, 1.37, 0.40), 48), ((-0.11, 1.89, 0.20), (-50, 74), (-20, -10), (-0.8, -0.1, -0.4)), (0.01, 0.035, -0.035))),
            (146, key((-13, -26, -4), (-14, 14, 0), ((0.12, 1.36, 0.36), 46), ((-0.42, 1.92, -0.16), (140, 62), (30, 20), (-0.8, -0.2, -0.5)), (0, 0.03, -0.055))),
            (155, key((14, 14, 2), (3, -4, 0), ((0.20, 1.20, 0.32), 40), ((-0.10, 1.44, 0.60), (-1, 1), (0, -89), (-0.7, -0.7, -0.1)), (0, -0.075, 0.09))),
            (166, key((13, 13, 2), (3, -4, 0), ((0.20, 1.18, 0.32), 38), ((-0.10, 1.43, 0.59), (-1, 0), (0, -89), (-0.7, -0.7, -0.1)), (0, -0.075, 0.085))), (n, r)]
    t = Take.keyed(n, keys, lag={'hips': -1.0, 'B': -1.0, 'T': -0.5, 'H': 0.0, 'R': 0.6, 'L': 0.0, 'hand': 1.2})
    voice = np.interp(f, [0, 20, 90, 140, 155, n], [0, 0.6, 1.0, 1.6, 0.4, 0])
    breath, shake = np.sin(2 * np.pi * f / 58), np.sin(2 * np.pi * f / 9.3) * np.sin(2 * np.pi * f / 37)
    t.add('C', np.stack([-1.1 * breath * voice, 0 * f, 0.5 * shake * voice], -1))
    t.reach('R', np.stack([0 * f, 0.012 * breath * voice, 0.006 * shake * voice], -1))
    b = r.boots()
    t.steps('R', b['R'][0], [(147, 154, -0.17, 0.30, -12, .12, 4), (168, n - 3, *b['R'][0], .05)], out=.2, heel=[(0, 5), (20, 2), (110, 16), (140, 22), (156, 0), (n, 5)])
    t.steps('L', b['L'][0], [], out=.15, heel=[(0, 0), (150, 0), (156, 16), (166, 14), (n - 4, 0)])
    t.settle('R', roll=0.4, line=0.7, quick=1.5, pin=(0, n))
    has = M.bump(f, 6, 14, n - 12, n - 4)
    t.settle('L', item='book', hold='kept', roll=1.5 * has, line=0.1 + 1.4 * has, about=(0, -0.095, 0.09), quick=1.5, pin=(0, n))
    return Played(m, 'chant', t, props=['book'])


# ---- at the wheel ------------------------------------------------------------------------------------------------------------------------------------

WHEEL, RIM = np.array([0.0, 1.16, 0.50]), 0.32  # the Alert's wheel, in his frame: before his belly, its rim at arm's length


def helm():
    """Set wide at the Alert's wheel, his eyes over the bows: the deck's roll and pitch are three slow swells that he rides with his hips, and he turns the wheel against them, hand over hand."""
    m = timing('cane', 'helm')
    n = m.frames
    f = np.arange(n + 1.0)
    step = lambda a, b: M.ramp(f, a, b)
    swell = lambda terms, late=0.0: sum(a * np.sin(2 * np.pi * (f - late) / p + h) for a, p, h in terms)
    at = step(6, 32) * (1 - step(n - 30, n - 4))  # at the wheel
    sea = step(14, 60) * (1 - step(n - 54, n - 8)) * (1 + 0.6 * np.exp(-((f - 215) / 28) ** 2) + 0.5 * np.exp(-((f - 425) / 30) ** 2))
    ROLL = [(5.0, 240, 0.7), (3.2, 160, 2.1), (1.8, 96, 4.0), (1.0, 60, 1.0)]
    roll, late = swell(ROLL) * sea, swell(ROLL, 9.0) * sea
    pitch = swell([(3.0, 160, 1.3), (2.0, 120, 0.2), (1.2, 96, 2.2)]) * sea
    heave = swell([(0.016, 120, 2.7), (0.009, 80, 0.4)]) * sea
    scan = swell([(1.0, 240, 0.3), (0.5, 120, 2.0), (0.25, 48, 1.0)]) * sea
    # the wheel: (frame, degrees it is put over by, which hand lets go to take it higher up after); they sum to nothing
    base, psi, slip, off, cur = {'R': 58.0, 'L': -58.0}, 0 * f, {s: 0 * f for s in SIDES}, {s: 0 * f for s in SIDES}, 0.0
    now = {'R': 0.0, 'L': 0.0}
    for a, d, s in [(66, 26, 'R'), (150, -20, 'L'), (232, 32, 'R'), (316, -26, 'L'), (392, 18, 'R'), (466, -30, 'L'), (498, 0, 'R')]:
        psi = psi + d * step(a, a + 22)
        cur += d
        slip[s] = slip[s] + (-cur * 0.85 - now[s]) * step(a + 25, a + 38)
        off[s] = np.maximum(off[s], 0.07 * np.sin(np.pi * np.clip((f - a - 25) / 13, 0, 1)))
        now[s] = -cur * 0.85
    work = np.gradient(psi)
    k = stance.ease('cane').at(np.zeros(n + 1))
    t = k.copy()
    Z = 0 * f
    t.hips = np.stack([-0.012 * roll, 0.812 + heave, -0.02 + 0.008 * pitch], -1)
    t.B = M.euler(np.stack([4 + 0.5 * pitch, 2.4 * work, -0.6 * roll], -1))
    t.T = M.euler(np.stack([8 + 0.6 * pitch, 4.5 * work + 1.5 * scan, -0.35 * late - 1.6 * work], -1))
    t.C = M.euler(np.stack([13 + 0.7 * pitch, 7.0 * work + 2.5 * scan, 0.15 * late - 3.2 * work], -1))
    t.H = M.euler(np.stack([1 + 0.4 * pitch, 15 * scan, 0.45 * roll], -1))
    for s in SIDES:
        a = np.radians(base[s] + psi + slip[s])
        out = np.stack([-np.sin(a), np.cos(a), Z], -1)
        run = np.stack([-np.cos(a), -np.sin(a), Z], -1) * (1 if s == 'R' else -1)  # the rim's way, down and round
        rim = WHEEL + out * (RIM + 0.4 * off[s])[:, None] + np.stack([Z, Z, -off[s]], -1)
        # the fist closed on the rim, the knuckles over its far side and the back of the hand up along the forearm
        so = t.shoulder(s)
        fore = M.unit(rim - so + np.array([0.0, 0.22, 0.0]))
        fingers = M.unit(fore - run * (fore * run).sum(-1, keepdims=True))
        t.hand[s] = M.T(t.C) @ M.look(fingers, -run)
        t.pole[s] = np.einsum('nji,nj->ni', t.C, np.repeat([M.unit(np.array([SIGN[s] * 0.75, -0.65, -0.1]))], n + 1, 0))
        t.put_wrist(s, rim - (t.C @ t.hand[s]) @ (G.CENTRE * [-SIGN[s] if s == 'R' else -1, 1, 1]))
        t.settle(s, thing=(rim, M.look(-run, fingers)), roll=0.0, elbow=0.6, quick=1.5, slant=(-10.0, 40.0), rest=18.0)
    t = Take.mix(k, t, at)
    t.steps('R', stance.ease('cane').boots()['R'][0], [(9, 22, -0.24, 0.10, -18, .05), (426, 435, -0.27, 0.12, -20, .035), (518, 527, -0.24, 0.10, -18, .035), (574, 588, *stance.ease('cane').boots()['R'][0], .05)], out=.3)
    t.steps('L', stance.ease('cane').boots()['L'][0], [(3, 16, 0.23, -0.10, 18, .05), (258, 266, 0.26, -0.08, 20, .035), (500, 508, 0.23, -0.10, 18, .035), (566, 580, *stance.ease('cane').boots()['L'][0], .05)], out=.3)
    return Played(m, 'helm', t, bare=1)


# ---- what is given him --------------------------------------------------------------------------------------------------------------------------------

def take():
    """His free hand held out before him, open, the palm up, his head bent to it: the silver key at the last. The game reads it by how far it is out, his left arm, his head and his ribs alone."""
    n = 30
    r = stance.ease('cane')
    k = r.copy()
    k.shift([(0, (0, -0.004, 0.006))])
    k.T, k.C, k.H = M.euler([(3, -4, 0)]), M.euler([(7, -9, 0)]), M.euler([(23, 5, 2)])
    k.put_wrist('L', np.array([[0.185, 1.235, 0.285]]))
    fingers, up = M.unit(np.array([-0.15, 0.16, 0.90])), np.array([-0.35, 0.85, -0.30])
    x = -M.unit(up - fingers * (up @ fingers))
    k.hand['L'] = M.T(k.C) @ np.stack([x, -fingers, np.cross(x, -fingers)], -1)[None]
    k.pole['L'] = np.einsum('nji,nj->ni', k.C, M.unit(np.array([[0.55, -0.8, -0.25]])))
    k.elbowed('L')
    t = Take.keyed(n, [(0, r), (n, k)], lag={'H': 0.0, 'L': 0.0, 'hand': 1.5})
    return Played(Timing('cane', 'take', {'frames': n}), 'take', t.elbowed('L', pin=(0, n)))


# ---- the turnings of the silver key -------------------------------------------------------------------------------------------------------------------

STROKES, ROOM = 9, 20.0  # how many there are, and the frames each has of the hold of three seconds; they fall where src/data/held.ts `strokeAt` has their notes
FALLS = (np.arange(STROKES) + 0.3) * ROOM


def turnings():
    """The nine turnings of the silver key, shown to the Guide: his free hand comes up before him, holding a key up to the one it is shown to by the bow, between thumb and finger, and turns it, wrist first; the forearm
    is carried after the wrist, the shoulder after the forearm, and his ribs and his head a little, so that by the ninth the whole of him turns it. Between two the hand goes back round the bow
    and the key does not. The ninth is not taken back: it is held, and the arm comes down out of it. The game reads it by how much of the hold has run (render/turningHand.ts), his left arm,
    his head and his ribs alone."""
    n = 248
    f = np.arange(n + 1.0)
    r = stance.ease('cane')
    k = r.copy()
    k.shift([(0, (0, -0.004, 0.008))])
    k.T, k.C, k.H = M.euler([(3, -5, 0)]), M.euler([(5, -11, 0)]), M.euler([(11, 1, 1)])
    k.put_wrist('L', np.array([[0.110, 1.450, 0.480]]))
    k.pole['L'] = np.einsum('nji,nj->ni', k.C, M.unit(np.array([[0.40, -0.90, 0.0]])))
    t = Take.keyed(n, [(0, r), (15, k), (188, k), (n - 4, r), (n, r)], lag={'T': 1.0, 'C': 2.0, 'H': 1.0, 'L': 0.0, 'hand': 1.5})

    def carried(late, over, back, hold=8.0):
        """0 before a turning and 1 at its end, and 0 again as the hand goes back for the next: `late` frames after the note, `over` so many; the ninth stays until the arm is on its way down."""
        out = 0 * f
        for i, s in enumerate(FALLS):
            on = M.smooth((f - s - late + 2) / over)
            off = 1 - M.smooth((f - s - late - hold) / back) if i < STROKES - 1 else 1 - M.smooth((f - 192 - late) / 30)
            out = np.maximum(out, on * off * (0.78 + 0.22 * i / (STROKES - 1) + 0.12 * (i == STROKES - 1)))
        return out

    up = M.smooth(f / 14) * (1 - M.smooth((f - 196) / 42))  # how far the hand is about the key
    fore, arm, ribs, head = carried(1.5, 8, 10), carried(3, 9, 10.5), carried(4.5, 10, 11), carried(6, 11, 11)
    wrist_ = carried(0, 6, 9)
    # the elbow is lifted out after the wrist, the shoulder after that
    t.pole['L'] = M.unit(t.pole['L'] + np.stack([0.30 * arm, 0.42 * arm, 0 * f], -1) * up[:, None])
    t.clav['L'] = M.euler(np.stack([0 * f, -3.0 * ribs * up, 3.5 * arm * up], -1)) @ t.clav['L']
    t.add('C', np.stack([0.9 * ribs, -2.6 * ribs, -1.0 * ribs], -1) * up[:, None])
    t.add('H', np.stack([1.6 * head, 0 * f, -1.4 * head], -1) * up[:, None])
    had, on = t.copy(), M.smooth(f / 13) * (1 - M.smooth((f - 200) / 42))
    at = lambda: t.wrist_at('L') + np.einsum('nij,j->ni', t.C @ t.hand['L'], PINCH * [-1, 1, 1])
    for _ in range(4):  # the bow of the key stays where it is, and his hand goes round it
        bend(t, 'L', 4 - 8 * fore, 3 + 5 * wrist_, -36 + 92 * wrist_)
        still = at()[22] + np.stack([-0.006 * fore, -0.010 * fore + 0.010 * arm, 0.016 * arm], -1)
        t.put_wrist('L', t.wrist_at('L') + (still - at()) * (0.8 * on * (f > 14))[:, None])
    t.hand['L'] = M.between(had.hand['L'], t.hand['L'], on)
    return Played(Timing('cane', 'turnings', {'frames': n}), 'turnings', t.elbowed('L', pin=(0, n), quick=2.0))


def build():
    return [sheathe(), *(kneel(w) for w in WEAPONS), chant(), helm(), take(), turnings()]
