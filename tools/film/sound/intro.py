"""What is heard in the opening's five scenes (data/filmsIntro.ts), each laid out by the seconds of its scene: `V` is when the narrator begins. The title's theme goes on beneath all
of it (the film's `score`), which is in C minor: whatever sounds a note here sounds C, G or E flat.
"""
import numpy as np

from desk import (SR, Desk, bell, bowl, clean, closing, cut, deep, drawn_in, drawn_out, fade, gain, heard_in, hp, level, loop, lp, mono, noise, peak, ride, rush, seeded, speed, wide)

V = 1.5
C1, G1, C2, G2, C3 = 32.70, 49.0, 65.41, 98.0, 130.81


def joints(length, every=0.64, seed=1):
    """The wheels over the joints of the rails: two axles, and the two of the truck behind."""
    rng, out = seeded('joints', seed), np.zeros((2, int((length + 1) * SR)))
    t = 0.2
    while t < length:
        for off, db in ((0, 0), (0.135, -2.5), (0.36, -13), (0.485, -15)):
            hit = noise(0.12, (seed, round(t, 2), off), 1)
            n = np.arange(hit.shape[1]) / SR
            low = np.sin(2 * np.pi * (74 + 5 * rng.normal()) * n) * np.exp(-n / 0.035)
            clack = hp(lp(hit, 1700 + 300 * rng.normal()), 420) * np.exp(-n / 0.012)
            one = (0.9 * low + 1.5 * clack) * gain(db + rng.normal(0, 1.2))
            i = int((t + off + rng.normal(0, 0.004)) * SR)
            out[:, i:i + one.shape[1]] += one[:, :out.shape[1] - i]
        t += every * (1 + rng.normal(0, 0.006))
    return peak(out[:, :int(length * SR)], -3)


def train(r):
    d = Desk(17.8, 3.2)
    into, beside, end = V + 11.9, V + 13.1, 17.8
    # the carriage: a real one's roar with an old steam train's over it; the lens goes from the cold glass into the warm of the seats and back to the glass
    roar = level(hp(r.rec(509145, 112.45 - into, 112.45 + 6.2), 34), -31)
    steam = level(hp(r.rec(133099, 11, 11 + into + 6), 70), -36)
    knocks = level(joints(into + 5.6), -33)
    whole = roar[:, :int(19.5 * SR)].copy()
    for x in (steam, knocks):
        whole[:, :min(whole.shape[1], x.shape[1])] += x[:, :whole.shape[1]]
    whole = closing(whole, [(0, 900), (1.4, 3400), (3.25, 3000), (3.4, 1500), (8.1, 1500), (8.3, 2200), (12.7, 2200), (12.9, 3600), (into - 0.05, 4200), (into + 0.1, 9000), (beside - 0.1, 7000), (beside + 0.9, 420), (end - 1, 260), (19.4, 160)])
    whole = ride(whole, [(0, -14), (1.6, 0), (3.3, 0), (3.5, -4), (8.2, -4), (8.4, -2), (into - 0.1, 0), (into + 0.12, 7), (beside - 0.1, 5), (beside + 0.9, -4), (end - 1.0, -8), (19.4, -40)])
    d.lay(fade(whole, 0.2, 0.6), 0, bus='bed', room='carriage', wet=-16)
    d.lay(cut(whole, into - 0.05, into + 1.6, 0.02, 0.6), into - 0.05, db=-7, room='tunnel', wet=-6, dry=None, bus='bed')
    # a whistle a long way ahead over the fields, and its short blast before the tunnel
    far = clean(r.rec(438775, 5.4, 16.6), (0, 1.6), 1.4)
    d.lay(wide(level(lp(hp(cut(far, 2.4, 10.4, 0.5, 1.2), 240), 2600), -33), 0.8), 0.5, room='valley', wet=-4, dry=-4, pan=-0.25)
    near = speed(cut(r.rec(870877, 2.0, 3.35), 0, 1.35, 0.05, 0.35), 1.0)
    d.lay(level(lp(hp(near, 200), 1900), -33), into - 1.75, room='valley', wet=-3, dry=-5, pan=0.3)
    # the mouth of the tunnel goes by the glass
    d.lay(peak(rush(0.9, [(0, 160), (0.35, 900), (0.9, 190)], 0.9, 'mouth') * np.interp(np.arange(int(0.9 * SR)) / SR, [0, 0.33, 0.4, 0.9], [0, 0.6, 1, 0]), -13), into - 0.36, pan=-0.35, room='tunnel', wet=-9)
    d.lay(peak(fade(deep(1.3, [(0, 74), (0.5, 41), (1.3, 34)], 0.4), 0.012, 1.0), -13), into)
    # the telegram: held, turned a little, and folded away
    paper = clean(r.rec(234886, 0, 38), (3.8, 5.0), 1.8)
    d.lay(level(hp(cut(paper, 5.3, 6.15, 0.05, 0.2), 500), -37), 3.55, pan=0.12, room='carriage', wet=-16)
    d.lay(level(hp(cut(paper, 28.5, 29.1, 0.05, 0.2), 500), -40), 6.1, pan=0.1, room='carriage', wet=-16)
    d.lay(level(hp(cut(paper, 12.6, 13.55, 0.04, 0.15), 450), -35), V + 7.0, pan=-0.05, room='carriage', wet=-14)
    d.lay(level(hp(cut(paper, 21.3, 21.75, 0.02, 0.15), 450), -37), V + 7.95, pan=-0.05, room='carriage', wet=-14)
    # his sleeve as he turns to the window, and the seat under him
    sleeve = r.rec(394026, 1.7, 5)
    d.lay(level(hp(cut(sleeve, 0.6, 1.55, 0.2, 0.4), 260), -41), V + 7.7, pan=-0.1, room='carriage', wet=-18)
    for at, k, side in ((1.9, 1, 0.5), (5.2, 3, -0.4), (10.9, 2, 0.6), (12.3, 5, -0.6)):
        d.lay(level(lp(speed(r.own(f'sfx/wagon_creak{k}'), -3), 2600), -44), at, pan=side, room='carriage', wet=-14)
    # he who is suddenly in the glass: the noise of the world goes, and something draws breath
    breath = clean(r.rec(274769, 0.6, 7.2), (5.4, 6.6), 1.3)
    d.lay(level(lp(hp(speed(cut(breath, 3.0, 5.2, 0.25, 0.7), -6), 90), 2400), -34), beside + 0.2, room='ward', wet=-10)
    d.lay(level(fade(drawn_in(peak(bowl(C3, 3, 'glass'), -6), 'well', 2.3), 0.4, 0.02), -31), beside - 2.15, room='well', wet=-14)
    d.lay(level(fade(deep(4.6, [(0, C1 * 1.06), (1.6, C1), (4.6, C1 * 0.98)], 0.7), 0.7, 2.6), -28), beside - 0.05)
    d.lay(level(hp(speed(r.own('sfx/whisper2'), -4), 160), -37), beside + 0.7, pan=-0.5, room='well', wet=-6, dry=-8)
    return d


def sleepers(r):
    """One breath in and out of each of several sleepers, slow ones, and where in it he turns from the one to the other."""
    b = clean(r.rec(274769, 0, 36), (6.2, 7.6), 1.25)
    takes = ((8.0, 9.05, 10.45), (10.75, 11.75, 13.15), (13.35, 14.15, 15.5), (15.65, 16.45, 17.8), (17.95, 18.65, 20.1), (24.0, 24.75, 26.2), (26.4, 27.35, 28.9), (29.4, 30.45, 31.9))
    return [(mono(cut(b, a, o, 0.1, 0.25)), m - a) for a, m, o in takes]


def ward(r):
    d = Desk(21.35, 3.0)
    lids, row, stair, key, back, there = V + 4.1, V + 8.7, V + 11.7, V + 13.9, 16.75, V + 15.1
    # the ward at night: its air, and the wind that goes round its windows
    air = level(hp(loop(r.rec(482878, 40, 70), 24.5), 40), -42)
    out = closing(wide(level(lp(r.own('amb/wind'), 1500), -36)[:, :int(24.5 * SR)], 0.8), [(0, 520), (4, 700), (9, 420), (14, 900), (24, 380)])
    hold = [(0, -10), (1.4, 0), (stair - 0.03, 0), (stair, -60), (back - 0.02, -60), (back, -3), (21, -3), (24, -30)]
    d.lay(ride(air, hold), 0, bus='bed')
    d.lay(ride(out, hold), 0, bus='bed', pan=-0.2)
    # eleven who sleep: each at his own pace, and then all at one
    each = sleepers(r)
    rng = seeded('sleepers')
    for i in range(11):
        side = 0.75 if i > 5 else -0.75
        deepness = (-3.5, -6, -1.5, -5, -7, -4, -2.5, -6.5, -5.5, -3, -4.5)[i]
        near = -39 - 1.6 * (i % 6)
        t = 0.3 + rng.uniform(0, 3.4)
        while t < stair:
            b, turn = each[rng.integers(len(each))]
            x = lp(speed(b, deepness * 0.8), 3600)
            together = np.clip((t - lids) / 4.0, 0, 1)
            at = t
            if together > 0.35: # the breath falls in with the others': one every three seconds and a half
                at = lids + 0.4 + 3.4 * round((t - lids - 0.4) / 3.4) + rng.normal(0, 0.28 * (1 - together) + 0.03)
            close = i == 0 and lids - 0.3 < at < row - 0.6
            d.lay(level(x, (-32 if close else near + 3.5 * together)), at, pan=side * (0.25 if close else 1), room='ward', wet=(-17 if close else -8), bus='bed')
            t = at + 3.4 + rng.normal(0, 0.5) * (1 - together)
    # what they say in it
    say = hp(r.rec(144904, 0.2, 9.6), 300)
    talk = heard_in(mono(cut(say, 0, 5.6, 1.5, 1.5)), 'ward')[:, :int(6.8 * SR)]
    d.lay(level(lp(talk, 3000), -39), lids + 1.4, bus='bed')
    for at, k, side in ((V + 9.9, 1, -0.6), (V + 10.7, 3, 0.55), (V + 11.2, 2, 0.1)):
        d.lay(level(hp(r.own(f'sfx/whisper{k}'), 260), -35), at, pan=side, room='ward', wet=-8, dry=-4)
    d.cut(stair, 0.05)
    # the stair: the floor is gone from under all of it
    d.lay(level(fade(drawn_in(peak(bowl(G2, 3, 'down'), -6), 'well', 1.5), 0.3, 0.01), -30), stair - 1.5)
    d.lay(peak(fade(deep(2.6, [(0, 82), (0.5, 46), (2.6, 30)], 0.5), 0.006, 1.6), -15), stair)
    d.lay(peak(lp(r.rec(268084, 0, 6.5), 240), -17), stair)
    wind = speed(r.own('amb/wind_ghost', 1, 9), -7)
    d.lay(ride(level(wind[:, :int(2.3 * SR)], -28), [(0, -12), (1.0, -5), (2.15, 5), (2.3, 3)]), stair, room='well', wet=-9)
    d.lay(peak(rush(2.3, [(0, 180), (1.2, 260), (2.25, 1300)], 0.8, 'fall') * np.linspace(0, 1, int(2.3 * SR)) ** 2.4, -15), stair - 0.03)
    steps = clean(r.rec(403600, 0, 8), (3.45, 3.55), 1.0, 0.2)
    feet = [cut(steps, a, a + 0.36, 0.006, 0.14) for a in (0.0, 0.5, 1.02, 1.55, 2.06, 2.6, 5.22, 5.55, 5.9, 6.18, 6.45, 6.85, 7.15)]
    for i in range(46):
        far = rng.uniform(0, 1) ** 0.6
        f = lp(speed(mono(feet[rng.integers(len(feet))]), rng.uniform(-4, 2)), 3800 - 2600 * far)
        d.lay(level(f, -27 - 15 * far), stair + 0.05 + rng.uniform(0, 2.05), pan=rng.uniform(-0.8, 0.8), room='well', wet=-6 + 5 * far, dry=-9 * far)
    d.cut(key, 0.05, -26)
    # the key: nothing but a note, and the metal of it
    d.lay(level(ride(speed(cut(r.rec(396293, 4, 9), 0, 5, 0.03, 0.4), -6.22), [(0, -6), (0.5, 0), (1.3, -2), (1.5, -30)])[:, :int(1.7 * SR)], -31), key, room='void', wet=-9)
    d.lay(peak(fade(bowl(C3 * 4, 3.2, 'key', 0.9, 1.6), 0.002, 1), -21), key + 0.03, room='void', wet=-7)
    d.lay(level(hp(r.own('sfx/key_chime1'), 900), -33), key + 0.12, pan=0.2, room='void', wet=-7, dry=-4)
    d.lay(level(fade(deep(1.6, [(0, C2), (1.6, C2)], 0.3), 0.05, 0.4), -31), key)
    d.cut(back, 0.05, -30)
    # back in the ward, and no one breathes: eleven heads turn on their pillows, all at once, to whoever has come to the doors
    turn = clean(r.rec(856380, 41, 46), (4.9, 5.0), 1.0, 0.2)
    for i in range(9):
        d.lay(level(hp(speed(mono(cut(turn, 0.3 + 0.35 * i, 1.0 + 0.35 * i, 0.12, 0.3)), rng.uniform(-3, 1)), 220), -33 - rng.uniform(0, 7)), back + 0.02 + rng.uniform(0, 0.12), pan=rng.uniform(-0.85, 0.85), room='ward', wet=-7)
    creak = r.rec(635481, 21.6, 24.2)
    d.lay(level(hp(speed(mono(creak), -2), 200), -37), back + 0.05, pan=0.5, room='ward', wet=-6)
    d.lay(peak(fade(deep(4.6, [(0, 58), (0.8, 37), (4.6, 31)], 0.6), 0.03, 2.4), -19), back + 0.25)
    d.lay(level(fade(rush(5.4, [(0, 210), (3.8, 330), (5.4, 200)], 0.55, 'comes') * np.interp(np.arange(int(5.4 * SR)) / SR, [0, 3.9, 5.4], [0.1, 1, 0]), 0.3, 1), -31), there + 0.3, room='ward', wet=-8)
    boards = [mono(r.own(f'sfx/step_stone{k}')) for k in (1, 2, 3, 4)]
    for i, at in enumerate((17.5, 18.42, 19.34, 20.26, 21.1)): # his steps, one for every one of ours
        d.lay(level(lp(speed(boards[i % 4], -5), 1900), -33 + 2.0 * i), at, room='ward', wet=-5, dry=-3)
    for i, at in enumerate((17.95, 19.0, 19.95, 20.8)): # and a heart
        for off, db in ((0, 0), (0.27, -4)):
            d.lay(peak(fade(deep(0.34, [(0, 62), (0.34, 38)], 0.35), 0.01, 0.26), -20 + 1.6 * i + db), at + off)
    d.lay(level(lp(hp(speed(cut(r.rec(538930, 1.0, 3.6), 0, 2.6, 0.5, 1.0), -4), 90), 2600), -34), 19.6, room='ward', wet=-10) # his coat, close enough to touch
    return d


def library(r):
    d = Desk(13.8, 2.4)
    flick, gone, back = V + 4.3, V + 5.9, V + 8.9
    # the reading room after hours: its great air, someone far off in it, the clock
    air = level(hp(loop(r.rec(639332, 60, 90), 16.5), 40), -40)
    far = level(lp(hp(r.rec(65608, 22, 40), 140), 1500), -43)[:, :int(16.5 * SR)]
    hold = [(0, -10), (1.2, 0), (gone - 0.02, 0), (gone, -60), (back - 0.02, -60), (back, 0), (13.4, 0), (16, -40)]
    d.lay(ride(air, hold), 0, bus='bed')
    d.lay(ride(far, hold), 0, bus='bed')
    tick = clean(r.rec(323626, 0, 14), (0.75, 0.95), 1.4)
    ticks = loop(cut(tick, 0.05, 12.0, 0.002, 0.002), 16.4, 0.01)
    d.lay(ride(level(hp(ticks, 300), -47), hold), 0, pan=0.45, room='hall', wet=-4, dry=-5, bus='bed')
    # one lamp, and one who sleeps with his face in a book
    hum = level(lp(loop(r.rec(866662, 2.3, 3.4), 15, 0.3), 1800), -44)
    d.lay(ride(hum, [(0, -14), (1.4, 0), (flick, 0), (flick + 0.05, 7), (flick + 0.1, -4), (flick + 0.17, 8), (flick + 0.24, -10), (flick + 0.3, 6), (flick + 0.44, -8), (flick + 0.47, -60), (back - 0.01, -60), (back, 1), (13.5, 0), (15, -40)]), 0, pan=-0.1, room='hall', wet=-18)
    each = sleepers(r)
    for at, k in ((0.5, 1), (4.1, 4)):
        d.lay(level(lp(speed(each[k][0], -4.5), 3000), -35), at, pan=-0.15, room='hall', wet=-13)
    for at, k in ((1.9, 1), (3.55, 2)): # somebody still turns pages, tables away
        d.lay(level(lp(r.own(f'sfx/page{k}'), 2600), -44), at, pan=0.6, room='hall', wet=-2, dry=-6)
    # the lamps fail, and there is only the moon; and then the floor is not there
    spark = r.rec(574100, 1.7, 5.0)
    d.lay(level(hp(cut(spark, 0.1, 0.62, 0.002, 0.05), 400), -31), flick, pan=-0.1, room='hall', wet=-10)
    d.lay(level(fade(drawn_in(peak(bowl(C3, 3, 'gone'), -6), 'well', 1.7), 0.4, 0.01), -30), gone - 1.7)
    d.cut(gone, 0.05, -40)
    d.lay(peak(fade(r.rec(856174, 0.35, 3.9), 0.012, 0.6), -16), gone)
    d.lay(peak(fade(deep(3.8, [(0, 88), (0.6, 44), (3.8, 30)], 0.5), 0.006, 2), -16), gone)
    grind = lp(speed(r.rec(844329, 5.0, 9.4), -4), 2400)
    d.lay(ride(level(grind[:, :int(3.9 * SR)], -32), [(0, 0), (1.4, -3), (3.6, -14), (3.9, -30)]), gone + 0.02, room='well', wet=-6)
    wind = speed(r.own('amb/wind_ghost', 2, 12), -5)
    d.lay(ride(level(wind[:, :int(4.0 * SR)], -32), [(0, -9), (1.6, -3), (3.0, 3), (3.92, 9), (4, -20)]), gone, room='well', wet=-9, bus='bed')
    rng = seeded('feet below')
    steps = clean(r.rec(403600, 0, 8), (3.45, 3.55), 1.0, 0.2)
    feet = [cut(steps, a, a + 0.36, 0.006, 0.14) for a in (0.0, 0.5, 1.02, 1.55, 2.06, 2.6, 5.22, 5.55, 5.9, 6.18)]
    for _ in range(60):
        f = lp(speed(mono(feet[rng.integers(len(feet))]), rng.uniform(-6, 0)), rng.uniform(700, 1900))
        d.lay(level(f, rng.uniform(-44, -36)), gone + 0.3 + rng.uniform(0, 3.4), pan=rng.uniform(-0.9, 0.9), room='well', wet=0, dry=-10)
    leaves = [r.own('sfx/zann_paper1'), r.own('sfx/zann_paper2')]
    for at, k, db in ((gone + 0.1, 0, -29), (gone + 1.2, 1, -35), (gone + 2.2, 0, -41)): # what lay on the table goes round over it
        d.lay(level(hp(speed(leaves[k], -2 * k), 400), db), at, pan=0.3 - 0.4 * k, room='well', wet=-5)
    d.lay(peak(rush(1.6, [(0, 220), (1.55, 1600)], 0.8, 'up') * np.linspace(0, 1, int(1.6 * SR)) ** 3, -17), back - 1.6)
    d.cut(back, 0.05, -34)
    # and it was nothing: the lamp, the clock, two who stand there
    d.lay(level(hp(cut(spark, 1.42, 1.62, 0.001, 0.08), 500), -38), back, pan=-0.1, room='hall', wet=-8)
    d.lay(level(lp(speed(each[5][0], -2.5), 3000), -34), back + 1.0, pan=0.2, room='hall', wet=-12)
    cloth = hp(speed(cut(r.rec(538930, 9.0, 11.0), 0, 2, 0.5, 0.8), -2), 160)
    d.lay(level(lp(cloth, 3200), -39), V + 9.3, pan=0.1, room='hall', wet=-13)
    d.lay(level(lp(r.own('sfx/step_boards2'), 2400), -40), V + 10.6, pan=0.25, room='hall', wet=-7)
    return d


def desk(r):
    d = Desk(16.3, 2.4)
    draw, give = 0.9, 8.0
    # a study late at night: the wind at its window, a small clock
    air = level(hp(loop(r.rec(482878, 90, 120), 18.7), 40), -43)
    out = closing(level(lp(hp(r.own('amb/wind_cold', 3, 22), 70), 1300), -40), [(0, 420), (6, 650), (12, 380), (18, 600)])
    d.lay(ride(air, [(0, -10), (1, 0), (16, 0), (18.5, -30)]), 0, bus='bed')
    d.lay(ride(out[:, :int(18.6 * SR)], [(0, -10), (1.2, 0), (15.6, 0), (18.5, -30)]), 0, bus='bed', pan=0.3)
    tick = clean(r.rec(323626, 0, 14), (0.75, 0.95), 1.4)
    d.lay(ride(level(hp(loop(cut(tick, 0.05, 12.0, 0.002, 0.002), 18.5, 0.01), 500), -50), [(0, -8), (1, 0), (16, 0), (18.4, -30)]), 0, pan=-0.6, room='study', wet=-9, bus='bed')
    # the pen: as fast as it goes over the sheet, and nothing where it is lifted
    pen = np.array(r.times['pen'])
    t = np.arange(int((len(pen) / 100 + 0.1) * SR)) / SR
    v = np.interp(t, np.arange(len(pen)) / 100 + 0.005, pen, right=0) / pen.max()
    v = np.clip(lp(v[None], 30, 1)[0], 0, 1)
    nib = mono(loop(hp(r.rec(337087, 0.3, 9.0), 260), t[-1] + 0.1, 0.4))[:, :len(t)]
    nib = level(nib / np.sqrt(np.maximum(lp(nib ** 2, 6, 1), 1e-9)), -28) # (its own strokes evened out: the hand's are laid on it)
    grain = level(hp(noise(t[-1] + 0.1, 'nib', 1), 2600)[:, :len(t)], -43)
    d.lay(bell((nib + grain) * v ** 0.8, 3400, 4, 0.8), draw, pan=0.02, room='study', wet=-16)
    down = [i / 100 for i in range(1, len(pen)) if pen[i] > 0 and pen[i - 1] <= 0] + [0.0]
    for s in down: # it is set down on a table: the wood says so
        d.lay(peak(lp(noise(0.03, ('tap', s), 1) * np.exp(-np.linspace(0, 7, int(0.03 * SR))), 1500), -31), draw + s, room='study', wet=-12)
    d.lay(level(hp(r.own('sfx/page1'), 300), -40), 0.15, pan=0.1, room='study', wet=-14)
    d.lay(level(hp(cut(r.rec(394026, 2.2, 3.4), 0, 1.2, 0.2, 0.5), 240), -44), 3.1, pan=0.15, room='study', wet=-16)
    # the sign is whole, and something in it answers
    sing = speed(cut(r.rec(449950, 12, 19), 0, 7, 1.2, 3.5), -0.3)
    d.lay(level(ride(sing[:, :int(4.4 * SR)], [(0, -16), (1.0, 0), (2.2, -4), (4.3, -40)]), -33), V + 4.3, room='void', wet=-9)
    d.lay(peak(fade(bowl(C3 * 2, 4, 'sign', 0.6, 1.8), 0.25, 1.5), -25), V + 4.75, room='void', wet=-8)
    d.lay(level(fade(deep(2.6, [(0, C2), (2.6, C2)], 0.4), 0.8, 1.4), -31), V + 4.2)
    # he brings a lantern: his steps, its handle
    wood = [mono(r.own(f'sfx/step_boards{k}')) for k in (1, 3, 4)]
    for s, k in ((-1.24, 0), (-0.62, 1), (0.02, 2)):
        d.lay(level(lp(speed(wood[k], -2), 1800), -37), give + s, pan=0.25, room='study', wet=-10)
    rattle = clean(r.rec(516739, 0, 17.6), (12.95, 13.7), 1.7)
    shut = clean(r.rec(516740, 0, 21), (4.9, 5.5), 1.7)
    for s, a, b, db in ((-0.95, 0.45, 1.05, -38), (-0.25, 6.2, 6.62, -39), (0.55, 8.35, 8.9, -40), (1.05, 13.95, 14.3, -41)):
        d.lay(level(hp(mono(cut(rattle, a, b, 0.03, 0.15)), 350), db), give + s, pan=0.25, room='study', wet=-13)
    d.lay(level(hp(mono(cut(shut, 15.12, 15.6, 0.004, 0.25)), 180), -29), give + 1.58, pan=0.18, room='study', wet=-11) # set down
    d.lay(peak(lp(fade(deep(0.16, [(0, 170), (0.16, 95)]), 0.002, 0.13), 700), -24), give + 1.6, pan=0.18, room='study', wet=-10)
    squeak = clean(r.rec(516740, 0, 21), (4.9, 5.5), 1.5)
    for a, b, at, db in ((10.0, 10.42, 2.74, -37), (10.62, 11.1, 3.44, -36)): # the wheel of its wick, twice
        d.lay(level(hp(speed(mono(cut(squeak, a, b, 0.03, 0.1)), 4), 900), db), give + at, pan=0.18, room='study', wet=-14)
    puff = lp(hp(r.own('sfx/atk_fwoosh2'), 90), 900)
    d.lay(level(fade(puff[:, :int(1.3 * SR)], 0.35, 0.8), -37), give + 3.2, pan=0.15, room='study', wet=-14) # the flame stands up
    d.lay(ride(level(lp(hp(loop(r.rec(159386, 4, 12), 7, 1), 500), 5200), -49), [(0, -14), (1, 0), (5.3, 0), (6.8, -30)]), give + 3.0, pan=0.12, bus='bed')
    # lifted by its handle, held out over the table, and let go of
    for s, a, b, db in ((4.42, 7.25, 7.8, -34), (5.0, 9.45, 9.8, -40), (5.75, 2.55, 2.95, -41)):
        d.lay(level(hp(mono(cut(rattle, a, b, 0.02, 0.18)), 350), db), give + s, pan=0.1, room='study', wet=-13)
    d.lay(level(hp(cut(r.rec(538930, 3.0, 4.6), 0, 1.6, 0.4, 0.7), 200), -41), give + 4.3, pan=0.15, room='study', wet=-16)
    d.lay(level(r.rec(704770, 0.5, 1.45), -38), give + 6.35, pan=0.02, room='study', wet=-14) # a gloved hand closes round its foot
    d.lay(level(hp(mono(cut(shut, 13.72, 14.05, 0.002, 0.2)), 500), -33), give + 7.63, pan=0.1, room='study', wet=-10) # the handle falls to
    d.lay(level(hp(mono(cut(shut, 14.75, 15.0, 0.002, 0.15)), 600), -40), give + 7.9, pan=0.1, room='study', wet=-10)
    # what it is for, nobody asks: under the light there is a note that should not be there
    d.lay(level(fade(deep(4.6, [(0, C1 * 2), (4.6, C1 * 1.9)], 0.6), 1.6, 1.8), -31), give + 5.6)
    d.lay(level(fade(drawn_in(peak(bowl(G2, 4, 'lamp'), -6), 'well', 3.0), 1.0, 0.05), -35), give + 5.3)
    return d


def bench(r):
    d = Desk(20.7, 3.6)
    dark, own, dream = V + 8.5, V + 9.75, V + 10.6
    strikes = (V + 4.25, V + 6.9, V + 9.55)
    # the reading room, empty: he lies down in it
    air = level(hp(loop(r.rec(639332, 120, 150), 13), 40), -40)
    d.lay(ride(air, [(0, -12), (1.4, 0), (dark, 0), (dream - 0.25, -26), (dream, -60)])[:, :int((dream + 0.1) * SR)], 0, bus='bed')
    sit = r.rec(454378, 0, 11)
    d.lay(level(hp(cut(sit, 0.95, 1.8, 0.05, 0.25), 70), -36), 0.35, pan=-0.1, room='hall', wet=-9)
    d.lay(level(hp(cut(sit, 7.75, 8.5, 0.08, 0.3), 120), -41), 1.5, pan=-0.15, room='hall', wet=-9)
    d.lay(level(hp(cut(r.rec(538930, 4.6, 6.4), 0, 1.8, 0.4, 0.8), 200), -42), 1.1, pan=-0.1, room='hall', wet=-12)
    rattle = clean(r.rec(516739, 0, 17.6), (12.95, 13.7), 1.7)
    d.lay(level(hp(mono(cut(rattle, 16.1, 16.6, 0.02, 0.2)), 350), -43), 2.35, pan=-0.3, room='hall', wet=-9)
    # the clock: across the room, then at one's ear; it strikes, and stops
    clock = clean(r.rec(609763, 0, 26), (0.35, 0.55), 1.3)
    ticks = loop(cut(clock, 0.12, 23.3, 0.002, 0.002), 13, 0.01)[:, :int((own + 0.3) * SR)]
    d.lay(ride(level(ticks, -36), [(0, -11), (V + 2.65, -10), (V + 2.75, 2), (V + 6.55, 2), (V + 6.65, -7), (own + 0.3, -9)]), 0, pan=0.25, room='hall', wet=-8)
    struck = r.rec(609763, 27.45, 40)
    first = speed(cut(struck, 0.0, 2.55, 0.003, 0.02), -1.48)
    for i, at in enumerate(strikes):
        d.lay(level(hp(first, 60), -27 - (0, 5, 7)[i]), at, pan=0.25 - 0.1 * i, room='hall', wet=-8)
    # breath
    each = sleepers(r)
    d.lay(level(lp(speed(each[2][0], -3), 3200), -36), V + 6.75, pan=-0.05, room='hall', wet=-16)
    # the lamps go out, one after another, from the far end to the near
    snap = r.rec(574100, 0, 17)
    clicks = [cut(snap, a, a + 0.22, 0.001, 0.12) for a in (0.43, 5.06, 6.48, 12.6, 16.06)]
    for i, k in enumerate(np.linspace(0, 1, 8) ** 0.75):
        near = i / 7
        d.lay(level(lp(hp(mono(clicks[i % 5]), 200), 2200 + 4200 * near), -41 + 10 * near), dark + 1.62 * k, pan=(-0.7, 0.7, -0.5, 0.5, -0.35, 0.4, -0.2, 0.15)[i], room='hall', wet=-3 - 6 * near)
    d.lay(level(fade(rush(0.8, [(0, 700), (0.8, 180)], 0.9, 'out'), 0.03, 0.6), -38), own + 0.05, pan=-0.25, room='hall', wet=-10) # and his own
    d.lay(level(fade(drawn_in(peak(bowl(C3, 4, 'dream'), -6), 'void', 2.4), 0.8, 0.02), -29), dream - 2.4)
    d.cut(dream, 0.5, -44)
    # beyond the windows: the clock's last stroke does not end
    d.lay(ride(level(lp(drawn_out(first[:, int(0.25 * SR):], 5.0, 0.4, 'stroke'), 2600), -34), [(0, -10), (1.2, 0), (5, -5), (9, -14), (11.5, -40)]), dream - 0.3, pan=0.1, room='void', wet=-9)
    d.lay(peak(fade(deep(6.5, [(0, C2 * 1.12), (0.8, C2), (6.5, C2)], 0.35), 0.05, 4.5), -21), dream)
    d.lay(peak(fade(bowl(C3, 9, 'town', 0.8, 5), 0.02, 3), -23), dream + 0.02, room='void', wet=-7)
    night = closing(level(hp(r.own('amb/wind_ghost', 0.6, 14.6), 90), -34), [(0, 700), (3, 1500), (7, 2600), (12, 1800)])
    d.lay(ride(night[:, :int(12.2 * SR)], [(0, -16), (1.5, -3), (6.5, 2), (8.8, 0), (12.1, -40)]), dream, bus='bed', room='void', wet=-14)
    sea = lp(hp(r.own('amb/surf', 3, 18), 60), 900)
    d.lay(ride(level(wide(sea, 0.8), -37)[:, :int(12.2 * SR)], [(0, -30), (4.5, -14), (8, 0), (9, 0), (12.1, -40)]), dream, bus='bed', room='valley', wet=-10)
    flap = lp(hp(speed(r.rec(57280, 12.5, 20), -5), 70), 1600)
    d.lay(ride(level(wide(flap, 0.7), -39), [(0, -20), (1.2, 0), (4.4, 2), (5.6, -30)])[:, :int(5.7 * SR)], dream + 0.2, room='hall', wet=-9)
    d.lay(level(hp(cut(sit, 7.75, 8.5, 0.05, 0.3), 90), -37), V + 13.2, pan=-0.1, room='hall', wet=-9) # he sits up
    d.lay(level(hp(cut(r.rec(538930, 6.6, 8.6), 0, 2, 0.4, 0.8), 180), -40), V + 13.4, pan=-0.1, room='hall', wet=-12)
    toll = lp(hp(speed(r.rec(824588, 8.55, 11.6), -5), 120), 1500)
    for at, db, side in ((V + 14.6, -39, 0.35), (V + 17.6, -36, 0.3)): # a bell in a town that is not there
        d.lay(level(mono(fade(toll, 0.004, 0.8)), db), at, pan=side, room='valley', wet=-1, dry=-8)
    glow = speed(cut(r.rec(449950, 20, 30), 0, 10, 2.5, 3.5), -0.3 - 12)
    d.lay(level(fade(glow[:, :int(11 * SR)], 0, 4), -35), dream + 0.6, room='void', wet=-9)
    return d


SCENES = {'train': train, 'ward': ward, 'library': library, 'desk': desk, 'bench': bench}
