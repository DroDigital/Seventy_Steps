"""The woodcutter's axe (2026-12-22), always in both hands: a cleave down across him off the right shoulder, and the back of the head brought up again through a step (he does not turn it over in
his hands); for the heavy blows the head let hang behind his back until his hips have gone, and a whole turn on his heel with it out at the ends of his arms. Keyed here."""
from clipkit import timing
from clips import blow, parries, stance
from motion.take import Played

W = 'axe'
UP, OUT = (-0.75, -0.6, -0.2), (-0.7, -0.7, 0.1)  # which way his right elbow goes: with the axe at the shoulder, and before him


def P(*a, **k):
    return blow.before_him(stance.ready(W), *a, **k)


def held(m, t):
    ends = (0, t.n - 1)
    t.settle('R', firm=(m.hit0 - 1, m.hit1), quick=1.6, pin=ends)
    return t.both(-0.235, pole=(0.5, -0.8, 0.1), pin=ends).clasped(-0.235, quick=1.6, pin=ends)


def light1():
    m = timing(W, 'light1')
    h0, h1, n = m.hit0, m.hit1, m.frames
    r = stance.ready(W)
    wind = P((-0.03, 0.825, -0.08), (4, -36, 0), (4, -48, 3), (2, -62, 5), (6, -4, 0), (-.18, 1.34, .27), (112, 26), 20, pole=UP)
    drive = P((0.0, 0.80, 0.40), (6, -14, 0), (8, -26, 2), (8, -42, 5), (6, 0, 0), (-.20, 1.44, .26), (92, 42), -20, pole=UP)
    meet = P((0.02, 0.775, 0.60), (8, 18, 0), (14, 16, 0), (18, 14, 0), (6, 0, 0), (-.06, 1.24, .50), (22, 4), -35, pole=OUT)
    past = P((0.04, 0.755, 0.67), (8, 36, 0), (16, 48, -3), (22, 58, -6), (8, 8, 0), (.12, .94, .42), (-14, -30), -30, pole=OUT)
    held_ = P((0.04, 0.755, 0.68), (8, 38, 0), (16, 52, -4), (21, 65, -7), (8, 6, 0), (.15, .90, .38), (-24, -36), -25, pole=OUT)
    t = blow.keyed(m, r, [(8, wind), (10, wind), (h0 - 1, drive), (h0 + 2, meet), (h1 + 1, past), (h1 + 7, held_)], r, (n - 17, n - 2), {
        'L': dict(steps=[(7, h0, .15, .86, -6, .09), (n - 9, n - 1, 'home')], out=.15),
        'R': dict(heel=[(0, 4), (8, 0), (h0 - 3, 30), (h1 + 2, 34), (n - 14, 26), (n - 11, 0)], pivot=[(0, 0), (9, -6), (h0 - 3, 0), (n - 10, 0)], steps=[(h0 - 3, h1 + 2, -.17, .24, -20, .035, 10), (n - 12, n - 4, 'home')], out=.12)})
    return Played(m, 'axe.light1', held(m, t))


def light2(before=None):
    m = timing(W, 'light2')
    h0, h1, n = m.hit0, m.hit1, m.frames
    r = stance.ready(W)
    s = blow.pose_of(before or light1(), 35)
    wind = P((0.05, 0.79, 0.00), (8, 46, 0), (12, 60, -3), (14, 76, -6), (6, 10, 0), (.20, .98, .40), (-46, -10), 0, pole=OUT)
    drive = P((0.03, 0.79, 0.44), (6, 28, 0), (10, 44, -2), (12, 60, -4), (6, 2, 0), (.11, 1.06, .45), (-34, -4), -5, pole=OUT)
    meet = P((0.0, 0.79, 0.64), (4, -6, 0), (6, -10, 2), (6, -12, 4), (4, 0, 0), (-.04, 1.22, .52), (-16, 6), -22, pole=OUT)
    past = P((-0.02, 0.80, 0.70), (2, -30, 0), (0, -44, 4), (-2, -58, 7), (4, -4, 0), (-.16, 1.38, .46), (22, 24), -25, pole=OUT)
    held_ = P((-0.02, 0.805, 0.70), (2, -32, 0), (0, -48, 4), (-2, -63, 7), (4, -4, 0), (-.18, 1.42, .38), (46, 38), -25, pole=UP)
    t = blow.keyed(m, s, [(8, wind), (10, wind), (h0 - 1, drive), (h0 + 2, meet), (h1 + 1, past), (h1 + 7, held_)], r, (n - 17, n - 2), {
        'R': dict(steps=[(5, h0, -.18, .92, -14, .09), (n - 10, n - 2, 'home')], out=.15),
        'L': dict(heel=[(0, 0), (8, 4), (h0 - 1, 30), (h1 + 3, 30), (n - 16, 26), (n - 13, 0)], pivot=[(0, 0), (6, 10), (h0 - 1, 0)], steps=[(h0 - 1, h1 + 3, .16, .34, 16, .035, 10), (n - 14, n - 6, 'home')], out=.12)})
    return Played(m, 'axe.light2', held(m, t))


def heavy1():
    """He turns his back on it, the head hanging at his heels, and stays there a breath; then the left boot goes, the hips, the ribs, the arms, and the axe last of all."""
    m = timing(W, 'heavy1')
    h0, h1, n = m.hit0, m.hit1, m.frames
    r = stance.ready(W)
    wind = P((-0.05, 0.80, -0.13), (6, -46, 0), (6, -60, 5), (2, -76, 9), (6, -14, 0), (-.27, 1.36, .17), (122, 8), 0, pole=UP)
    wait = P((-0.06, 0.785, -0.16), (6, -50, 0), (6, -66, 5), (2, -82, 10), (6, -14, 0), (-.28, 1.35, .15), (126, 0), 0, pole=UP)
    go = P((-0.03, 0.80, 0.18), (6, -32, 0), (8, -52, 3), (6, -72, 7), (6, -6, 0), (-.25, 1.41, .20), (114, 16), 0, pole=UP)
    drive = P((0.0, 0.765, 0.66), (6, -4, 0), (8, -20, 2), (8, -38, 5), (6, 0, 0), (-.18, 1.42, .34), (88, 26), -10, pole=UP)
    meet = P((0.02, 0.715, 0.90), (8, 30, 0), (14, 26, -2), (18, 22, -2), (6, 2, 0), (-.04, 1.14, .52), (24, -4), -25, pole=OUT)
    past = P((0.05, 0.695, 0.98), (8, 50, 0), (16, 64, -4), (22, 78, -8), (10, 18, 0), (.14, .84, .42), (-12, -28), -20, pole=OUT)
    held_ = P((0.05, 0.695, 0.99), (8, 54, 0), (16, 70, -5), (22, 87, -9), (10, 20, 0), (.17, .82, .38), (-24, -30), -15, pole=OUT)
    t = blow.keyed(m, r, [(11, wind), (h0 - 13, wait), (h0 - 7, go), (h0 - 1, drive), (h0 + 2, meet), (h1 + 1, past), (h1 + 10, held_)], r, (n - 22, n - 3), {
        'L': dict(steps=[(h0 - 13, h0, .15, 1.28, -4, .13), (n - 13, n - 3, 'home')], out=.15, heel=[(0, 0), (10, 16), (h0 - 14, 20), (h0 - 12, 0)]),
        'R': dict(heel=[(0, 4), (8, 0), (h0 - 12, 4), (h0 - 7, 30), (h1 + 2, 36), (n - 19, 34), (n - 15, 0)], pivot=[(0, 0), (10, -10), (h0 - 12, -12), (h0 - 6, 0), (h1, 0)],
                  steps=[(h0 - 8, h1 + 2, -.18, .52, -12, .035, 10), (n - 18, n - 8, 'home')], out=.12)})
    return Played(m, 'axe.heavy1', held(m, t))


def heavy2(before=None):
    """The turn: he lets the head draw him round, right boot across and left boot after it, and gives it to them a second time off the whole circle."""
    m = timing(W, 'heavy2')
    h0, h1, n = m.hit0, m.hit1, m.frames
    r = stance.ready(W)
    s = blow.pose_of(before or heavy1(), 56)
    low = P((0, 0.76, 0), (8, 70, 0), (14, 86, -4), (18, 100, -8), (10, 40, 0), (.16, .92, .40), (-30, -16), 0, pole=OUT)
    back = P((0, 0.80, 0), (4, 10, 0), (2, 18, 0), (0, 28, 0), (4, 40, 0), (.04, 1.08, .50), (-4, -6), 0, pole=OUT)
    side = P((0, 0.80, 0), (4, 0, 0), (2, -4, 0), (0, -10, 0), (4, 44, 0), (-.04, 1.18, .50), (14, 4), 0, pole=OUT)
    drive = P((0, 0.765, 0), (6, -8, 0), (8, -22, 2), (8, -38, 5), (6, 0, 0), (-.18, 1.38, .36), (80, 22), -10, pole=UP)
    meet = P((0, 0.715, 0), (8, 30, 0), (14, 26, -2), (18, 22, -2), (6, 2, 0), (-.04, 1.12, .52), (24, -6), -25, pole=OUT)
    past = P((0, 0.695, 0), (8, 52, 0), (16, 68, -4), (22, 84, -8), (10, 20, 0), (.14, .82, .42), (-12, -28), -20, pole=OUT)
    held_ = P((0, 0.695, 0), (8, 56, 0), (16, 74, -5), (22, 92, -9), (10, 22, 0), (.17, .80, .38), (-24, -30), -15, pole=OUT)
    turn = [(0, 0), (5, 14), (13, 130), (h0 - 10, 252), (h0 - 1, 352), (h0 + 2, 360), (n, 360)]
    go = [(6, (.03, .05)), (15, (.02, .26)), (h0 - 10, (0, .42)), (h0 - 1, (0, .68)), (h0 + 2, (.02, .90)), (h1 + 1, (.05, .98)), (n, (.05, .99))]
    t = blow.wheeled(m, s, [(6, low), (14, back), (h0 - 9, side), (h0 - 1, drive), (h0 + 2, meet), (h1 + 1, past), (h1 + 10, held_)], turn, go, r, (n - 22, n - 3), {
        'R': dict(steps=[(3, 13, .02, .46, 140, .10), (h0 - 13, h0 - 6, -.17, .30, 318, .05), (h0 - 3, h1 + 3, -.18, .52, 348, .04, 10), (n - 18, n - 8, 'home')], round=360, out=.12,
                  heel=[(0, 0), (h0 - 6, 6), (h0 - 3, 30), (h1 + 3, 36), (n - 19, 34), (n - 15, 0)]),
        'L': dict(steps=[(9, 19, .12, .10, 262, .09), (h0 - 8, h0 + 1, .15, 1.28, 356, .09), (n - 13, n - 3, 'home')], round=360, out=.15)})
    return Played(m, 'axe.heavy2', held(m, t))


def build():
    a, d = light1(), heavy1()
    return [a, light2(a), d, heavy2(d), parries.parry(W)]
