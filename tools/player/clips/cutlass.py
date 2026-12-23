"""The cutlass (2026-12-22), swung as sailors do, from the shoulder with the whole back in it and the left arm thrown wide against it: across, back across, and down; and for the heavy blows
right round on his heel with it, and up off both feet to come down with it. Keyed here."""
from clipkit import timing
from clips import blow, parries, stance
from motion.take import Played

W = 'cutlass'
OUT, HIGH = (-0.7, -0.7, 0.1), (-0.85, -0.1, -0.3)
WIDE, TUCK = (0.6, -0.2, -0.8), (0.7, -0.6, -0.3)  # which way the left elbow goes


def P(*a, **k):
    return blow.before_him(stance.ready(W), *a, **k)


def wielded(m, t, edge=4.0):
    """The arm put to the blow (motion/wrist.py): the blade as it was keyed while it lands, its edge by `edge`, and joined to what goes before and after."""
    return t.settle('R', firm=(m.hit0 - 1, m.hit1), edge=edge, quick=1.8, pin=(0, t.n - 1)).elbowed('L', wrist=0.0, quick=2.0, pin=(0, t.n - 1)).loose('L')


def light1():
    m = timing(W, 'light1')
    h0, h1, n = m.hit0, m.hit1, m.frames
    r = stance.ready(W)
    wind = P((-0.04, 0.82, -0.02), (3, -34, 0), (3, -48, 4), (0, -64, 7), (4, -4, 0), (-.46, 1.52, .06), (104, 42), 15, pole=OUT, L=((.14, 1.28, .46), (0.7, -0.7, 0.0)))
    drive = P((-0.01, 0.81, 0.24), (5, -14, 0), (6, -26, 3), (6, -42, 5), (5, 0, 0), (-.46, 1.50, .24), (92, 36), 0, pole=OUT, L=((.20, 1.24, .42), (0.7, -0.7, -0.1)))
    meet = P((0.02, 0.785, 0.42), (6, 12, 0), (12, 14, 0), (14, 14, 0), (4, 0, 0), (-.10, 1.34, .58), (32, 4), -15, pole=OUT, L=((.38, 1.18, .18), TUCK))
    past = P((0.04, 0.77, 0.50), (6, 32, 0), (13, 48, -3), (17, 62, -6), (5, 6, 0), (.24, 1.10, .46), (-22, -18), -25, pole=OUT, L=((.46, 1.16, -.04), WIDE))
    held = P((0.04, 0.77, 0.52), (6, 34, 0), (13, 52, -3), (17, 69, -6), (5, 6, 0), (.27, 1.05, .41), (-34, -26), -25, pole=OUT, L=((.46, 1.18, -.08), WIDE))
    t = blow.keyed(m, r, [(6, wind), (h0 - 2, drive), (h0 + 1, meet), (h1 + 1, past), (h1 + 6, held)], r, (n - 13, n - 1), {
        'L': dict(steps=[(3, h0, .17, .76, -2, .08), (n - 7, n, 'home')], out=.12),
        'R': dict(heel=[(0, 3), (6, 0), (h0 - 4, 24), (h1 + 2, 30), (n - 11, 24), (n - 8, 0)], steps=[(h0 - 4, h1 + 2, -.19, .18, -30, .035, 10), (n - 10, n - 3, 'home')], out=.15)})
    return Played(m, 'cutlass.light1', wielded(m, t))


def light2(before=None):
    m = timing(W, 'light2')
    h0, h1, n = m.hit0, m.hit1, m.frames
    r = stance.ready(W)
    s = blow.pose_of(before or light1(), m.windup + 11 if hasattr(m, 'windup') else 24)
    wind = P((0.05, 0.79, 0.02), (6, 38, 0), (12, 58, -3), (14, 78, -5), (5, 10, 0), (.28, 1.20, .34), (-52, 6), -50, -1, pole=OUT, L=((.44, 1.14, -.04), WIDE))
    drive = P((0.03, 0.80, 0.26), (5, 22, 0), (10, 40, -2), (12, 58, -4), (4, 4, 0), (.20, 1.24, .44), (-48, 8), -50, -1, pole=OUT, L=((.44, 1.12, .02), WIDE))
    meet = P((0.0, 0.80, 0.43), (3, -8, 0), (6, -14, 2), (6, -20, 4), (4, 0, 0), (-.10, 1.38, .60), (-22, 12), -45, -1, pole=OUT, L=((.42, 1.16, .10), WIDE))
    past = P((-0.03, 0.81, 0.50), (1, -30, 0), (0, -46, 5), (-2, -62, 9), (4, -6, 0), (-.48, 1.50, .44), (20, 26), -40, -1, pole=OUT, L=((.44, 1.16, .16), WIDE))
    held = P((-0.03, 0.815, 0.52), (1, -32, 0), (0, -50, 5), (-2, -68, 9), (4, -6, 0), (-.54, 1.52, .32), (38, 38), -40, -1, pole=OUT, L=((.42, 1.18, .20), WIDE))
    t = blow.keyed(m, s, [(6, wind), (h0 - 2, drive), (h0 + 1, meet), (h1 + 1, past), (h1 + 6, held)], r, (n - 13, n - 1), {
        'R': dict(steps=[(3, h0, -.19, .80, -12, .08), (n - 9, n - 2, 'home')], out=.15),
        'L': dict(heel=[(0, 0), (h0 + 1, 30), (n - 13, 26), (n - 10, 0)], pivot=[(0, 0), (3, 8), (h0 + 2, -16), (n - 13, -16), (n - 10, 0)], steps=[(n - 12, n - 4, 'home')], out=.12)})
    return Played(m, 'cutlass.light2', wielded(m, t))


def light3(before=None):
    """Down through the middle of them, up on his toes for it and then with his knees let go."""
    m = timing(W, 'light3')
    h0, h1, n = m.hit0, m.hit1, m.frames
    r = stance.ready(W)
    s = blow.pose_of(before or light2(), 24)
    wind = P((-0.02, 0.85, 0.06), (-2, -22, 0), (-6, -28, 2), (-12, -34, 4), (12, -4, 0), (-.24, 1.86, .00), (150, 40), 60, pole=HIGH, L=((.18, 1.40, .48), (0.7, -0.7, 0.0)))
    drive = P((0.0, 0.85, 0.30), (2, -8, 0), (2, -12, 0), (0, -16, 0), (8, 0, 0), (-.20, 1.88, .22), (130, 62), 70, pole=HIGH, L=((.26, 1.30, .38), (0.7, -0.7, -0.1)))
    meet = P((0.01, 0.76, 0.44), (10, 6, 0), (20, 8, 0), (24, 8, 0), (2, 0, 0), (-.10, 1.34, .70), (6, 12), -80, pole=OUT, edge=(6, -78), L=((.40, 1.20, .12), TUCK))
    past = P((0.01, 0.72, 0.48), (12, 10, 0), (26, 14, 0), (32, 16, 0), (0, 0, 0), (-.06, .98, .68), (4, -32), -80, pole=OUT, edge=(4, -122), L=((.46, 1.12, -.08), WIDE))
    held = P((0.01, 0.715, 0.50), (12, 11, 0), (26, 16, 0), (33, 19, 0), (0, 0, 0), (-.04, .92, .64), (0, -38), -80, pole=OUT, edge=(0, -128), L=((.46, 1.12, -.12), WIDE))
    t = blow.keyed(m, s, [(8, wind), (h0 - 3, drive), (h0 + 1, meet), (h1 + 1, past), (h1 + 7, held)], r, (n - 14, n - 1), {
        'L': dict(steps=[(5, h0 + 1, .16, .82, -2, .14), (n - 7, n, 'home')], out=.15),
        'R': dict(heel=[(0, 0), (8, 20), (h0 + 1, 34), (n - 13, 28), (n - 10, 0)], pivot=[(0, 0), (h0, 12), (n - 13, 12), (n - 10, 0)], steps=[(n - 12, n - 4, 'home')], out=.15)})
    return Played(m, 'cutlass.light3', wielded(m, t))


def heavy1():
    """Right round to his left with it, at the length of his arm."""
    m = timing(W, 'heavy1')
    h0, h1, n = m.hit0, m.hit1, m.frames
    r = stance.ready(W)
    wind = P((-0.04, 0.78, -0.05), (4, -40, 0), (4, -58, 4), (2, -78, 7), (6, -8, 0), (-.40, 1.34, .16), (96, 14), 0, pole=OUT, L=((.10, 1.26, .46), (0.7, -0.7, 0.0)))
    away = P((0, 0.80, 0), (4, -16, 0), (6, -28, 3), (6, -42, 5), (4, 30, 0), (-.46, 1.32, .30), (76, 6), 0, pole=OUT, L=((.38, 1.22, .24), TUCK))
    side = P((0, 0.80, 0), (4, -10, 0), (6, -18, 3), (6, -28, 5), (4, 40, 0), (-.48, 1.34, .34), (70, 4), 0, pole=OUT, L=((.46, 1.26, .02), WIDE))
    drive = P((0, 0.78, 0), (5, -4, 0), (8, -12, 2), (8, -24, 4), (4, 0, 0), (-.50, 1.36, .34), (72, 6), 0, pole=OUT, L=((.46, 1.26, .02), WIDE))
    meet = P((0, 0.75, 0), (6, 26, 0), (12, 32, -2), (14, 38, -4), (5, 2, 0), (-.18, 1.26, .58), (34, 0), -10, pole=OUT, L=((.46, 1.20, -.06), WIDE))
    past = P((0, 0.735, 0), (6, 52, 0), (13, 72, -4), (17, 92, -8), (6, 24, 0), (.24, 1.10, .46), (-24, -10), -15, pole=OUT, L=((.46, 1.20, -.08), WIDE))
    held = P((0, 0.73, 0), (6, 56, 0), (13, 78, -4), (17, 100, -8), (6, 28, 0), (.28, 1.06, .40), (-34, -16), -15, pole=OUT, L=((.46, 1.20, -.08), WIDE))
    turn = [(0, 0), (9, 0), (h0 - 14, 90), (h0 - 7, 214), (h0 - 1, 322), (h0 + 2, 356), (h0 + 4, 360), (n, 360)]
    go = [(8, (-.04, -.05)), (h0 - 14, (0, .20)), (h0 - 7, (0, .46)), (h0 - 1, (0, .74)), (h0 + 3, (.03, .92)), (n, (.03, .97))]
    t = blow.wheeled(m, r, [(9, wind), (h0 - 14, away), (h0 - 7, side), (h0 - 1, drive), (h0 + 2, meet), (h1 + 1, past), (h1 + 8, held)], turn, go, r, (n - 21, n - 3), {
        'R': dict(steps=[(h0 - 16, h0 - 8, -.02, .62, 170, .10), (h0 - 2, h0 + 5, -.20, .52, 330, .05, 10), (n - 17, n - 8, 'home')], round=360, out=.12,
                  heel=[(0, 3), (h0 - 16, 6), (h0 - 14, 0), (h0 + 5, 0), (h0 + 9, 30), (n - 20, 26), (n - 17, 0)]),
        'L': dict(steps=[(h0 - 9, h0, .15, 1.24, 352, .10), (n - 12, n - 3, 'home')], round=360, out=.15, heel=[(0, 0), (h0 - 14, 14), (h0 - 9, 0)], pivot=[(0, 0), (h0 - 18, 0), (h0 - 9, 120), (h0, 0), (n, 0)])})
    return Played(m, 'cutlass.heavy1', wielded(m, t))


def heavy2(before=None):
    """Up off both feet with it back between his shoulders, and down."""
    m = timing(W, 'heavy2')
    h0, h1, n = m.hit0, m.hit1, m.frames
    r = stance.ready(W)
    s = blow.pose_of(before or heavy1(), 50)
    gather = P((0.0, 0.68, 0.04), (14, 0, 0), (24, -8, 0), (26, -18, 0), (-6, 0, 0), (-.40, 1.06, .04), (60, -10), 0, pole=OUT, L=((.42, .98, .06), TUCK))
    rear = P((0.0, 0.84, 0.24), (0, -10, 0), (-4, -16, 0), (-8, -22, 2), (8, 0, 0), (-.24, 1.86, -.02), (160, 24), 60, pole=HIGH, L=((.24, 1.62, .34), (0.8, -0.5, 0.0)))
    over = P((0.0, 1.04, 0.58), (2, -6, 0), (-4, -10, 0), (-10, -14, 0), (12, 0, 0), (-.20, 2.08, .02), (164, 34), 60, pole=HIGH, L=((.26, 1.72, .38), (0.8, -0.5, 0.0)))
    meet = P((0.0, 0.80, 0.88), (12, 2, 0), (24, 4, 0), (30, 4, 0), (2, 0, 0), (-.10, 1.38, .74), (6, 10), -80, pole=OUT, edge=(6, -80), L=((.44, 1.26, .10), TUCK))
    past = P((0.0, 0.60, 0.98), (18, 4, 0), (34, 6, 0), (42, 8, 0), (-8, 0, 0), (-.06, .74, .70), (2, -26), -80, pole=OUT, edge=(2, -116), L=((.46, .98, -.06), WIDE))
    held = P((0.0, 0.59, 0.99), (18, 5, 0), (34, 8, 0), (43, 10, 0), (-8, 0, 0), (-.05, .70, .68), (0, -28), -80, pole=OUT, edge=(0, -118), L=((.46, .98, -.08), WIDE))
    t = blow.keyed(m, s, [(9, gather), (h0 - 12, rear), (h0 - 6, over), (h0 + 1, meet), (h1 + 1, past), (h1 + 8, held)], r, (n - 21, n - 3), {
        'R': dict(steps=[(h0 - 13, h0 + 2, -.20, .98, -20, .34), (n - 17, n - 8, 'home')], heel=[(0, 0), (9, 14), (h0 - 13, 6), (h0 - 11, 0), (h0 + 3, 0), (h0 + 6, 16), (n - 20, 14), (n - 17, 0)], out=.3),
        'L': dict(steps=[(h0 - 12, h0 + 1, .20, 1.22, 8, .30), (n - 12, n - 3, 'home')], heel=[(0, 0), (9, 14), (h0 - 12, 6), (h0 - 10, 0)], out=.3)})
    return Played(m, 'cutlass.heavy2', wielded(m, t))


def build():
    a = light1()
    b = light2(a)
    h = heavy1()
    return [a, b, light3(b), h, heavy2(h), parries.parry(W)]
