"""How he goes and how he stands (2026-12-22): for each weapon a walk, a run and a sprint of his whole body, a rest, and the stance he fights from, as loops.

A gait is made from CC0 performances (motion/CREDITS.md), its legs carried over the ground so that a boot goes back at exactly the speed the ground does for as long as it is down
(`treadmill`): the game scales the length of the stride to his pace and turns it to the way he goes (src/render/playerGait.ts), and nothing slides. A loop begins as the right heel
strikes, the left's half way on. `stride` is the ground one cycle covers as it is baked, `stance` the share of it a boot is down.
"""
from functools import lru_cache
import numpy as np
from scipy.interpolate import PchipInterpolator
import grip as G
from clipkit import Timing
from clips import stance as St
from motion import maths as M
from motion import wrist
from motion.take import AT, BALL, SIDES, SIGN, Played, Source, Take, F, arm_frames, two_bone

TAU = 2 * np.pi
GAITS = {  # samples of a cycle (the game reads between them), the ground it covers, the share of it a boot is down, how fast he goes by it (m/s)
    'walk': dict(n=48, stride=1.46, stance=0.60, speed=1.4),
    'run': dict(n=36, stride=2.80, stance=0.31, speed=4.2),
    'sprint': dict(n=36, stride=3.72, stance=0.225, speed=6.4),
}
ROLL = {  # how a boot goes over the ground it stands on: (the share of its stance gone, degrees its heel is up, or its toe where less than none). A walk and a run come down on the heel and
    # stand flat under him till he is past it, a sprint comes down on the ball with the heel hardly touching; each is left from the toes
    'walk': [(-0.10, -17), (0, -16), (0.13, 0), (0.5, 1), (0.68, 9), (0.84, 25), (1.0, 50)],
    'run': [(-0.12, -14), (0, -12), (0.18, 0), (0.48, 2), (0.66, 14), (0.84, 36), (1.0, 58)],
    'sprint': [(-0.15, 2), (0, 4), (0.25, 6), (0.45, 9), (0.65, 24), (0.83, 44), (1.0, 62)],
}


def cycle(name, n, shift=0.0, weapon='cane'):
    """A source loop from its right heel's strike, `shift` of a cycle on."""
    s = Source(name)
    return Take.perform(name, (np.arange(n) / n + 0.5 + shift) * s.last, loop=True, weapon=weapon)


def need(t):
    """(n,) how far each frame's hips would have to come down for both legs to reach their boots (Take.cap)."""
    return np.max([(t.hips + t.B @ AT['leg' + s])[:, 1] - t.ankle[s][:, 1] - np.sqrt(np.maximum(0.822 ** 2 - ((t.ankle[s] - t.hips - t.B @ AT['leg' + s])[:, [0, 2]] ** 2).sum(-1), 0.03))
                   for s in SIDES], axis=0)


def centred(t):
    """The strides set under him where his legs reach them with the least dip of the hips."""
    best = min(np.arange(-0.26, 0.10, 0.01), key=lambda dz: float((np.maximum(need(moved(t, dz)), 0) ** 2).sum()))
    return moved(t, best)


def moved(t, dz):
    t = t.copy()
    for s in SIDES:
        t.ankle[s] = t.ankle[s] + (0, 0, dz)
    return t


def rolled(t, s, first, stance, keys, before=0.5, after=0.32):
    """The boot `s` rolled over the ground as `keys` say (ROLL) from its strike at the share `first` of the cycle, the performance's own swing come back to over the shares `after` its stance
    and left over those `before` the next."""
    n = t.n
    u = ((np.arange(n) / n - first) % 1.0) / stance  # 0 to 1 while it stands, and on through the swing...
    v = np.where(u > 1 + (1 / stance - 1) / 2, u - 1 / stance, u)  # ...whose second half is reckoned back from the strike
    before, after = min(before, (1 / stance - 1) / 2), min(after, (1 / stance - 1) / 2)
    k = np.array(keys, float)
    pitch = PchipInterpolator(k[:, 0], k[:, 1])(np.clip(v, k[0, 0], k[-1, 0]))
    w = np.where(v < 0, M.ramp(v, -before, -0.05), np.where(v > 1, M.ramp(v, 1 + after, 1), 1.0))
    e = M.euler_of(t.foot[s])
    e[:, 0] += (pitch - e[:, 0]) * w
    e[:, 2] *= 1 - w
    t.foot[s] = M.euler(e)
    t.toe[s] = t.toe[s] + (np.clip(pitch, 0, 58) * M.ramp(v, 1.45, 1) - t.toe[s]) * w  # the toes flat while the heel is up, and uncurling as he leaves them
    return t


def leg_line(t, s):
    """(the hip, how far the ankle is from it) at each frame."""
    hip = t.hips + t.B @ AT['leg' + s]
    return hip, np.linalg.norm(t.ankle[s] - hip, axis=1)


def soft(d, first, most):
    """A leg's length `d` come to no more than `most`, more and more slowly from `first` on: a knee straightens without a snap."""
    return np.where(d < first, d, first + (most - first) * (1 - np.exp(-(np.maximum(d, first) - first) / (most - first))))


def push(t, most=20.0, first=0.775, straight=0.815):
    """The heel of the boot he leaves comes up as much further as its leg asks, the toes staying down."""
    for s in SIDES:
        hip, d = leg_line(t, s)
        on = (t.low(s) < 0.02) & (t.ankle[s][:, 2] < hip[:, 2])
        ball = t.ankle[s] + t.foot[s] @ BALL
        want = soft(d, first, straight)
        more = np.zeros(t.n)
        for i in np.flatnonzero(on):
            for a in np.arange(0, most + 1, 1.0):
                if np.linalg.norm(ball[i] - t.foot[s][i] @ M.euler([(a, 0, 0)])[0] @ BALL - hip[i]) < want[i]:
                    break
            more[i] = a
        k = np.hanning(11)[1:-1]
        more = np.convolve(np.pad(more, 4, mode='wrap'), k / k.sum(), mode='valid')
        t.foot[s] = t.foot[s] @ M.euler(np.stack([more, 0 * more, 0 * more], -1))
        t.ankle[s] = ball - t.foot[s] @ BALL
        t.toe[s] = np.minimum(60.0, t.toe[s] + more)
    return t


def eased(t, r=2):
    """While a boot is off the ground its leg lengthens and shortens smoothly, and is never quite straight."""
    for s in SIDES:
        hip, d = leg_line(t, s)
        k = np.hanning(2 * r + 3)[1:-1]
        want = np.minimum(np.convolve(np.pad(soft(d, 0.78, 0.818), r, mode='wrap'), k / k.sum(), mode='valid'), 0.816)
        want = d + (want - d) * M.ramp(t.low(s), 0.004, 0.034)
        t.ankle[s] = hip + (t.ankle[s] - hip) * (want / d)[:, None]
    return t


def treadmill(t, gait, wide=None, clear=0.045):
    """The boots made to go back with the ground while they are down, the stance's share of the cycle from each one's strike; `wide`: how far from the middle each is set."""
    n, stride, stance = t.n, GAITS[gait]['stride'], GAITS[gait]['stance']
    for s, first in (('R', 0.0), ('L', 0.5)):
        rolled(t, s, first, stance, ROLL[gait])
    three = t.then(t).then(t)
    z = np.zeros((3 * n, 3))
    z[:, 2] = np.arange(3 * n) * stride / n
    three.slide(z)
    for side, first in (('R', 0.0), ('L', 0.5)):
        spans = []
        for k in range(-1, 4):
            a, b = (k + first) * n, (k + first + stance) * n
            if b > 1 and a < 3 * n - 2:
                a, b = max(0, int(round(a))), min(3 * n - 1, int(round(b)))
                to = None
                spans.append((a, b, to))
        if wide is not None:
            x = SIGN[side] * wide
            three.ankle[side][:, 0] += (x - np.mean(three.ankle[side][n:2 * n, 0])) * 0.8
        three.plant(side, spans, clear=clear)
    three.slide(-z)
    return eased(centred(push(centred(three.cut(n, 2 * n - 1)))).cap(True))


def wave(n, mean, amp, at=0.0, twice=0.0, at2=0.0):
    """(n, k) through one cycle: `mean`, `amp` once round (its top at the share `at` of it), `twice` twice round."""
    p = np.arange(n) / n
    mean, amp, twice = (np.asarray(v, float) * np.ones(np.shape(mean)) for v in (mean, amp, twice))
    return mean + np.cos(TAU * (p - at))[:, None] * amp + np.cos(2 * TAU * (p - at2))[:, None] * twice


def arm(t, side, off, pole=None, share=0.5):
    """The wrist at `off` (n, 3) from the shoulder, in his actor's axes turned by the `share` of the way his ribs are turned."""
    yaw = M.euler_of(t.C)[:, 1] * share
    R = M.euler(np.stack([0 * yaw, yaw, 0 * yaw], -1))
    if pole is not None:
        t.pole[side] = np.einsum('nji,nj->ni', t.C, np.einsum('nij,nj->ni', R, M.unit(np.broadcast_to(np.asarray(pole, float), (t.n, 3)))))
    return t.put_wrist(side, t.shoulder(side) + np.einsum('nij,nj->ni', R, np.broadcast_to(off, (t.n, 3))))


def even(t, k=0.5):
    """One step made as like the other as `k` says (0.5: the left the right's own, half a cycle on), and the arms left as they were."""
    other = t.mirrored().at((np.arange(t.n) + t.n / 2) % t.n, loop=True)
    out = Take.mix(t, other, k)
    for f in ('clav', 'wrist', 'pole', 'hand'):
        setattr(out, f, {s: getattr(t, f)[s].copy() for s in SIDES})
    return out


def bob(t, k):
    """The rise and fall of his hips made `k` of what it was."""
    y = t.hips[:, 1]
    t.hips[:, 1] = y.mean() + (y - y.mean()) * k
    return t


@lru_cache(None)
def legs(gait):
    """The body of a gait, both arms swinging free."""
    g = GAITS[gait]
    n = g['n']
    if gait == 'walk':
        t = cycle('walk-relaxed', n, 0.02)
        t.shift([(0, (0, 0.012, 0))])
        t.add('spine', (3, 0, 0))
        return past_lamp(swinging(treadmill(bob(even(t, 0.4), 2.5), gait, wide=0.085, clear=0.03)))
    if gait == 'run':
        a, b = cycle('polearm-run', n, 0.045), cycle('sprint', n, 0.03)
        t = Take.mix(a, b, 0.5)
        free = Take.mix(cycle('jog', n, 0.0), b, 0.6)
        for s in SIDES:
            for k in ('clav', 'wrist', 'pole', 'hand'):
                getattr(t, k)[s] = getattr(free, k)[s].copy()
        St.upright(t, 0.12)
        t.shift([(0, (0, 0.02, 0))])
        t.H = level(t, 0.8)
        return loose(treadmill(bob(even(t), 0.7), gait, wide=0.075, clear=0.07), 'L', gait)
    t = cycle('sprint', n, 0.03)
    St.upright(t, 0.12)
    t.H = level(t, 0.7)
    return loose(treadmill(bob(even(t), 0.42), gait, wide=0.06, clear=0.09), 'L', gait)


SLACK = {'walk': ((0.9, 1.9), 0.25), 'run': ((3.3, 4.8), 0.7), 'sprint': ((4.0, 5.8), 0.8)}  # how fast the hand would rock of itself (wrist.trailing), and how soon it would stop: the faster he goes the firmer he has it


HEFT = {'walk': ((1.9, 2.9), 0.35), 'run': ((4.8, 6.4), 0.8), 'sprint': ((6.4, 8.4), 0.9)}  # the same of the hand that has a weapon in it: closed, and so a good deal firmer
HUNG = {'walk': (9, 3, 44), 'run': (12, 4, 20), 'sprint': (8, 4, 14)}  # and what it comes back to (wrist.of): hanging, the back of it turned half ahead; running, the palms in


def loose(t, side, gait, **kw):
    """An empty hand at the end of a swinging arm: it hangs from the wrist, goes after the forearm and past it, and never holds itself in line with it."""
    g = GAITS[gait]
    stiff, damp = SLACK[gait]
    wrist.bend(t, side, *HUNG[gait])
    return t.trailing(side, g['stride'] / g['speed'], **{'stiff': stiff, 'damp': damp, 'roll': 0.3, **kw}).limber(side)


def swinging(t):
    """The free arm of a walk: it hangs and swings from the shoulder with the other leg, the elbow giving a moment after and the hand after that. It swings as a loose arm does, in a little before
    him and out behind, and so goes round the outside of the lantern at his hip: clear of his ribs all the way, and never drawn up to be carried over it."""
    n = t.n
    p = np.arange(n) / n
    top = lambda late: np.cos(TAU * (p - 0.02 - late))
    upper = 5 + 16 * top(0)  # degrees each bone is ahead of hanging straight down...
    fore = upper + 19 + 9 * top(0.08)
    out = np.radians(np.stack([19 - 4 * top(0), 17 - 8 * top(0.04)], -1))  # ...and how far out of it
    way = lambda a, o: np.stack([np.sin(o), -np.cos(np.radians(a)) * np.cos(o), np.sin(np.radians(a)) * np.cos(o)], -1)
    u, f = way(upper, out[:, 0]), way(fore, out[:, 1])
    arm(t, 'L', F.UPPER * u + F.FORE * f, share=0.35)
    R = turned(t, 0.35)
    t.pole['L'] = np.einsum('nji,njk,nk->ni', t.C, R, M.unit(u - f))
    return loose(t, 'L', 'walk')


LAMP = np.array([0.29, -0.005, 0.02])  # where the lantern hangs from, from his hips in his waist's own frame (frame.py), and the cage's half breadth and how far under that its top is
CAGE = (0.072, 0.095)


def past_lamp(t):
    """The free hand taken clear of the lantern at his hip, not through it, by as much as its fingers would be in the cage: out past the side of it, or up over it, whichever is the nearer."""
    n = t.n
    top = t.hips + np.einsum('nij,j->ni', t.T, LAMP) - (0, CAGE[1], 0)
    k = np.hanning(13)[1:-1]
    k /= k.sum()

    def eased(v):
        wide = np.max([np.roll(v, s) for s in range(-3, 4)], axis=0)
        return np.array([np.sum(k * np.roll(wide, 5 - i)[:len(k)]) for i in range(n)])

    for _ in range(6):
        H = t.C @ t.hand['L']
        up, aside = np.zeros(n), np.zeros(n)
        for down, curl in zip(np.linspace(0.06, 0.17, 6), (0, 0.004, 0.012, 0.024, 0.038, 0.05)):  # (slack fingers hang in toward the palm, and the cage)
            p = t.wrist_at('L') + H @ np.array([-curl, -down, 0.0]) - top
            over, by = np.maximum(0.012 - p[:, 1], 0), np.maximum(CAGE[0] + 0.035 - np.hypot(p[:, 0], p[:, 2]), 0)
            out = (p[:, 0] > 0.02) & (by < over)
            up = np.maximum(up, np.where(out, 0, np.clip(by / 0.03, 0, 1) * over))
            aside = np.maximum(aside, np.where(out, by, 0))
        if max(up.max(), aside.max()) < 0.002:
            break
        up, aside = eased(up), eased(aside)
        t.reach('L', np.stack([aside + 0.3 * up, up, 0 * up], -1))
    return t


def level(t, k):
    """His head held `k` of the way to level and ahead."""
    e = M.euler_of(t.H)
    return M.euler(e * (1 - k))


# ---- what is in his right hand as he goes ----------------------------------------------------------------------------------------------------------------

def steady(t, k):
    """The ribs' swing against the hips lessened by `k`: a weight on the shoulder or a long blade held out quiets it. The free arm keeps its swing."""
    e = M.euler_of(t.C)
    mean = e[:, 1].mean()
    was = t.C.copy()
    e[:, 1] = mean + (e[:, 1] - mean) * (1 - k)
    t.C = M.euler(e)
    back = M.T(t.C) @ was
    for f in ('wrist', 'pole'):
        getattr(t, f)['L'] = np.einsum('nij,nj->ni', back, getattr(t, f)['L'])
    t.hand['L'] = back @ t.hand['L']
    return t


def forearm(t, s):
    """(n, 3, 3) the forearm's frame."""
    So, Wa = t.shoulder(s), t.wrist_at(s)
    E, A, _, n = two_bone(So, Wa, F.UPPER, F.FORE, np.einsum('nij,nj->ni', t.C, t.pole[s]))
    return arm_frames(So, E, A, n)[1]


def low_hand(t, off, swing, blade, at=0.53, pole=(-0.45, -0.15, -0.9), share=0.45, quiet=0.0, follow=0.75, lag=0.06, give=3.0):
    """The right hand low at his side with the weapon trailing from it: at `off` from the shoulder, swinging by `swing` as the left boot leads. The wrist is set where it takes the weapon
    pointing `blade` (az, el) easily with the arm half way through its swing, and keeps that turn: the point swings with the forearm (`follow` of the way, `lag` of a cycle late), and gives
    `give` degrees with each footfall."""
    if quiet:
        steady(t, quiet)
    n = t.n
    arm(t, 'R', wave(n, off, swing, at), pole=pole, share=share)
    mid = t.cut(0, 0)
    mid.C = M.euler([(M.euler_of(t.C)[:, 0].mean(), 0, 0)])
    mid.put_wrist('R', mid.shoulder('R') + np.asarray(off, float))
    mid.pole['R'] = np.einsum('nji,nj->ni', mid.C, M.unit(np.array([pole], float)))
    mid.aim([(0, blade)]).settle('R', roll=0.2)
    t.hold = np.repeat(mid.hold, n, 0)
    turn = M.T(forearm(mid, 'R')) @ mid.C @ mid.hand['R']
    t.pole['R'] = np.einsum('nji,nj->ni', t.C, np.einsum('nij,j->ni', turned(t, share), np.einsum('ij,j->i', mid.C[0], mid.pole['R'][0])))
    late = np.roll(np.arange(n), int(round(lag * n)))
    swung = forearm(t, 'R')[late] @ turn
    fixed = np.repeat((mid.C @ mid.hand['R']), n, 0)
    w = M.between(fixed, swung, follow)
    dip = give * np.cos(2 * TAU * (np.arange(n) / n - 0.15))
    w = M.euler(np.stack([dip, 0 * dip, 0 * dip], -1)) @ w
    t.hand['R'] = M.T(t.C) @ w
    return t.settle('R', loop=True, elbow=2.0, rest=slant_of(mid))


def slant_of(t):
    """How far below square the weapon lies in his fist at a take's first frame (grip.fist)."""
    return float(np.degrees(np.arctan2(t.hold[0, 1, 1], -t.hold[0, 2, 1])))


def turned(t, share):
    """(n, 3, 3): the `share` of the way his ribs are turned about the upright."""
    y = M.euler_of(t.C)[:, 1] * share
    return M.euler(np.stack([0 * y, y, 0 * y], -1))


def shouldered(t, bounce=1.0):
    """The axe over his right shoulder, his hand on the haft before the collarbone with the elbow down under it, the haft let lie back in a slack fist; it gives with each footfall."""
    n = t.n
    steady(t, 0.45)
    p = np.arange(n) / n
    give = bounce * np.cos(2 * TAU * (p - 0.17))
    at = np.array([-0.045, -0.085, 0.222]) + np.stack([0 * p, -0.006 * give, 0.004 * give], -1)
    t.wrist['R'] = at
    t.pole['R'] = np.tile(M.unit(np.array([-0.35, -0.90, -0.15])), (n, 1))
    d = np.stack([0.03 + 0 * p, 0.42 + 0.045 * give, -0.905 + 0 * p], -1)  # up and back over the shoulder, in the ribs' own frame
    t.hold = np.repeat(G.fist(0.0)[None], n, 0)
    hold(t, 'R', d, np.tile([0.0, 0.905, 0.42], (n, 1)))
    return t.settle('R', loop=n > 1, line=2.0, slant=(G.TILTS[0], 40.0), rest=0.0)


def hold(t, s, way, edge):
    """The weapon turned to run `way` with its edge toward `edge`, both (n, 3) in the ribs' own frame."""
    _, _, g = t.held(s)
    t.hand[s] = M.look(M.unit(way), M.unit(edge)) @ M.T(g)
    return t


def stick(t, stride):
    """The sword-cane as the walking-stick it passes for: set down before him as his left heel strikes, passed, and swung on."""
    n, p = t.n, np.arange(t.n) / t.n
    q = (p - 0.50) % 1.0
    down, ahead = 0.52, 0.40
    u = np.clip((q - down) / (1 - down), 0, 1)
    z = np.where(q < down, ahead - stride * q, ahead - stride * down + stride * down * M.smooth(u))
    y = 0.012 + 0.055 * np.sin(np.pi * u) ** 1.3
    x = -0.36 - 0.05 * np.sin(np.pi * u)
    tip = np.stack([x, y, z], -1)
    knob = wave(n, (-0.33, 0.0, 0.17), (0.0, 0.0, 0.09), 0.52)
    L = 0.94 + G.KNOBS['cane']
    d = tip - knob
    knob[:, 1] = tip[:, 1] + np.sqrt(np.maximum(L * L - d[:, 0] ** 2 - d[:, 2] ** 2, 0.5))
    t.pole['R'] = np.einsum('nji,j->ni', t.C, M.unit(np.array([-0.55, -0.2, -0.8])))
    return t.lean_on(tip, knob, loop=True)


def cane(t, g):
    if g == 'walk':
        return stick(t, GAITS[g]['stride'])
    if g == 'run':
        return low_hand(t, (-0.15, -0.42, 0.08), (0.02, 0.025, 0.095), (30, -10), quiet=0.25)
    return low_hand(t, (-0.16, -0.39, 0.08), (0.03, 0.05, 0.14), (32, -4), quiet=0.3)


def axe(t, g):
    return shouldered(t, {'walk': 0.6, 'run': 1.0, 'sprint': 1.3}[g])


def razor(t, g):
    """So light he swings his arms as he would without it, the blade lying back along his wrist."""
    if g == 'walk':
        return low_hand(t, (-0.09, -0.52, 0.03), (0.0, 0.01, 0.13), (24, -58), share=0.3, follow=1.0, give=0.0)
    return t.settle('R', loop=True, roll=0.4, line=0.3)


def cutlass(t, g):
    if g == 'walk':
        return low_hand(t, (-0.14, -0.50, 0.02), (0.01, 0.01, 0.09), (66, -36), give=1.5)
    if g == 'run':
        return low_hand(t, (-0.23, -0.44, 0.02), (0.02, 0.012, 0.075), (62, -16), quiet=0.3)
    return low_hand(t, (-0.25, -0.41, 0.01), (0.03, 0.03, 0.115), (66, -10), quiet=0.35)


def rapier(t, g):
    if g == 'walk':
        return low_hand(t, (-0.11, -0.52, 0.03), (0.0, 0.01, 0.08), (34, -40), give=1.5)
    if g == 'run':
        return low_hand(t, (-0.18, -0.43, 0.05), (0.02, 0.02, 0.08), (40, -14), quiet=0.3)
    return low_hand(t, (-0.19, -0.40, 0.05), (0.02, 0.04, 0.115), (42, -8), quiet=0.35)


ARMS = {'cane': cane, 'axe': axe, 'razor': razor, 'cutlass': cutlass, 'rapier': rapier}


@lru_cache(None)
def gait(w, g):
    t = legs(g).copy()
    t.arm = w
    ARMS[w](t, g)
    if w != 'axe' and (w, g) != ('cane', 'walk'):  # (what lies on his shoulder, or stands on the ground, has his wrist go its own way)
        stiff, damp = HEFT[g]
        t.trailing('R', GAITS[g]['stride'] / GAITS[g]['speed'], stiff=stiff, damp=damp)
    return t


# ---- how he stands -----------------------------------------------------------------------------------------------------------------------------------

def drift(n, *terms):
    """(n,) a slow wander that closes on itself: (amplitude, times round, phase of a turn) for each term."""
    p = np.arange(n) / n
    return sum(a * np.sin(TAU * (k * p + f)) for a, k, f in terms)


def alive(t, n, breaths, sway=1.0, breath=1.0, tip=1.0):
    """A stance held for a loop of `n` samples: he breathes, his weight goes from boot to boot, and what he holds is never quite still."""
    t = t.at(np.zeros(n))
    b = drift(n, (1.0, breaths, 0.0), (0.12, 2 * breaths, 0.2))
    late = drift(n, (1.0, breaths, -0.09), (0.12, 2 * breaths, 0.1))
    x = drift(n, (0.7, 1, 0.1), (0.3, 2, 0.4))
    z = drift(n, (0.6, 1, 0.55), (0.4, 3, 0.2))
    t.hips = t.hips + np.stack([0.011 * sway * x, -0.004 * sway + 0.0045 * breath * late, 0.008 * sway * z], -1)
    zero = 0 * b
    t.add('B', np.stack([0.4 * sway * z, 1.0 * sway * x, 0.8 * sway * x], -1))
    t.add('spine', np.stack([-1.5 * breath * b, 1.4 * sway * x, -0.6 * sway * x], -1))
    for s in SIDES:
        t.add(f'{s}.clav', np.stack([zero, zero, SIGN[s] * 2.0 * breath * b], -1))
    t.reach('R', np.stack([zero, 0.005 * breath * late, 0.005 * tip * z], -1))
    t.reach('L', np.stack([zero, 0.007 * breath * late, 0.005 * tip * z], -1))
    t.add('R.hand', np.stack([1.6 * tip * drift(n, (0.6, breaths, -0.18), (0.5, 1, 0.7)), 1.4 * tip * z, zero], -1))
    t.add('L.hand', np.stack([1.4 * tip * late, zero, zero], -1))
    return t


def stood(w, name, base, n, step, breaths, props=(), drawn=False, both=None, head=None, last=None, **kw):
    t = alive(base, n, breaths, **kw)
    if head is not None:
        t.H = M.euler(head) @ t.H
    if both is not None:  # where his left hand has hold of it too: how far along it, as what, and the way that elbow goes
        t.both(both[0], item=both[1], pole=both[2]).clasped(both[0], both[1], loop=True)
    if last is not None:
        last(t)
    m = Timing(w, name, {'frames': n * step})
    return Played(m, f'{w}.{name}', t, loop=True, marks={}, drawn=drawn, props=props, step=step)


HAFT = (-0.235, 'haft', (0.5, -0.8, 0.1))


def ready(w):
    """On guard, for as long as the fight lasts."""
    c = w == 'cane'
    return stood(w, 'ready', St.ready(w), 36, 4, 1, ('sheath',) if c else (), c, HAFT if w == 'axe' else None, sway=1.0, breath=1.0)


def wary():
    """On guard with the sword-cane before he has struck a blow with it: whole still, his thumb at the mouth of the sheath."""
    return stood('cane', 'wary', St.wary('cane'), 36, 4, 1, both=(0.15, 'sheath', (0.75, -0.35, -0.55)), sway=0.9, breath=1.0, tip=0.5)


def guard(w):
    """Behind the weapon raised: the axe by its haft in both hands, and the sword-cane too, for he blocks with it whole."""
    return stood(w, 'guard', St.guard(w), 30, 4, 1, both={'axe': HAFT, 'cane': (0.52, 'sheath', (0.7, -0.75, 0.0))}.get(w), sway=0.4, breath=0.6, tip=0.5)


def rest(w):
    """At his ease, where nothing hunts him: the look goes about, slowly, and comes back."""
    n = 96
    p = np.arange(n) / n
    look = 17 * (M.smooth((p - 0.14) / 0.05) - M.smooth((p - 0.36) / 0.06)) - 22 * (M.smooth((p - 0.62) / 0.05) - M.smooth((p - 0.80) / 0.07))
    nod = 3.0 * (M.smooth((p - 0.14) / 0.08) - M.smooth((p - 0.30) / 0.1)) + 1.2 * drift(n, (1, 4, 0.1))
    t = St.ease(w)

    def at_ease(t):
        """His free arm hangs, and goes a moment after his shoulder. He leans on the cane: it stands where it was set down, and his hand goes with his breath over it."""
        St.hanging(t, 3)
        if w != 'cane':
            return
        o, W = t.weapon()
        foot = St.ease('cane').blade(0.94)[0][0]
        t.lean_on((foot[0], 0.012, foot[2]), o + W @ G.knob(), loop=True)

    return stood(w, 'idle', t, n, 6, 3, head=np.stack([nod, look, look * 0.08], -1), last=at_ease, sway=1.3, breath=1.0, tip=0.6)


def played(t, cid, w, stride=None, stance=None):
    m = Timing(w, cid.split('.')[-1], {'frames': t.n})
    return Played(m, cid, t, loop=True, marks={}, stride=stride, stance=stance)


WEAPONS = ('cane', 'axe', 'razor', 'cutlass', 'rapier')


def gaits(w):
    return [played(gait(w, g).copy(), f'{w}.{g}', w, GAITS[g]['stride'], GAITS[g]['stance']) for g in GAITS]


def build(only=None):
    return [c for w in WEAPONS for c in (*gaits(w), ready(w), guard(w), rest(w))] + [wary()]
