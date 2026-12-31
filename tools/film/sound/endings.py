"""What is heard in the scenes after the endings (data/filmsEnding.ts), each laid out by its own seconds. Nobody speaks over them, so they carry more: a slow music of voices, bowls and one low
tone, in C, goes from scene to scene across the cuts of each film; the title's theme, in C minor, comes again only with the card after them.
"""
import numpy as np

from desk import (SR, Desk, bell, bowl, clean, closing, curve, cut, deep, drawn_in, drawn_out, fade, gain, hp, level, loop, lp, mono, noise, peak, ride, rush, seeded, speed, wide)
from intro import C1, C2, C3, G2, sleepers

E3 = 164.81


def slice_of(music, start, length, tail, join):
    """The seconds of a film's music that a scene has: from its beginning, over the join it comes in by, and on into the next's."""
    x = music[:, int(start * SR):int((start + length + tail) * SR)]
    return fade(x, max(join, 0.02), max(tail, 0.02))


def notes(points, length, pan=0.0):
    """Bowls touched: `points` [(second, hertz, decibels, seconds it rings), ...]."""
    out = np.zeros((2, int(length * SR)))
    for i, (at, hz, db, ring) in enumerate(points):
        x = bowl(hz, min(ring * 3, length - at), ('note', i, hz), 0.55, ring) * gain(db)
        a = int(at * SR)
        out[:, a:a + x.shape[1]] += x[:, :out.shape[1] - a]
    return out


# --- the seal -----------------------------------------------------------------------------------------------------------------------------------------------------------------

def _seal(r):
    """Its music, 34 s of it: a chord that lets the light in, warmer as they wake, and the lesson under which it stops."""
    warm = level(r.rec(872329, 2, 38), -30)
    warm = closing(warm, [(0, 500), (5, 900), (9, 1500), (13, 2600), (18, 5200), (21, 2600), (28, 1500), (34, 900)])
    warm = ride(warm, [(0, -26), (3.5, -9), (8, -5), (12, -3), (15, 2), (18, 3), (21, -6), (27, -9), (34, -9)])
    ring = notes([(0.9, C3, -24, 4), (6.3, E3 * 2, -27, 3), (8.7, C3 * 3, -27, 3.2), (12.6, C3 * 4, -25, 3.5), (15.4, E3 * 2, -24, 3.5), (17.2, C3 * 3, -25, 3.5)], secs_of(warm))
    n = min(warm.shape[1], ring.shape[1])
    return warm[:, :n] + ring[:, :n]


def secs_of(x):
    return x.shape[1] / SR


def birds(r, a, b, db, below=1300):
    return level(wide(hp(r.rec(853112, a, b), below, 3), 0.35), db)


def dawn(r):
    d = Desk(12.8, 2.0)
    d.lay(slice_of(_seal(r), 0, 12.8, 1.5, 0.02), 0, bus='bed', room='hall', wet=-14)
    air = level(hp(loop(r.rec(639332, 200, 230), 14.8), 40), -43)
    d.lay(ride(air, [(0, -14), (2, 0), (12, 0), (14.6, -30)]), 0, bus='bed')
    song = closing(birds(r, 6, 21, -37), [(0, 2600), (3.5, 4200), (9, 6500), (14, 7000)]) # beyond the glass, and the glass warms
    d.lay(ride(song[:, :int(14.8 * SR)], [(0, -16), (3, -4), (6, 0), (8.6, -7), (12.6, -4), (14.7, -20)]), 0, pan=-0.25, bus='bed', room='hall', wet=-10)
    toll = lp(hp(speed(r.rec(824588, 8.55, 11.6), -5), 120), 1400)
    for at, db in ((0.7, -36), (3.6, -39)):
        d.lay(level(mono(fade(toll, 0.004, 0.8)), db), at, pan=-0.4, room='valley', wet=-1, dry=-9)
    # he wakes: a breath, the lids; the bench; his coat
    b = clean(r.rec(274769, 0, 7.6), (6.2, 7.6), 1.25)
    d.lay(level(lp(speed(mono(cut(b, 1.35, 3.35, 0.2, 0.3)), -3), 4200), -31), 3.05, room='hall', wet=-15)
    d.lay(level(lp(speed(mono(cut(b, 3.75, 5.6, 0.1, 0.6)), -4), 3000), -33), 6.0, pan=0.05, room='hall', wet=-13)
    sit = r.rec(454378, 0, 11)
    d.lay(level(hp(cut(sit, 7.75, 8.55, 0.06, 0.3), 80), -30), 5.35, room='hall', wet=-9)
    d.lay(level(hp(cut(sit, 0.98, 1.4, 0.02, 0.2), 80), -35), 6.35, pan=0.1, room='hall', wet=-9)
    d.lay(level(hp(cut(r.rec(538930, 4.6, 6.6), 0, 2, 0.4, 0.8), 180), -35), 5.15, room='hall', wet=-12)
    # the glove opens, and what lies in it
    d.lay(level(hp(cut(r.rec(536187, 0.6, 3.4), 0, 1.5, 0.2, 0.5), 200), -36), 6.3, pan=0.08, room='hall', wet=-15)
    d.lay(level(hp(cut(r.rec(536187, 6.1, 8.6), 0, 1.0, 0.2, 0.4), 200), -40), 8.75, pan=0.06, room='hall', wet=-15)
    d.lay(level(hp(r.own('sfx/key_chime2'), 1200), -37), 7.15, pan=0.08, room='void', wet=-5, dry=-6)
    # it goes to ash: a fine dry running, and its note goes down with it
    sand = clean(r.rec(627070, 11.2, 21.4), (10.05, 10.2), 0.6)
    runs = hp(speed(cut(sand, 0.8, 5.4, 0.8, 1.6), 3), 1500)
    d.lay(ride(level(runs, -31), [(0, -10), (1.2, 0), (2.6, -1), (3.9, -14)]), 8.7, pan=0.05, room='hall', wet=-15)
    d.lay(ride(level(hp(speed(cut(sand, 5.6, 10.0, 0.5, 1.5), 7), 3200), -37), [(0, -8), (1.5, 0), (3, -6)]), 9.2, pan=0.2, room='void', wet=-10)
    glass = speed(cut(r.rec(396293, 4, 10), 0, 6, 1.0, 2.5), -6.22)
    d.lay(level(lp(glass[:, :int(4.6 * SR)], 1800), -41), 8.5, room='void', wet=-6)
    return d


def woken(r):
    d = Desk(7.4, 2.2)
    d.lay(slice_of(_seal(r), 11.3, 7.4, 1.4, 1.4), 0, bus='bed', room='ward', wet=-14)
    song = birds(r, 24, 35, -34, 1200)
    d.lay(ride(song[:, :int(9.6 * SR)], [(0, -12), (1.4, 0), (7, 0), (9.4, -24)]), 0, pan=-0.45, bus='bed', room='ward', wet=-9)
    air = level(hp(loop(r.rec(482878, 40, 70), 9.6), 40), -42)
    d.lay(ride(air, [(0, -14), (1.4, 0), (7.2, 0), (9.4, -24)]), 0, bus='bed')
    # they sit up, one after another: springs, blankets, a breath held for a very long time let go
    springs, sheets, rng = r.rec(635481, 18, 62), clean(r.rec(856380, 25, 34), (0.0, 0.1), 0.3), seeded('woken')
    each = sleepers(r)
    iron = ((0.4, 1.7), (3.6, 4.9), (9.3, 10.7), (16.6, 18.2), (21.4, 23.0), (26.9, 28.6), (36.3, 37.8), (42.2, 43.4))
    for i, (at, side, near) in enumerate(((0.6, 0.55, 0.7), (1.3, 0.75, 0.4), (1.85, -0.5, 0.6), (2.35, 0.8, 0.25), (3.05, 0.2, 1.0), (3.75, -0.7, 0.45), (4.45, -0.8, 0.3))):
        a, b = iron[i]
        d.lay(level(hp(mono(cut(springs, a, b, 0.05, 0.4)), 140), -41 + 8 * near), at + 0.1, pan=side, room='ward', wet=-6 - 5 * near)
        d.lay(level(hp(mono(cut(sheets, 0.6 + 0.9 * i, 2.0 + 0.9 * i, 0.3, 0.6)), 220), -42 + 7 * near), at + rng.uniform(0, 0.25), pan=side, room='ward', wet=-8 - 5 * near)
        d.lay(level(lp(speed(each[i][0], rng.uniform(-3, 1)), 4200), -42 + 7 * near), at + 1.0 + rng.uniform(0, 0.4), pan=side, room='ward', wet=-9 - 4 * near)
    talk = lp(hp(r.own('amb/murmur', 4, 12), 220), 2200) # and somebody says something, for the first time in weeks
    d.lay(ride(level(talk, -40), [(0, -30), (3, -4), (5.5, 0), (7.6, -30)]), 1.4, pan=0.2, bus='bed', room='ward', wet=-5)
    foot = clean(r.rec(403600, 0, 8), (3.45, 3.55), 1.0, 0.2)
    for at, a in ((5.3, 1.02), (6.1, 1.55)):
        d.lay(level(lp(mono(cut(foot, a, a + 0.36, 0.006, 0.14)), 2600), -38), at, pan=0.5, room='ward', wet=-6)
    return d


def lecture(r):
    d = Desk(13.2, 1.4)
    draw, sees, falls = 3.4, 10.75, 11.35
    music = slice_of(_seal(r), 17.5, 13.2, 0.4, 1.2)
    d.lay(music[:, :int((sees + 0.3) * SR)], 0, bus='bed', room='theatre', wet=-16)
    # the hall: thirty people who listen, a bird at the window
    hall = level(lp(hp(r.rec(258094, 40, 55), 160), 2400), -42)[:, :int(14.5 * SR)]
    d.lay(ride(hall, [(0, -10), (1.2, 0), (6, -1), (sees - 0.6, -5), (falls, -22), (13.2, -34)]), 0, bus='bed')
    air = level(hp(loop(r.rec(482878, 100, 130), 14.6), 40), -44)
    d.lay(air, 0, bus='bed')
    song = birds(r, 44, 60, -44, 1500)
    d.lay(ride(song[:, :int(14.4 * SR)], [(0, -10), (1.4, 0), (9.5, -2), (falls, -30)]), 0, pan=0.55, bus='bed', room='theatre', wet=-8)
    d.lay(level(lp(hp(r.rec(272029, 0, 0.9), 150), 2600), -42), 5.45, pan=-0.6, room='theatre', wet=-3, dry=-5)
    d.lay(level(hp(lp(r.rec(276473, 0.1, 1.2) if r.has(276473) else r.own('sfx/wagon_creak4'), 3000), 200), -45), 7.4, pan=0.5, room='theatre', wet=-4, dry=-4)
    # the chalk: every stroke of it as fast as it goes, dry, with the squeak that nobody can bear; and the knock where it is set down
    way = np.array(r.times['chalk'])
    t = np.arange(int((len(way) / 100 + 0.1) * SR)) / SR
    v = np.interp(t, np.arange(len(way)) / 100 + 0.005, way, right=0) / way.max()
    v = np.clip(lp(v[None], 34, 1)[0], 0, 1)
    real = mono(clean(r.rec(210319, 0, 7.3), (4.1, 4.55), 1.5))
    scrape = np.concatenate([cut(real, a, b, 0.03, 0.03) for a, b in ((1.05, 1.7), (1.9, 2.5), (2.95, 3.9), (4.75, 5.3), (5.5, 5.8), (6.1, 6.3))], 1)
    scrape = hp(loop(scrape, t[-1] + 0.1, 0.04)[:, :len(t)], 700)
    scrape = level(scrape / np.sqrt(np.maximum(lp(scrape ** 2, 9, 1), 1e-9)), -29)
    dust = level(bell(hp(noise(t[-1] + 0.1, 'chalk', 1), 1800), 4200, 7, 0.9)[:, :len(t)], -38)
    rng = seeded('squeak')
    pitch = 2300 + 500 * np.interp(t, np.arange(0, t[-1] + 1, 0.11), rng.normal(0, 1, len(np.arange(0, t[-1] + 1, 0.11)))) + 1500 * v
    slips = np.clip((v - 0.62) * 4, 0, 1) * (np.interp(t, np.arange(0, t[-1] + 1, 0.23), rng.random(len(np.arange(0, t[-1] + 1, 0.23)))) > 0.72)
    squeak = np.sin(2 * np.pi * np.cumsum(pitch) / SR) * lp(slips[None], 40, 1)[0] * gain(-43)
    d.lay((scrape + dust) * v ** 0.7 + squeak[None], draw, pan=0.15, room='theatre', wet=-11)
    for s in [0.0] + [i / 100 for i in range(1, len(way)) if way[i] > 0 and way[i - 1] <= 0]:
        n = np.arange(int(0.09 * SR)) / SR
        knock = np.sin(2 * np.pi * 185 * n) * np.exp(-n / 0.016) + 0.8 * hp(noise(0.09, ('knock', s), 1), 1500)[0] * np.exp(-n / 0.004)
        d.lay(peak(knock[None], -22), draw + s, pan=0.15, room='theatre', wet=-8)
    # he sees what he has drawn. Nothing is left to hear but that; and the chalk
    d.lay(level(fade(drawn_in(peak(bowl(C3 * 0.944, 4, 'sees'), -6), 'void', 2.6), 0.8, 0.02), -30), sees - 2.4)
    d.lay(peak(fade(deep(3.6, [(0, C1 * 2 * 1.06), (0.7, C2 * 0.944), (3.6, C2 * 0.944)], 0.6), 0.04, 1.2), -17), sees + 0.1)
    glass = speed(cut(r.rec(396293, 4, 10), 0, 6, 0.6, 1.5), -6.22 - 1)
    d.lay(level(glass[:, :int(3.6 * SR)], -34), sees + 0.05, room='void', wet=-8)
    d.lay(level(hp(cut(real, 0.2, 0.34, 0.001, 0.05), 900), -27), falls, pan=0.2, room='theatre', wet=-8)
    for i, (at, db) in enumerate(((0.5, -19), (0.785, -25), (1.03, -30), (1.2, -34), (1.33, -38))):
        n = np.arange(int(0.12 * SR)) / SR
        tick = sum(np.sin(2 * np.pi * f * n + i) * np.exp(-n / q) for f, q in ((1480 + 90 * i, 0.012), (3150, 0.007), (5200, 0.004))) + 0.7 * np.sin(2 * np.pi * 140 * n) * np.exp(-n / 0.02)
        d.lay(peak(tick[None], db), falls + at, pan=0.22 + 0.03 * i, room='theatre', wet=-7)
    return d


# --- the silver key ----------------------------------------------------------------------------------------------------------------------------------------------------------

def _key(r):
    """The Gate's music, 13 s: one enormous low chord, voices over it that open as the light does."""
    low = speed(r.rec(864694, 20, 31), -4)[:, :int(13.4 * SR)]
    low = ride(closing(level(low, -27), [(0, 300), (4, 700), (9, 1800), (13, 2400)]), [(0, -18), (2.2, 0), (9, 3), (10.4, 4), (13.2, -24)])
    high = r.rec(872324, 14.6, 28.0)[:, :int(13.4 * SR)]
    high = ride(closing(level(high, -26), [(0, 500), (4.5, 900), (7, 2600), (10, 9000), (13, 5000)]), [(0, -30), (2.5, -14), (6, -7), (9.8, 4), (10.8, 3), (13.2, -26)])
    ring = notes([(0.7, C2, -14, 6), (2.9, C3 * 1.5, -20, 5), (4.6, E3 * 2, -23, 4), (6.3, C3 * 2, -17, 5), (7.5, C3 * 3, -20, 4), (8.5, E3 * 4, -23, 3), (9.4, C3 * 4, -21, 4)], 13.4)
    return low + high[:, :low.shape[1]] + ring[:, :low.shape[1]]


def gate(r):
    d = Desk(10.4, 3.0)
    d.lay(_key(r)[:, :int(13.4 * SR)], 0, room='void', wet=-13, bus='bed')
    d.lay(ride(level(lp(hp(r.rec(632751, 20, 33.4), 30), 420), -34), [(0, -20), (2, 0), (9, 2), (13.3, -30)]), 0, bus='bed')
    dust = level(wide(hp(r.own('amb/wind_ghost', 0.6, 14), 500), 0.7), -40)
    d.lay(ride(dust[:, :int(13.3 * SR)], [(0, -20), (2, 0), (8, 3), (13.2, -30)]), 0, room='void', wet=-9, bus='bed')
    # the Guide, who does not speak; what he holds
    d.lay(level(lp(speed(r.own('sfx/umr_hum1'), -5), 1200), -35), 1.0, pan=-0.25, room='void', wet=-7)
    d.lay(level(lp(speed(r.own('sfx/umr_hum2'), -3), 1500), -35), 4.4, pan=-0.2, room='void', wet=-7)
    d.lay(level(lp(speed(r.own('sfx/umr_pulse1'), -4), 1600), -33), 3.1, pan=-0.2, room='void', wet=-8)
    sing = speed(cut(r.rec(449950, 8, 20), 0, 12, 3, 4), -0.3 + 7)
    d.lay(ride(level(sing[:, :int(7.6 * SR)], -38), [(0, -12), (4, 0), (7.5, -14)]), 1.6, pan=-0.15, room='void', wet=-9)
    for at, k in ((0.35, 1), (1.45, 3), (2.6, 2), (3.75, 4)): # his own steps on that floor
        d.lay(level(lp(speed(mono(r.own(f'sfx/step_stone{k}')), -2), 2600), -38), at, pan=0.3, room='void', wet=-5)
    # the light grows until there is nothing else
    d.lay(peak(rush(4.3, [(0, 200), (2.6, 500), (4.2, 3400)], 1.0, 'light') * np.linspace(0, 1, int(4.3 * SR)) ** 2.6, -21), 6.1, room='void', wet=-10)
    d.lay(level(fade(drawn_in(peak(bowl(C3 * 2, 5, 'light'), -6), 'void', 4.0), 1.5, 0.05), -29), 6.3)
    d.lay(peak(fade(deep(3.2, [(0, C1 * 1.5), (1.0, C2), (3.2, C2)], 0.3), 0.7, 1.4), -20), 8.4)
    return d


def vigil(r):
    d = Desk(16.0, 0.6)
    still = 8.2 # the days go by until then, nine of them; and then it is only an evening
    pace = np.linspace(0.4, still, 10)
    d.lay(ride(fade(_key(r)[:, int(8.6 * SR):], 0.6, 1.0), [(0, -3), (4.6, -14)]), 0, room='hall', wet=-10, bus='bed')
    t = np.arange(int(16.6 * SR)) / SR
    day = np.where(t < still, 0.5 - 0.5 * np.cos(2 * np.pi * np.clip(t - 0.4, 0, None) / (pace[1] - pace[0])), 0)
    morning, night = birds(r, 60, 77, -33, 1100)[:, :len(t)], level(hp(r.own('amb/crickets', 2, 19), 900), -37)[:, :len(t)]
    late = np.interp(t, [still - 0.3, still + 1.6], [0, 1])
    d.lay(morning * (day * np.interp(t, [0, 1.2], [0.2, 1]))[None] * gain(1.0), 0, pan=-0.2, room='hall', wet=-10, bus='bed')
    d.lay(night * np.maximum((1 - day) * (t < still) * np.interp(t, [0, 1.2], [0, 1]), 0.4 * late)[None], 0, pan=0.2, room='hall', wet=-10, bus='bed')
    for i, at in enumerate(pace[:-1]): # each day's light goes across the room
        d.lay(level(fade(rush(0.95, [(0, 240), (0.45, 900), (0.95, 260)], 0.8, ('day', i)), 0.35, 0.45), -37), at, pan=0.6 * (-1) ** i, room='hall', wet=-9)
        d.lay(level(hp(r.own(f'sfx/page{1 + i % 2}'), 500), -39 - 0.6 * i), at + 0.3, pan=0.1, room='hall', wet=-11)
    tick = clean(r.rec(609763, 0, 26), (0.35, 0.55), 1.3)
    one, two = [mono(cut(tick, a, a + 0.3, 0.002, 0.12)) for a in (0.12, 0.73)]
    s, n = 0.4, 0
    while s < 15.05: # the clock, a day to every second of it, slowing to its own time
        k = np.clip((s - (still - 1.6)) / 1.9, 0, 1)
        d.lay(level(one if n % 2 == 0 else two, -41 + 4 * k), s, pan=0.35, room='hall', wet=-8)
        s += 0.085 * (1 - k) + 0.615 * k if k < 1 else 0.615
        n += 1
    air = level(hp(loop(r.rec(639332, 200, 230), 16.6), 40), -41)
    d.lay(ride(air, [(0, -20), (2, -4), (still, 0), (15.1, 0), (15.3, -40)]), 0, bus='bed')
    # he is still here
    d.lay(level(hp(speed(cut(r.rec(609763, 27.45, 30.0), 0, 2.55, 0.003, 0.4), -1.48), 60), -30), 8.45, pan=0.3, room='hall', wet=-6)
    d.lay(level(hp(cut(r.rec(538930, 9.0, 11.0), 0, 2, 0.5, 0.8), 180), -40), 9.6, pan=0.1, room='hall', wet=-12)
    each = sleepers(r)
    d.lay(level(lp(speed(each[2][0], -4), 3000), -36), 11.0, pan=0.05, room='hall', wet=-13)
    d.lay(level(hp(r.own('sfx/page2'), 400), -37), 13.0, pan=0.05, room='hall', wet=-11)
    d.lay(level(fade(drawn_in(peak(bowl(G2, 4, 'waits'), -6), 'void', 4.2), 1.5, 0.03), -34), 10.9)
    d.cut(15.25, 0.12, -50)
    return d


# --- the herald --------------------------------------------------------------------------------------------------------------------------------------------------------------

def _herald(r, length):
    """The Court's music: a cluster of voices an octave down, a low horn that is not one, the drum behind it."""
    low = speed(r.rec(872326, 6, 6 + length / 2 + 1), -12)[:, :int(length * SR)]
    return closing(level(low, -27), [(0, 380), (4, 520), (7.6, 900), (11, 2600), (length, 1200)])


def court(r):
    d = Desk(12.2, 0.5)
    m = _herald(r, 12.7)
    d.lay(ride(m, [(0, -20), (2, -3), (5.4, -1), (7.6, 1), (11.0, 6), (12.0, 5)]), 0, room='void', wet=-12, bus='bed')
    burn = lp(hp(r.rec(632751, 24, 37), 28), 300)[:, :int(12.7 * SR)]
    d.lay(ride(level(burn, -29), [(0, -20), (2, 0), (7.6, 0), (11.4, 6)]), 0, bus='bed') # a sun that gives no light, going round
    wind = speed(r.own('amb/wind_ghost', 1, 14), -6)[:, :int(12.6 * SR)]
    d.lay(ride(level(wind, -36), [(0, -16), (1.8, 0), (8, 2), (12, 4)]), 0, room='void', wet=-10, bus='bed')
    for i, at in enumerate((0.9, 2.75, 4.55, 6.25, 7.8, 9.15, 10.3, 11.2)): # the drummers, nearer every time
        d.lay(level(lp(speed(r.own(f'sfx/azathoth_drum{1 + i % 2}'), -4), 700), -31 + 1.3 * i), at, pan=0.25 * (-1) ** i, room='void', wet=-7)
    for at, k, st, db in ((1.6, 1, -11, -40), (5.7, 2, -12, -38), (8.6, 1, -10, -34)): # and their flutes
        d.lay(level(lp(speed(r.own(f'sfx/piper_low{k}'), st), 1500), db), at, pan=-0.4, room='void', wet=-4, dry=-6)
    # a hand held out, and taken
    d.lay(level(hp(cut(r.rec(538930, 1.0, 3.2), 0, 2.2, 0.6, 0.9), 150), -36), 2.9, pan=-0.1, room='void', wet=-14)
    for at, k, side in ((3.2, 1, -0.6), (3.7, 2, 0.6), (4.1, 3, 0.0)):
        d.lay(level(hp(speed(r.own(f'sfx/whisper{k}'), -3), 200), -34), at, pan=side, room='void', wet=-6, dry=-2)
    d.lay(level(hp(cut(r.rec(536187, 6.1, 8.6), 0, 1.1, 0.1, 0.4), 160), -30), 4.55, room='void', wet=-15)
    d.lay(peak(fade(deep(2.8, [(0, 70), (0.5, 41), (2.8, 31)], 0.5), 0.01, 1.8), -15), 5.12)
    d.lay(peak(lp(r.rec(268084, 0, 5), 200), -18), 5.12)
    # he gets up, and what he is gets up behind him
    d.lay(level(hp(speed(cut(r.rec(538930, 4.0, 6.8), 0, 2.8, 0.5, 1.0), -2), 120), -35), 5.6, room='void', wet=-13)
    for at, k, st, side in ((7.7, 1, -5, -0.4), (8.7, 2, -7, 0.5), (9.8, 1, -9, 0.1)):
        d.lay(level(lp(speed(r.own(f'sfx/tentacle_spill{k}'), st), 2200), -33), at, pan=side, room='void', wet=-9)
    d.lay(level(lp(speed(r.own('sfx/great_breath2'), -4), 1200), -30), 8.3, room='void', wet=-9)
    d.lay(peak(rush(4.2, [(0, 120), (2.8, 320), (4.1, 2200)], 1.0, 'opens') * np.linspace(0, 1, int(4.2 * SR)) ** 2.4, -18), 7.7, room='void', wet=-12)
    d.lay(peak(fade(deep(4.3, [(0, C1), (4.2, C1 * 2)], 0.7) * np.linspace(0.05, 1, int(4.3 * SR)), 0.4, 0.05), -16), 7.7)
    return d


def rested(r):
    d = Desk(16.4, 0.5)
    shade = 10.4
    d.lay(ride(level(lp(_herald(r, 4)[:, int(0.5 * SR):], 260), -36), [(0, 0), (1.6, -8), (3.4, -30)]), 0, room='hall', wet=-10, bus='bed') # (the Court goes out of his ears)
    air = level(hp(loop(r.rec(639332, 200, 230), 16.9), 40), -42)
    d.lay(ride(air, [(0, -14), (1.6, 0), (shade, 0), (shade + 2, -10), (16, -20)]), 0, bus='bed')
    song = birds(r, 70, 87, -36, 1200)[:, :int(16.4 * SR)]
    d.lay(ride(song, [(0, -14), (1.6, 0), (shade - 0.8, 0), (shade + 0.5, -14), (shade + 1.4, -60)]), 0, pan=-0.3, bus='bed', room='hall', wet=-10)
    tick = clean(r.rec(609763, 0, 26), (0.35, 0.55), 1.3)
    ticks = loop(cut(tick, 0.12, 23.3, 0.002, 0.002), 16.0, 0.01)[:, :int(16.2 * SR)]
    slow = ride(level(ticks, -42), [(0, -10), (1.6, 0), (shade, 0), (shade + 1.6, 3), (15.9, 4)])
    d.lay(slow[:, :int(12.5 * SR)], 0, pan=0.3, room='hall', wet=-8)
    toll = lp(hp(speed(r.rec(824588, 8.55, 11.6), -5), 120), 1400)
    d.lay(level(mono(fade(toll, 0.004, 0.8)), -37), 1.6, pan=-0.4, room='valley', wet=-1, dry=-9)
    # he has slept well; the old man at the window has not
    each = sleepers(r)
    d.lay(level(lp(speed(each[4][0], -3), 3600), -34), 0.9, room='hall', wet=-14)
    sit = r.rec(454378, 0, 11)
    d.lay(level(hp(cut(sit, 0.98, 1.4, 0.02, 0.2), 80), -38), 2.7, pan=0.05, room='hall', wet=-10)
    d.lay(level(hp(cut(r.rec(538930, 9.0, 11.0), 0, 2, 0.5, 0.8), 180), -40), 7.9, pan=-0.3, room='hall', wet=-6)
    d.lay(level(lp(r.own('sfx/step_boards2'), 2200), -42), 9.1, pan=-0.3, room='hall', wet=-5, dry=-3)
    # his shadow on the wall, which does not keep still
    d.lay(level(fade(drawn_in(peak(bowl(C3 * 0.944, 4, 'shade'), -6), 'void', 3.0), 1.0, 0.05), -31), shade - 2.0)
    m = _herald(r, 8)
    d.lay(ride(m[:, :int(6.4 * SR)], [(0, -26), (2.4, -8), (5.2, 1), (5.9, 2)]), shade, room='void', wet=-13, bus='bed')
    d.lay(peak(fade(deep(6.0, [(0, C1), (3, C1), (6, C1 * 1.06)], 0.7), 2.0, 0.05), -18), shade)
    for i, at in enumerate((11.5, 13.05, 14.45, 15.6)): # the drum has come with him
        d.lay(level(lp(speed(r.own(f'sfx/azathoth_drum{1 + i % 2}'), -4), 600), -35 + 2.2 * i), at, room='void', wet=-8)
    for at, k, st, side in ((11.2, 1, -8, 0.5), (13.0, 2, -9, -0.5), (14.6, 1, -10, 0.2)):
        d.lay(level(lp(speed(r.own(f'sfx/tentacle_spill{k}'), st), 1500), -38), at, pan=side, room='hall', wet=-5, dry=-3)
    for at, k, side in ((12.0, 2, -0.7), (13.4, 1, 0.7), (14.9, 3, 0.0)):
        d.lay(level(hp(speed(r.own(f'sfx/whisper{k}'), -4), 180), -35), at, pan=side, room='hall', wet=-4, dry=-2)
    d.cut(16.28, 0.05, -70)
    return d


SCENES = {'dawn': dawn, 'woken': woken, 'lecture': lecture, 'gate': gate, 'vigil': vigil, 'court': court, 'rested': rested}
