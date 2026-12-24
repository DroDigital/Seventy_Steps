"""The razor (2026-12-22), a short thing used close: he walks in behind it, a cut to each step, over the left hand held up before his face; the fourth is run in under it. The heavy blows are a leap
the whole length of the room behind its point, and a turn on his heel with the blade drawn round at the end of his arm. Keyed here."""
from clipkit import timing
from clips import blow, parries, stance
from motion.take import Played

W = 'razor'
OUT, BACK, HIGH = (-0.75, -0.65, 0.1), (-0.6, -0.4, -0.7), (-0.8, 0.0, -0.4)
UNDER = (0, -85)  # a thrust's edge
FACE = ((.12, 1.36, .30), (0.6, -0.8, 0.0))  # the left hand up before his face


def P(*a, **k):
    return blow.before_him(stance.ready(W), *a, **k)


def thrust(hips, B, T, C, H, at, L):
    """At the end of a thrust: the arm straight before him, whichever way his ribs are turned: the wrist `at` from the floor under his hips."""
    return stance.pose(stance.ready(W), hips, B, T, C, H, R=((at[0], at[1], hips[2] + at[2]), (0, 2), (0, -86), (-0.5, -0.8, 0.0)), L=((hips[0] + L[0], L[1], hips[2] + L[2]), (0.4, -0.2, -0.9)))


def wielded(m, t, edge=4.0):
    """The arm put to the blow (motion/wrist.py): the blade as it was keyed while it lands, its edge by `edge`, and joined to what goes before and after."""
    return t.settle('R', firm=(m.hit0 - 1, m.hit1), edge=edge, quick=3.0, pin=(0, t.n - 1)).elbowed('L', wrist=0.0, quick=2.0, pin=(0, t.n - 1)).loose('L')


def light1():
    m = timing(W, 'light1')
    h0, h1, n = m.hit0, m.hit1, m.frames
    r = stance.ready(W)
    wind = P((-0.03, 0.825, 0.03), (4, -26, 0), (8, -36, 2), (9, -50, 3), (4, -4, 0), (-.42, 1.38, .14), (62, 24), 10, pole=OUT, L=((.10, 1.36, .42), (0.6, -0.8, 0.0)))
    meet = P((0.02, 0.80, 0.33), (6, 6, 0), (12, 6, 0), (14, 4, 0), (4, 0, 0), (-.02, 1.38, .56), (22, 4), -8, pole=OUT, L=((.24, 1.26, .32), (0.7, -0.7, -0.2)))
    past = P((0.03, 0.79, 0.41), (6, 24, 0), (12, 36, -2), (15, 48, -4), (4, 4, 0), (.22, 1.22, .44), (-26, -10), -15, pole=OUT, L=((.32, 1.14, .16), (0.7, -0.4, -0.6)))
    held = P((0.03, 0.79, 0.43), (6, 26, 0), (12, 40, -2), (15, 54, -4), (4, 4, 0), (.24, 1.18, .39), (-38, -16), -15, pole=OUT, L=((.33, 1.12, .14), (0.7, -0.4, -0.6)))
    t = blow.keyed(m, r, [(4, wind), (h0 + 1, meet), (h1 + 1, past), (h1 + 4, held)], r, (n - 10, n - 1), {
        'L': dict(steps=[(1, h0, .13, .64, -4, .06), (n - 6, n, 'home')], out=.1),
        'R': dict(steps=[(h0 - 3, h1 + 2, -.15, .24, -26, .03, 10), (n - 9, n - 3, 'home')], heel=[(0, 16), (h0 - 3, 30), (h1 + 2, 30), (n - 9, 26), (n - 4, 16)], out=.1)})
    return Played(m, 'razor.light1', wielded(m, t))


def light2(before=None):
    m = timing(W, 'light2')
    h0, h1, n = m.hit0, m.hit1, m.frames
    r = stance.ready(W)
    s = blow.pose_of(before or light1(), 14)
    wind = P((0.04, 0.80, 0.04), (6, 30, 0), (12, 46, -2), (14, 60, -4), (4, 4, 0), (.24, 1.30, .32), (-60, 0), -50, -1, pole=OUT, L=((.34, 1.12, .12), (0.7, -0.4, -0.6)))
    meet = P((0.0, 0.80, 0.33), (4, -4, 0), (8, -8, 0), (8, -10, 2), (4, 0, 0), (-.02, 1.42, .57), (-24, 8), -50, -1, pole=OUT, L=((.26, 1.20, .28), (0.7, -0.5, -0.4)))
    past = P((-0.02, 0.81, 0.41), (2, -22, 0), (6, -34, 2), (6, -46, 4), (4, -4, 0), (-.34, 1.46, .46), (12, 14), -50, -1, pole=OUT, L=((.14, 1.34, .30), (0.6, -0.8, 0.0)))
    held = P((-0.02, 0.81, 0.43), (2, -24, 0), (6, -37, 2), (6, -50, 4), (4, -4, 0), (-.42, 1.46, .38), (28, 20), -50, -1, pole=OUT, L=((.12, 1.36, .32), (0.6, -0.8, 0.0)))
    t = blow.keyed(m, s, [(3, wind), (h0 + 1, meet), (h1 + 1, past), (h1 + 4, held)], r, (n - 10, n - 1), {
        'R': dict(steps=[(0, h0, -.15, .66, -8, .06), (n - 8, n - 2, 'home')], heel=[(0, 26), (3, 0), (n - 3, 0), (n, 16)], out=.1),
        'L': dict(heel=[(0, 0), (h0, 26), (n - 11, 22), (n - 8, 0)], pivot=[(0, 0), (h0, 14), (n - 11, 14), (n - 8, 0)], steps=[(n - 10, n - 3, 'home')], out=.12)})
    return Played(m, 'razor.light2', wielded(m, t))


def light3(before=None):
    m = timing(W, 'light3')
    h0, h1, n = m.hit0, m.hit1, m.frames
    r = stance.ready(W)
    s = blow.pose_of(before or light2(), 14)
    wind = P((-0.03, 0.82, 0.04), (2, -30, 0), (4, -44, 3), (2, -58, 5), (5, -6, 0), (-.38, 1.60, .16), (84, 52), 20, pole=OUT, L=((.10, 1.36, .40), (0.6, -0.8, 0.0)))
    meet = P((0.02, 0.785, 0.33), (6, 4, 0), (12, 4, 0), (16, 2, 0), (5, 0, 0), (-.03, 1.32, .58), (18, -2), -35, pole=OUT, L=((.26, 1.22, .30), (0.7, -0.6, -0.3)))
    past = P((0.04, 0.76, 0.41), (8, 24, 0), (16, 36, -3), (22, 48, -6), (5, 4, 0), (.20, 1.02, .44), (-20, -34), -35, pole=OUT, L=((.34, 1.10, .12), (0.7, -0.4, -0.6)))
    held = P((0.04, 0.76, 0.43), (8, 26, 0), (16, 40, -3), (22, 54, -6), (5, 4, 0), (.22, .96, .39), (-30, -44), -30, pole=OUT, L=((.34, 1.09, .10), (0.7, -0.4, -0.6)))
    t = blow.keyed(m, s, [(3, wind), (h0 + 1, meet), (h1 + 1, past), (h1 + 4, held)], r, (n - 10, n - 1), {
        'L': dict(steps=[(0, h0, .14, .66, -4, .06), (n - 6, n, 'home')], out=.1),
        'R': dict(heel=[(0, 0), (h0, 28), (n - 9, 24), (n - 4, 16)], pivot=[(0, 0), (h0, 12), (n - 11, 12), (n - 9, 0)], steps=[(n - 9, n - 3, 'home')], out=.12)})
    return Played(m, 'razor.light3', wielded(m, t))


def light4(before=None):
    """Run in under his own left hand, the whole of him behind it."""
    m = timing(W, 'light4')
    h0, h1, n = m.hit0, m.hit1, m.frames
    r = stance.ready(W)
    s = blow.pose_of(before or light3(), 14)
    across = P((0.03, 0.765, 0.03), (8, 4, 0), (15, 6, -1), (19, 6, -2), (3, 0, 0), (-.08, 1.05, .42), (-4, -14), pole=OUT, edge=(-10, -80), L=((.22, 1.28, .32), (0.7, -0.6, -0.2)))  # (round the front of him)
    wind = P((0.02, 0.77, 0.06), (8, -20, 0), (14, -31, 0), (16, -42, 0), (2, -4, 0), (-.30, 1.09, .06), (24, 2), pole=BACK, edge=(20, -80), L=((.06, 1.40, .46), (0.6, -0.8, 0.0)))
    drive = P((0.01, 0.75, 0.54), (10, 4, 0), (16, 4, 0), (18, 2, 2), (2, 0, 0), (-.22, 1.16, .26), (6, 6), pole=BACK, edge=(0, -84), L=((.26, 1.16, .30), (0.7, -0.6, -0.2)))
    out = thrust((-0.01, 0.70, 0.82), (10, 28, 2), (18, 40, 5), (20, 52, 8), (0, 2, 0), (-.04, 1.30, .80), (.46, 1.10, -.10))
    held = thrust((-0.01, 0.70, 0.85), (10, 30, 2), (18, 42, 5), (20, 55, 8), (0, 2, 0), (-.04, 1.27, .80), (.46, 1.12, -.16))
    t = blow.keyed(m, s, [(2.5, across), (5.5, wind), (h0 - 2, drive), (h0 + 1, out), (h1 + 4, held)], r, (n - 13, n - 1), {
        'R': dict(steps=[(2, h0, -.10, 1.18, -6, .08), (n - 10, n - 2, 'home')], heel=[(0, 24), (4, 0), (n - 3, 0), (n, 16)], out=.1),
        'L': dict(heel=[(0, 0), (h0, 42), (n - 14, 38), (n - 11, 0)], pivot=[(0, 0), (h0, 24), (n - 14, 24), (n - 11, 0)], steps=[(n - 13, n - 5, 'home')], out=.15)})
    return Played(m, 'razor.light4', wielded(m, t))


def heavy1():
    """The leap: down on his hams, then off the left boot and through the air with the point before him, and down on the right with all of it on the blade."""
    m = timing(W, 'heavy1')
    h0, h1, n = m.hit0, m.hit1, m.frames
    r = stance.ready(W)
    far = m.motion[2]
    crouch = P((0.0, 0.70, 0.05), (14, -24, 0), (22, -36, 0), (24, -48, 0), (-6, -4, 0), (-.26, 1.02, -.12), (30, 12), pole=BACK, edge=(20, -80), L=((.06, 1.26, .44), (0.6, -0.8, 0.0)))
    fly = P((0.0, 0.86, 0.98), (16, 6, 0), (20, 4, 0), (20, 2, 0), (-6, 0, 0), (-.24, 1.32, .16), (6, 10), pole=BACK, edge=(0, -84), L=((.24, 1.26, .36), (0.7, -0.6, -0.1)))
    out = thrust((0.0, 0.74, far - .16), (12, 28, 2), (20, 38, 5), (22, 50, 8), (0, 2, 0), (-.04, 1.32, .82), (.46, 1.16, -.12))
    held = thrust((0.0, 0.65, far + .02), (12, 30, 2), (22, 42, 5), (26, 55, 8), (-4, 2, 0), (-.04, 1.16, .84), (.44, 1.22, -.22))
    t = blow.keyed(m, r, [(4, crouch), (h0 - 4, fly), (h0 + 1, out), (h1 + 2, held), (h1 + 7, held)], r, (n - 16, n - 2), {
        'R': dict(steps=[(3, h0 + 1, -.11, far + .38, -6, .30), (n - 10, n - 2, 'home')], heel=[(0, 16), (3, 6), (h0, 0), (n - 3, 0), (n, 16)], out=.1),
        'L': dict(heel=[(0, 0), (4, 12), (h0 + 2, 0), (h0 + 6, 38), (n - 19, 34), (n - 16, 6)], steps=[(5, h0 + 3, .13, far - .52, 26, .26, 20), (n - 16, n - 7, 'home')], out=.15)})
    return Played(m, 'razor.heavy1', wielded(m, t))


def heavy2(before=None):
    """The whirl: right round to his right on the ball of the left boot, the arm let out as he goes, so that the blade comes back across them from the left the whole way to behind him."""
    m = timing(W, 'heavy2')
    h0, h1, n = m.hit0, m.hit1, m.frames
    r = stance.ready(W)
    s = blow.pose_of(before or heavy1(), 29)
    coil = P((0, 0.74, 0), (8, 24, 0), (14, 40, -2), (16, 56, -4), (4, -30, 0), (.24, 1.22, .32), (-64, 4), -50, -1, pole=OUT, L=((.36, 1.12, .06), (0.7, -0.3, -0.7)))
    round_ = P((0, 0.80, 0), (4, 14, 0), (8, 24, 0), (8, 34, -2), (4, -30, 0), (.16, 1.30, .40), (-50, 4), -50, -1, pole=OUT, L=((.36, 1.14, .10), (0.7, -0.4, -0.6)))
    meet = P((0, 0.78, 0), (4, -4, 0), (8, -8, 1), (8, -14, 2), (4, 0, 0), (-.04, 1.38, .57), (-20, 6), -50, -1, pole=OUT, L=((.42, 1.18, -.02), (0.6, -0.2, -0.8)))
    past = P((0, 0.75, 0), (4, -36, 0), (8, -54, 3), (8, -70, 6), (4, 10, 0), (-.46, 1.38, .42), (20, 6), -50, -1, pole=OUT, L=((.42, 1.20, .04), (0.6, -0.2, -0.8)))
    held = P((0, 0.745, 0), (4, -40, 0), (8, -60, 3), (8, -78, 6), (4, 14, 0), (-.52, 1.34, .32), (36, 4), -50, -1, pole=OUT, L=((.40, 1.20, .10), (0.6, -0.4, -0.7)))
    turn = [(0, 0), (4, 6), (9, -120), (h0 - 2, -262), (h0 + 2, -352), (h1, -360), (n, -360)]
    go = [(4, (.02, .04)), (9, (.02, .22)), (h0 - 2, (0, .40)), (h0 + 2, (0, .56)), (h1 + 1, (-.02, .62)), (n, (-.02, .63))]
    t = blow.wheeled(m, s, [(4, coil), (10, round_), (h0 + 2, meet), (h1 + 1, past), (h1 + 7, held)], turn, go, r, (n - 17, n - 2), {
        'R': dict(steps=[(2, 10, -.10, .10, -190, .08), (h0 - 1, h0 + 4, -.22, .34, -392, .05), (n - 12, n - 4, 'home')], round=-360, heel=[(0, 0), (n - 5, 0), (n, 16)], out=.12),
        'L': dict(heel=[(0, 30), (3, 10), (8, 26), (h0, 0)], pivot=[(0, 0), (3, 0), (9, -110), (h0, 0), (n, 0)], steps=[(9, h0, .14, .84, -346, .10), (n - 9, n - 1, 'home')], round=-360, out=.12)})
    return Played(m, 'razor.heavy2', wielded(m, t))


def build():
    a = light1()
    b = light2(a)
    c = light3(b)
    h = heavy1()
    return [a, b, c, light4(c), h, heavy2(h), parries.parry(W)]
