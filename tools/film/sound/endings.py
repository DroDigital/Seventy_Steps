"""What is heard in the scenes after the endings (data/filmsEnding.ts), each laid out by its own seconds. Nobody speaks over them, so they carry more: a slow music of voices, bowls and one low
tone, in C, goes from scene to scene across the cuts of each film; the title's theme, in C minor, comes again only with the card after them.
"""
import numpy as np
from scipy.ndimage import uniform_filter1d

from desk import (SR, Desk, clean, closing, curve, cut, eased_at, fade, gain, hp, level, loop, lp, mono, peak, ride, seeded, speed, wide)
from intro import C1, C2, C3, G2, sleepers, struck, toll, wool
from played import boom, bowl, coming, deep, even, gust, loud, rush, unwhistled

E3 = 164.81


def slice_of(music, start, length, tail, join):
    """The seconds of a film's music that a scene has: from its beginning, over the join it comes in by, and on into the next's."""
    x = music[:, int(start * SR):int((start + length + tail) * SR)]
    return fade(x, max(join, 0.02), max(tail, 0.02))


def notes(r, name, points, length):
    """Bowls touched: `points` [(second, hertz, decibels, seconds it rings), ...]; the music's `name` picks them."""
    out = np.zeros((2, int(length * SR)))
    r.heard.clear() # (the same bowls in every scene that the music goes through)
    for i, (at, hz, db, ring) in enumerate(points):
        x = bowl(r, hz, min(ring * 3, length - at), (name, i, hz), 0.55, ring) * gain(db)
        a = int(at * SR)
        out[:, a:a + x.shape[1]] += x[:, :out.shape[1] - a]
    return out


# --- the seal -----------------------------------------------------------------------------------------------------------------------------------------------------------------

def _seal(r):
    """Its music, 34 s of it: a chord that lets the light in, warmer as they wake, and the lesson under which it stops."""
    warm = level(r.rec(872329, 2, 38), -30)
    warm = closing(warm, [(0, 500), (5, 900), (9, 1500), (13, 2600), (18, 5200), (21, 2600), (28, 1500), (34, 900)])
    warm = ride(warm, [(0, -26), (3.5, -9), (8, -5), (12, -3), (15, 2), (18, 3), (21, -6), (27, -9), (34, -9)])
    ring = notes(r, 'seal', [(0.9, C3, -25, 4), (6.3, E3 * 2, -28.5, 3), (8.7, C3 * 3, -27.5, 3.2), (12.6, C3 * 4, -24.5, 3.5), (15.4, E3 * 2, -24, 3.5), (17.2, C3 * 3, -26, 3.5)], secs_of(warm))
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
    for i, at, db in ((0, 0.7, -36), (1, 3.6, -41.5)):
        d.lay(level(toll(r, i), db), at, pan=-0.4, room='valley', wet=-1, dry=-9)
    # he wakes: a breath, the lids; the bench; his coat
    b = clean(r.rec(274769, 0, 7.6), (6.2, 7.6), 1.25)
    d.lay(level(lp(speed(mono(cut(b, 1.35, 3.35, 0.2, 0.3)), -3), 4200), -31), 3.05, room='hall', wet=-15)
    d.lay(level(lp(speed(mono(cut(b, 3.75, 5.6, 0.1, 0.6)), -4), 3000), -33), 6.0, pan=0.05, room='hall', wet=-13)
    sit = r.rec(454378, 0, 11)
    d.lay(level(hp(cut(sit, 7.75, 8.55, 0.06, 0.3), 80), -30), 5.35, room='hall', wet=-9)
    d.lay(level(hp(cut(sit, 0.98, 1.4, 0.02, 0.2), 80), -35), 6.35, pan=0.1, room='hall', wet=-9)
    d.lay(level(wool(r, 4.6, 6.6, 0.4, 0.8, 180), -35), 5.15, room='hall', wet=-12)
    # the glove opens, and what lies in it
    d.lay(level(lp(hp(cut(r.rec(536187, 0.6, 3.4), 0, 1.5, 0.2, 0.5), 200), 4200), -36), 6.3, pan=0.08, room='hall', wet=-15)
    d.lay(level(lp(hp(cut(r.rec(536187, 6.1, 8.6), 0, 1.0, 0.2, 0.4), 200), 4200), -40), 8.75, pan=0.06, room='hall', wet=-15)
    d.lay(level(lp(hp(speed(r.own('made/act/keys2'), -4), 250), 3000), -34.5), 7.4, pan=0.08, room='void', wet=-5, dry=-6) # (heavy old silver in a glove, not a bunch of keys)
    # it goes to ash: a fine dry running, and its note goes down with it
    sand = clean(r.rec(627070, 11.2, 21.4), (10.05, 10.2), 0.6)
    runs = lp(hp(speed(cut(sand, 0.8, 5.4, 0.8, 1.6), 3), 1500), 5200)
    d.lay(ride(level(runs, -31), [(0, -10), (1.2, 0), (2.6, -1), (3.9, -14)]), 8.7, pan=0.05, room='hall', wet=-15)
    d.lay(ride(level(lp(hp(speed(cut(sand, 5.6, 10.0, 0.5, 1.5), 7), 2800), 5600), -37), [(0, -8), (1.5, 0), (3, -6)]), 9.2, pan=0.2, room='void', wet=-10)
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
    d.lay(level(lp(hp(mono(cut(sheets, 7.3, 8.8, 0.4, 0.7)), 200), 4200), -40), 5.35, pan=0.15, room='ward', wet=-10) # the nearest lifts his hand before his eyes: his sleeve
    talk = lp(hp(r.own('amb/murmur', 4, 12), 220), 2200) # and somebody says something, for the first time in weeks
    d.lay(ride(level(talk, -40), [(0, -30), (3, -4), (5.5, 0), (7.6, -30)]), 1.4, pan=0.2, bus='bed', room='ward', wet=-5)
    foot = clean(r.rec(403600, 0, 8), (3.45, 3.55), 1.0, 0.2)
    for at, a in ((5.3, 1.02), (6.1, 1.55)):
        d.lay(level(lp(mono(cut(foot, a, a + 0.36, 0.006, 0.14)), 2600), -38), at, pan=0.5, room='ward', wet=-6)
    return d


KNOCKS = ((1, 0.889), (1, 2.411), (2, 1.994), (1, 3.273), (1, 6.613), (2, 4.087), (1, 3.956), (2, 6.282), (1, 6.879)) # chalk set down on slate: which take, and at which second of it, to the knock itself
# where the chalk cries out: take, from, to, between which pitches, and how many decibels over the scrape the loudest of it lies, or under
SQUEAKS = ((4, 4.27, 4.79, 2200, 2700, 1.5), (1, 5.53, 5.76, 1350, 3500, -4), (1, 5.92, 6.16, 1350, 3500, -4), (1, 5.19, 5.32, 2400, 3200, -3.5))
BOUNCES = ((0.373, 0.5), (0.655, 0.785), (0.827, 0.955), (0.963, 1.062), (1.068, 1.158)) # one stick of chalk on one floor: each time it touches, until the next


def squeaks(r, v, scrape):
    """The squeak that nobody can bear: one for each of the strokes in which the chalk goes fast for longest (`v`: how fast, 0 to 1), the longest for the longest. It is what stands out of
    a stroke that cries, by itself, and held for as long as the stroke goes on: as it was recorded it cries out for a moment and is lost in the `scrape` for the rest."""
    edges = np.flatnonzero(np.diff(np.concatenate([[False], v > 0.6, [False]]))).reshape(-1, 2)
    out, about = np.zeros((1, len(v))), lp(hp(scrape, 1800, 3), 5000, 3)
    for (k, start, end, low, high, db), (a, b) in zip(SQUEAKS, sorted(edges, key=lambda e: e[0] - e[1])):
        stroke = mono(r.take(f'chalk_squeaks_{k}', start - 0.2, end + 0.2))
        cry = lp(hp(stroke - unwhistled(stroke, 2.2), low, 4), high, 4)[:, int(0.2 * SR):-int(0.2 * SR)]
        cry = fade(even(cry, loud(cry), 10, 12)[:, :b - a + int(0.06 * SR)], 0.02, 0.05)
        a += (b - a - cry.shape[1]) // 3
        b = a + cry.shape[1]
        loudest = uniform_filter1d(cry[0] ** 2, int(0.04 * SR)).max()
        out[:, a:b] += cry * gain(db) * np.sqrt((about[:, a:b] ** 2).mean() / loudest)
    return out


def lecture(r):
    d = Desk(13.2, 1.4)
    draw, sees, falls = 3.4, 10.75, 11.35
    music = slice_of(_seal(r), 17.5, 13.2, 0.4, 1.2)
    d.lay(fade(music[:, :int((sees + 0.3) * SR)], 0, 0.02), 0, bus='bed', room='theatre', wet=-16)
    # the hall: thirty people who listen, a bird at the window
    hall = level(lp(hp(r.rec(258094, 40, 55), 160), 2400), -42)[:, :int(14.5 * SR)]
    d.lay(ride(hall, [(0, -10), (1.2, 0), (6, -1), (sees - 0.6, -5), (falls, -22), (13.2, -34)]), 0, bus='bed')
    air = level(hp(loop(r.rec(482878, 100, 130), 14.6), 40), -44)
    d.lay(air, 0, bus='bed')
    song = birds(r, 44, 60, -44, 1500)
    d.lay(ride(song[:, :int(14.4 * SR)], [(0, -10), (1.4, 0), (9.5, -2), (falls, -30)]), 0, pan=0.55, bus='bed', room='theatre', wet=-8)
    d.lay(level(lp(hp(r.rec(272029, 0, 0.9), 150), 2600), -42), 5.45, pan=-0.6, room='theatre', wet=-3, dry=-5)
    d.lay(level(hp(lp(r.rec(276473, 0.1, 1.2) if r.has(276473) else r.own('sfx/wagon_creak4'), 3000), 200), -45), 7.4, pan=0.5, room='theatre', wet=-4, dry=-4)
    # the class writes down what it is told, and one after another they look up and stop
    pens = mono(lp(hp(r.rec(337087, 0.3, 9.0), 300), 2200))
    for i, (start, side, last) in enumerate(((0.0, -0.6, 9.7), (2.6, 0.5, 9.95), (5.1, -0.2, 10.2), (6.9, 0.75, 10.4))):
        own = np.roll(loop(pens, 11, 0.4), -int(start * SR), 1)
        rests = ride(own, [(0, -12), (0.8, 0), (3.1 + 0.7 * i, 0), (3.5 + 0.7 * i, -30), (4.9 + 0.5 * i, -30), (5.3 + 0.5 * i, 0), (last - 0.5, 0), (last, -60)])
        d.lay(level(fade(rests, 0.3, 0.1), -44.5 - i), 0, pan=side, room='theatre', wet=-8, bus='bed')
    # the chalk: every stroke of it as fast as it goes, dry, with the squeak that nobody can bear; and the knock where it is set down
    way = np.array(r.times['chalk'])
    t = np.arange(int((len(way) / 100 + 0.1) * SR)) / SR
    v = np.interp(t, np.arange(len(way)) / 100 + 0.005, way, right=0) / way.max()
    v = np.clip(lp(v[None], 34, 1)[0], 0, 1)
    real = mono(clean(r.rec(210319, 0, 7.3), (4.1, 4.55), 1.5))
    scrape = np.concatenate([cut(real, a, b, 0.03, 0.03) for a, b in ((1.05, 1.7), (1.9, 2.5), (2.95, 3.9), (4.75, 5.3), (5.5, 5.8), (6.1, 6.3))], 1)
    scrape = hp(loop(scrape, t[-1] + 0.1, 0.04)[:, :len(t)], 700)
    scrape = level(scrape / np.sqrt(np.maximum(lp(scrape ** 2, 9, 1), 1e-9)), -28.4)
    scrape = scrape * v ** 0.7
    d.lay(scrape + squeaks(r, v, scrape), draw, pan=0.15, room='theatre', wet=-11)
    down, rng = [0.0] + [i / 100 for i in range(1, len(way)) if way[i] > 0 and way[i - 1] <= 0], seeded('knock')
    for s, (k, a) in zip(down, KNOCKS, strict=True):
        knock = speed(mono(fade(r.take(f'chalk_knocks_{k}', a, a + 0.12), 0.001, 0.08)), rng.uniform(-3, -1))
        d.lay(level(lp(knock, 5000), -35.7), draw + s, pan=0.15, room='theatre', wet=-8)
    # he sees what he has drawn. Nothing is left to hear but that; and the chalk
    d.lay(level(fade(coming(r, C3 * 0.944, 2.46, 'void', 'sees'), 0.8, 0.02), -30), sees - 2.4)
    d.lay(peak(fade(deep(r, 3.6, [(0, C1 * 2 * 1.06), (0.7, C2 * 0.944), (3.6, C2 * 0.944)], 0.6, 'sees'), 0.04, 1.2), -12.4), sees + 0.1)
    glass = speed(cut(r.rec(396293, 4, 10), 0, 6, 0.6, 1.5), -6.22 - 1)
    d.lay(level(glass[:, :int(3.6 * SR)], -34), sees + 0.05, room='void', wet=-8)
    d.lay(level(hp(cut(real, 0.2, 0.34, 0.001, 0.05), 900), -27), falls, pan=0.2, room='theatre', wet=-8)
    d.lay(level(lp(speed(mono(r.own('made/foot/creak6')), -3), 1400), -40), sees + 0.5, pan=0.15, room='theatre', wet=-6) # he goes a step back from it: the boards of his platform
    d.lay(level(lp(speed(mono(r.own('sfx/step_boards2')), -3), 900), -40), sees + 1.5, pan=0.2, room='theatre', wet=-6)
    for i, (at, db) in enumerate(((0.5, -19), (0.785, -26), (1.03, -29), (1.2, -35), (1.33, -36.5))): # it falls, and comes to rest
        hit = mono(fade(r.take('chalk_drop_2', *BOUNCES[i]), 0.001, 0.06))
        d.lay(peak(lp(hit, 5000), db), falls + at, pan=0.22 + 0.03 * i, room='theatre', wet=-7)
    return d


# --- the silver key ----------------------------------------------------------------------------------------------------------------------------------------------------------

def _key(r):
    """The Gate's music, 13 s: one enormous low chord, voices over it that open as the light does."""
    low = speed(r.rec(864694, 20, 31), -4)[:, :int(13.4 * SR)]
    low = ride(closing(level(low, -27), [(0, 300), (4, 700), (9, 1800), (13, 2400)]), [(0, -18), (2.2, 0), (9, 3), (10.4, 4), (13.2, -24)])
    high = r.rec(872324, 14.6, 28.0)[:, :int(13.4 * SR)]
    high = ride(closing(level(high, -26), [(0, 500), (4.5, 900), (7, 2600), (10, 9000), (13, 5000)]), [(0, -30), (2.5, -14), (6, -7), (9.8, 4), (10.8, 3), (13.2, -26)])
    ring = notes(r, 'low', [(0.7, C2, -13.5, 6), (2.9, C3 * 1.5, -20, 5), (4.6, E3 * 2, -24, 4), (6.3, C3 * 2, -17.5, 5), (7.5, C3 * 3, -20.5, 4), (8.5, E3 * 4, -23, 3), (9.4, C3 * 4, -20, 4)], 13.4)
    return low + high[:, :low.shape[1]] + ring[:, :low.shape[1]]


HEEL = 0.658 # seconds from one footfall of his to the next: 0.76 strides a second, at the 0.95 metres he goes in one
# his own steps on the floor of the Gate: which of four, and how many half-tones up. He takes two more, and those are the light's
STEPS = ((3, -2), (2, -2.5), (4, -1.7), (3, -2.7), (1, -2.3), (4, -2.9), (2, -1.7), (1, -1.4), (3, -1.2), (1, -3.2), (4, -0.9), (3, -3.4), (2, -1))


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
    for i, (k, run) in enumerate(STEPS, 1): # every one as his heel comes down (render/film/filmPoses.ts `walk`), and duller as he goes from us
        far, over = max(0, i * HEEL - 5.0), min(1.5, 0.3 * i) # (they have more and more voices to be heard over)
        step = lp(speed(mono(r.own(f'sfx/step_stone{k}')), run), 2600 - 150 * far)
        d.lay(level(step, -38.5 + 1.2 * (i % 2) + over - 0.4 * far), i * HEEL - 0.01, pan=0.3 - 0.04 * far, room='void', wet=-5)
    # the light grows until there is nothing else
    d.lay(peak(rush(r, 4.3, [(0, 200), (2.6, 500), (4.2, 3400)], 1.0, 'light') * np.linspace(0, 1, int(4.3 * SR)) ** 2.6, -19.5), 6.1, room='void', wet=-10)
    d.lay(-level(fade(coming(r, C3 * 2, 4.0, 'void', 'light'), 1.5, 0.05), -30.4), 6.3) # (turned over: the voices hold the same note, and the two meet)
    d.lay(peak(fade(deep(r, 3.2, [(0, C1 * 1.5), (1.0, C2), (3.2, C2)], 0.3, 'dawns'), 0.7, 1.4), -16), 8.4)
    return d


# a page a day (the eighth is of a map: there are no more pages); and a whoosh a day: which of four, how fast, how loud
PAGES = ('sfx/page1', 'made/act/page2', 'sfx/page2', 'made/act/page4', 'made/act/page1', 'made/act/page3', 'made/act/page5', 'made/act/unfold6', 'made/act/page7')
GUSTS = ((1, 0.72, -39), (3, 1.5, -36.7), (2, 1.75, -35.9), (4, 1.95, -36.4), (1, 2.1, -36.3), (3, 2.05, -36.4), (4, 1.5, -36.3), (2, 1.15, -36.2), (4, 0.95, -39.5))
TICKS = (0.06, 0.58, 1.17, 1.73, 2.3, 2.86, 3.45, 4.01, 4.59, 5.15, 5.75, 6.3, 6.89, 7.45, 8.03, 8.6) # the clock's: a tick and a tock, eight times


def vigil(r):
    d = Desk(16.0, 0.6)
    still = 8.2 # the days go by until then, nine of them, slow at first, fast, and slow again (setReading.ts `vigil`); and then it is the tenth morning, and the bench is empty

    def gone(days):
        """The second at which so many of them have gone by. Each is seen from its rising to its setting, and the last tenth of it is night."""
        return 0.4 + (still - 0.4) * eased_at(days / 9)

    d.lay(ride(fade(_key(r)[:, int(8.6 * SR):], 0.6, 1.0), [(0, -3), (4.6, -14)]), 0, room='hall', wet=-10, bus='bed')
    t = np.arange(int(16.6 * SR)) / SR
    sun = np.abs(np.sin(np.pi * (curve([(0.4, 0), (still, 9), (still + 0.6, 9.4)], t) + 0.05))) # as it is seen: up for the most of each day, and gone for a moment
    morning, night = birds(r, 60, 77, -34.4, 1100)[:, :len(t)], level(hp(r.own('amb/crickets', 2, 19), 900), -35)[:, :len(t)]
    outside = curve([(still - 0.1, 1), (still + 0.25, 0.28)], t) # (the last morning's are far off: what is heard of it is how still the room has become)
    d.lay(morning * (sun * np.interp(t, [0, 1.2], [0.2, 1]) * outside)[None], 0, pan=-0.2, room='hall', wet=-10, bus='bed')
    d.lay(night * ((1 - sun) ** 2 * np.interp(t, [0, 1.2], [0, 1]))[None], 0, pan=0.2, room='hall', wet=-10, bus='bed')
    for i, (k, run, db) in enumerate(GUSTS): # each day's light goes across the room, and is strongest at its noon
        begins, noon, ends = gone(i) - 0.09, gone(i + 0.5), gone(i + 1) + 0.09
        top, length = noon - begins, ends - begins
        by = gust(r, f'whoosh_{k}', length, [(0, 240), (top, 900), (length, 260)], 0.8, ('day', i), top, run)
        d.lay(level(fade(by, 0.8 * top, 0.9 * (length - top)), db), begins, pan=0.6 * (-1) ** i, room='hall', wet=-9)
        d.lay(level(lp(hp(speed(r.own(PAGES[i]), -0.4 * i), 400), 4500), -39 - 0.6 * i), gone(i + 0.3), pan=0.1, room='hall', wet=-11)
    tick = clean(r.rec(609763, 0, 26), (0.35, 0.55), 1.3)
    ticks = [level(mono(cut(tick, a - 0.03, a + 0.25, 0.004, 0.12)), 0) for a in TICKS]
    s, n, rng = 0.4, 0, seeded('clock')
    while s < 15.05: # the clock races as the days do, and goes at its own pace before and after; and it is dull as long as it races
        k = np.clip((s - 0.4) / (still - 0.4), 0, 1)
        races = 4 * k * (1 - k)
        one = speed(ticks[n % len(ticks)], rng.uniform(-4, 0) * races) # (at one pitch, twelve of them a second were a tone)
        d.lay(lp(one, 4500 - 3600 * races) * gain(-38 - 1.5 * races), s - 0.03, pan=0.35, room='hall', wet=-8)
        s += 1 / ((1 - races) / 0.615 + races / 0.085)
        n += 1
    air = level(hp(loop(r.rec(639332, 200, 230), 16.6), 40), -41)
    d.lay(ride(air, [(0, -20), (2, -4), (still, 0), (15.1, 0), (15.3, -40)]), 0, bus='bed')
    # he is still here
    d.lay(level(hp(struck(r, 4), 60), -29), 8.45, pan=0.3, room='hall', wet=-6)
    d.lay(level(wool(r, 9.0, 11.0, 0.5, 0.8, 180), -40), 9.6, pan=0.1, room='hall', wet=-12)
    each = sleepers(r)
    d.lay(level(lp(speed(each[2][0], -4), 3000), -36), 11.0, pan=0.05, room='hall', wet=-13)
    d.lay(level(lp(hp(r.own('made/act/page6'), 300), 4500), -37), 13.0, pan=0.05, room='hall', wet=-11)
    d.lay(level(fade(coming(r, G2, 4.2, 'void', 'waits'), 1.5, 0.03), -34.9), 10.9)
    d.cut(15.25, 0.12, -50)
    return d


# --- the herald --------------------------------------------------------------------------------------------------------------------------------------------------------------

def _herald(r, length):
    """The Court's music: a cluster of voices an octave down, a low horn that is not one, the drum behind it."""
    low = speed(r.rec(872326, 6, 6 + length / 2 + 1), -12)[:, :int(length * SR)]
    return closing(level(low, -27), [(0, 380), (4, 520), (7.6, 900), (11, 2600), (length, 1200)])


def drum(r, i, top):
    """The Court's drum, its `i`th stroke: one of its two blows, and over it the skin of a hide drum, another every time, so that no two strokes of it are the same."""
    blow = level(mono(speed(r.own(f'sfx/azathoth_drum{1 + i % 2}'), (-4, -4.6, -3.5, -5.1, -4.3)[i % 5])), -12)
    skin = level(mono(speed(r.own(f'made/far/drum{1 + (3 * i) % 4}', 0, 2.2), (-3, -1.6, -4.1)[i % 3])), -18)
    out = np.zeros((1, max(blow.shape[1], skin.shape[1])))
    out[:, :blow.shape[1]] += blow
    out[:, :skin.shape[1]] += fade(skin, 0.001, 0.6)
    return lp(out, top)


def court(r):
    d = Desk(12.2, 0.5)
    m = _herald(r, 12.7)
    d.lay(ride(m, [(0, -20), (2, -3), (5.4, -1), (7.6, 1), (11.0, 6), (12.0, 5)]), 0, room='void', wet=-12, bus='bed')
    burn = lp(hp(r.rec(632751, 24, 37), 28), 300)[:, :int(12.7 * SR)]
    d.lay(ride(level(burn, -29), [(0, -20), (2, 0), (7.6, 0), (11.4, 6)]), 0, bus='bed') # a sun that gives no light, going round
    wind = speed(r.own('amb/wind_ghost', 1, 14), -6)[:, :int(12.6 * SR)]
    d.lay(ride(level(wind, -36), [(0, -16), (1.8, 0), (8, 2), (12, 4)]), 0, room='void', wet=-10, bus='bed')
    for i, at in enumerate((0.9, 2.75, 4.55, 6.25, 7.8, 9.15, 10.3, 11.2)): # the drummers, nearer every time
        d.lay(level(drum(r, i, 700), -31.4 + 1.3 * i), at, pan=0.25 * (-1) ** i, room='void', wet=-7)
    for at, k, st, db in ((1.6, 1, -11, -40), (5.7, 2, -12, -38), (8.6, 1, -10, -34)): # and their flutes
        d.lay(level(lp(speed(r.own(f'sfx/piper_low{k}'), st), 1500), db), at, pan=-0.4, room='void', wet=-4, dry=-6)
    # a hand held out, and taken
    d.lay(level(wool(r, 1.0, 3.2, 0.6, 0.9, 150), -36), 2.9, pan=-0.1, room='void', wet=-14)
    for at, k, side in ((3.2, 1, -0.6), (3.7, 2, 0.6), (4.1, 3, 0.0)):
        d.lay(level(hp(speed(r.own(f'sfx/whisper{k}'), -3), 200), -34), at, pan=side, room='void', wet=-6, dry=-2)
    d.lay(level(lp(hp(cut(r.rec(536187, 6.1, 8.6), 0, 1.1, 0.1, 0.4), 160), 4200), -30), 4.55, room='void', wet=-15)
    d.lay(level(fade(boom(r, 2.8, [(0, 70), (0.5, 41), (2.8, 31)], 0.5, 'hand', 2, -2), 0.01, 1.8), -17.8), 5.12)
    # he gets up, and what he is gets up behind him
    d.lay(level(wool(r, 4.0, 6.8, 0.5, 1.0, 120, -2), -35), 5.6, room='void', wet=-13)
    for at, k, st, side in ((7.7, 1, -5, -0.4), (8.7, 2, -7, 0.5), (9.8, 1, -9, 0.1)):
        d.lay(level(lp(speed(r.own(f'sfx/tentacle_spill{k}'), st), 2200), -33), at, pan=side, room='void', wet=-9)
    d.lay(level(lp(speed(r.own('sfx/great_breath2'), -4), 1200), -30), 8.3, room='void', wet=-9)
    d.lay(peak(rush(r, 4.2, [(0, 120), (2.8, 320), (4.1, 2200)], 1.0, 'opens') * np.linspace(0, 1, int(4.2 * SR)) ** 2.4, -18.4), 7.7, room='void', wet=-12)
    d.lay(peak(fade(deep(r, 4.3, [(0, C1), (4.2, C1 * 2)], 0.7, 'opens') * np.linspace(0.05, 1, int(4.3 * SR)), 0.4, 0.05), -12.4), 7.7)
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
    d.lay(level(toll(r, 4), -37), 1.6, pan=-0.4, room='valley', wet=-1, dry=-9)
    # he has slept well; the old man at the window has not
    each = sleepers(r)
    d.lay(level(lp(speed(each[4][0], -3), 3600), -34), 0.9, room='hall', wet=-14)
    sit = r.rec(454378, 0, 11)
    d.lay(level(hp(cut(sit, 0.98, 1.4, 0.02, 0.2), 80), -38), 2.7, pan=0.05, room='hall', wet=-10)
    d.lay(level(wool(r, 11.2, 13.2, 0.5, 0.8, 180), -40), 7.9, pan=-0.3, room='hall', wet=-6)
    d.lay(level(lp(r.own('sfx/step_boards2'), 2200), -42), 9.1, pan=-0.3, room='hall', wet=-5, dry=-3)
    # his shadow on the wall, which does not keep still
    d.lay(level(fade(coming(r, C3 * 0.944, 2.7, 'void', 'shade'), 1.0, 0.05), -31.3), shade - 2.0)
    m = _herald(r, 8)
    d.lay(ride(m[:, :int(6.4 * SR)], [(0, -26), (2.4, -8), (5.2, 1), (5.9, 2)]), shade, room='void', wet=-13, bus='bed')
    d.lay(peak(fade(deep(r, 6.0, [(0, C1), (3, C1), (6, C1 * 1.06)], 0.7, 'shade'), 2.0, 0.05), -13.2), shade)
    for i, at in enumerate((11.5, 13.05, 14.45, 15.6)): # the drum has come with him
        d.lay(level(drum(r, i + 1, 600), -35 + 2.2 * i), at, room='void', wet=-8)
    for at, k, st, side in ((11.2, 1, -8, 0.5), (13.0, 2, -9, -0.5), (14.6, 1, -10, 0.2)):
        d.lay(level(lp(speed(r.own(f'sfx/tentacle_spill{k}'), st), 1500), -38), at, pan=side, room='hall', wet=-5, dry=-3)
    for at, k, side in ((12.0, 2, -0.7), (13.4, 1, 0.7), (14.9, 3, 0.0)):
        d.lay(level(hp(speed(r.own(f'sfx/whisper{k}'), -4), 180), -35), at, pan=side, room='hall', wet=-4, dry=-2)
    d.cut(16.28, 0.05, -70)
    return d


SCENES = {'dawn': dawn, 'woken': woken, 'lecture': lecture, 'gate': gate, 'vigil': vigil, 'court': court, 'rested': rested}
