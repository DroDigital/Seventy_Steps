"""What moves and sounds a note in the films' sound (2027-01-01; used by intro.py and endings.py): a tone felt more than heard, a blow that falls, a bowl touched once, air going by.
Code drew these of sines and noise until then; now each is played from a sound made with ElevenLabs. A moment's own name picks the take, and the place in it where it is long, so that no two moments
are the same; its pitch is measured over its length, and it is read faster and slower so that it goes where the moment wants it.

The takes are those of mix.py's --made (made.json has what each was asked for). `r` is the reels they are read from (mix.py `Reels`).
"""
import numpy as np
from scipy.fft import next_fast_len
from scipy.ndimage import map_coordinates, median_filter, uniform_filter1d
from scipy.signal import hilbert

from desk import ROOMS, SR, _back, _bins, curve, drawn_in, fade, gain, hp, level, loop, lp, mono, secs, seeded, speed


def fresh(r, those, rng):
    """One of `those`, by lot, but none that the scene has heard already while there is another."""
    left = [one for one in those if one not in r.heard]
    if not left:
        r.heard = [one for one in r.heard if one not in those]
        left = those
    one = left[rng.integers(len(left))]
    r.heard.append(one)
    return one


# --- reading along a pitch --------------------------------------------------------------------------------------------------------------------------------------------------

def told(points, length):
    """The pitch at every sample: `points` [(second, hertz), ...], eased from each to the next."""
    return np.exp(curve([(s, np.log(v)) for s, v in points], np.arange(int(length * SR)) / SR))


def read_at(x, at):
    """`x` read at the samples `at`, which need be neither whole nor evenly apart: a tape run at a changing speed."""
    fastest = np.diff(at).max()
    if fastest > 1:
        x = lp(x, 0.42 * SR / fastest, 6)
    return np.stack([map_coordinates(ear, [at], order=5, mode='constant') for ear in x])


def swings(x, low, high):
    """Of the one tone that `x` has between two pitches: how many times it has swung by each sample, and how strongly it swings there."""
    near = hp(lp(mono(x), high, 3), low, 3)[0]
    z = hilbert(near, next_fast_len(len(near)))[:len(near)]
    hz = np.gradient(np.unwrap(np.angle(z))) * SR / (2 * np.pi)
    strong = np.abs(z) ** 2 + 1e-12
    hz = lp((hz * strong)[None], 12, 1)[0] / np.maximum(lp(strong[None], 12, 1)[0], 1e-12) # (where it is faint its pitch says nothing)
    return np.cumsum(np.clip(hz, low, high)) / SR, np.abs(z)


def even(x, strength, by=3.0, most=14.0, left=0.0):
    """Its swells and dips taken out, but for what part of them is `left`: `strength` is how strong it is at each sample, followed `by` so many times a second, and nothing is lifted by
    more than `most` decibels."""
    slow = np.sqrt(np.maximum(lp(strength[None] ** 2, by, 1)[0], 1e-16))
    usual = np.sqrt(np.median(slow ** 2))
    return x / np.maximum(slow / usual, gain(-most)) ** (1 - left) / usual


def along(x, turns, hz, start=0.0):
    """`x`, whose tone has swung `turns` times by each sample, read so that the tone goes along `hz` from the second `start` of it on."""
    wanted = turns[int(start * SR)] + np.cumsum(hz) / SR
    if wanted[-1] > turns[-1]:
        raise SystemExit(f'a take is too short by {(wanted[-1] - turns[-1]) / hz[-1]:.2f} s for what it has to hold')
    return read_at(x, np.interp(wanted, turns, np.arange(len(turns))))


# --- tones ------------------------------------------------------------------------------------------------------------------------------------------------------------------

PIPE = 130.8 # an organ's low C, in hertz
PIPES = (('organ_4', 2.55, 5.0), ('organ_4', 5.85, 7.7), ('organ_1', 1.95, 3.9), ('organ_1', 4.7, 6.1), ('organ_3', 5.75, 6.95)) # where it stands still: its two lowest pipes together, and not beating each other down
RANKS = ((0.8, 1.15, 0.0), (1.42, 1.58, -21.0), (1.9, 2.1, -14.5), (2.5, 6.0, -19.5)) # its tone, the fifth and the octave over it, and what is higher: from and to (times its pitch), and the decibels each is brought to
EDGE, JOINED = int(0.2 * SR), int(0.5 * SR) # samples: what is read before and after a place, for the filters to settle in; and how long one place goes over into the next


STEADY = ('organ_2', 0.9, 8.9) # its low C beats; but its fifth and its octave stand for eight seconds, and those of the others go out for a moment every second or two


def ranks(r, place, those=RANKS):
    """One place of the organ and its EDGEs, `those` of its ranks by themselves and each as loud as any other: the deep ones in the middle, what is over them in both ears.
    They are parted steeply: with a neighbour's tone in it, a rank could not be evened by how strong its own is."""
    name, a, b = place
    x = r.take(name, a - EDGE / SR, b + EDGE / SR)
    return [level(lp(hp(x if low > 2 else mono(x), PIPE * low, 8), PIPE * high, 8), -12) for low, high, _ in those]


def pipes(r, length, seed):
    """`length` seconds and more of the organ's low C between its EDGEs, rank by rank, and every rank even: one place of it where one lasts so long. Else its tone and what is highest in it are
    from one place after another, each joined on where its wave falls in with the last's, and the fifth and the octave, in which a join is heard, are STEADY's."""
    rng = seeded('pipes', seed)
    places = [p for p in PIPES if p[2] - p[1] >= length]
    if places:
        return evened(ranks(r, fresh(r, places, rng)))
    out = ranks(r, fresh(r, PIPES, rng))
    while secs(out[0]) - 2 * EDGE / SR < length:
        out = [joined(a[:, :-EDGE], b[:, EDGE:]) for a, b in zip(out, ranks(r, fresh(r, PIPES, rng)))]
    name, a, b = STEADY
    lasts = secs(out[0]) - 2 * EDGE / SR
    start = rng.uniform(a, b - lasts)
    return evened([out[0], *ranks(r, (name, start, start + lasts), RANKS[1:3]), out[3]])


def evened(those):
    """Ranks without their swells and dips, and all of one length."""
    last = min(x.shape[1] for x in those)
    return [even(x[:, :last], np.abs(hilbert(x, axis=1)).mean(0)[:last], 8 if i else 3) for i, x in enumerate(those)]


def joined(a, b):
    """`b` after `a`, over JOINED samples, and its wave falls in with the other's from the first of them to the last: no two takes stand at quite the same pitch, and where the two waves drifted
    apart on the way they took each other out for a moment. It is begun within one swing of the tone, and read a hair faster or slower till it has taken over."""
    up = np.sin(np.linspace(0, np.pi / 2, JOINED)) ** 2
    end, begins, swing, near = mono(a)[0, -JOINED:], mono(b)[0], int(SR / PIPE), JOINED // 5
    places, late = np.arange(0, JOINED - near + 1, near // 2), []
    for i in places:
        some = range(swing + 1) if not late else range(max(0, late[-1] - swing // 8), late[-1] + swing // 8)
        late.append(max(some, key=lambda o: float((end[i:i + near] * begins[i + o:i + o + near] * np.hanning(near)).sum())))
    at = np.arange(b.shape[1] - swing * 2)
    at = at + curve(list(zip(places + near / 2, late)), at)
    b = read_at(b, at)
    return np.concatenate([a[:, :-JOINED], a[:, -JOINED:] * (1 - up) + b[:, :JOINED] * up, b[:, JOINED:]], 1)


def deep(r, length, points, grit=0.0, seed=0):
    """A tone held deep down, or led slowly from one pitch to another: an organ's lowest pipes, as far down as they are wanted. With `grit`, so much more of the ranks over the tone, by
    which small speakers tell of it."""
    hz = told(points, length)
    needs = hz.sum() / SR / PIPE + 0.03
    low, *over = pipes(r, needs, seed)
    start = seeded('deep', seed).uniform(0, secs(low) - 2 * EDGE / SR - needs)
    turns, _ = swings(low, PIPE * 0.97, PIPE * 1.03)
    return along(low + sum(x * gain(db + 9 * (grit - 0.3)) for x, (_, _, db) in zip(over, RANKS[1:])), turns, hz, EDGE / SR + start)


FALLS = (('sub_fall_1', 0.0, 1.2), ('sub_fall_4', 0.8, 1.68)) # a stretch of each in which its tone is one and does not beat: of the second, what comes after its blow
HOLDS = (('sub_hold_1', 1.25, 3.35), ('sub_hold_1', 3.55, 5.55), ('sub_hold_2', 1.65, 3.8), ('sub_hold_3', 3.25, 4.45), ('sub_hold_4', 1.5, 3.95)) # the same of the ground's
JOIN = int(0.3 * SR)
STRUCK = {1: 0.196, 2: 0.366, 3: 0.701, 4: 0.239} # the second at which each of boom_soft is struck: no tone, but the broad low air of a real blow


def boom(r, length, points, grit=0.0, seed=0, blow=1, run=0.0):
    """A blow a long way down, and its fall: a deep soft boom led along `points`, and where that has spent itself the ground's own low tone under it. With `grit` it is driven a little, as
    a speaker too small for it would, and so heard on one. By itself that is a clean tone, and sounds made: with it goes the air of a real `blow` (one of STRUCK, `run` so many half-tones
    faster), struck as the tone begins, and only what of it lies over the tone: what lies as low as that made the fall flutter, some seventeen times a second."""
    hz, rng = told(points, length), seeded('boom', seed)
    fall = r.take(*fresh(r, FALLS, rng))
    turns, strength = swings(fall, 26, 75)
    first = int(np.argmax(strength > 0.5 * strength[:SR].max()))
    x = along(even(mono(fall), strength, 5), turns, hz[:lasts(hz, turns[-1] - turns[first])], first / SR)
    up = np.sin(np.linspace(0, np.pi / 2, JOIN)) ** 2
    while x.shape[1] < len(hz):
        n = x.shape[1] - JOIN
        rest = ground(r, hz[n:], x[:, n:], rng)
        rest[:, :JOIN] = x[:, n:] * (1 - up) + rest[:, :JOIN] * up
        x = np.concatenate([x[:, :n], rest], 1)
    tone = driven(x, grit)
    air = parted(lp(hp(speed(r.take(f'boom_soft_{blow}', STRUCK[blow]), run), 120, 4), 600, 1), hz)
    return tone + air * tone.std() / air[:, :int(0.6 * SR)].std() * gain(-6)


def parted(x, hz, wide=30.0):
    """`x` as long as `hz`, without what of it lies within `wide` hertz of that moving pitch, which beats with a tone that goes along it. Where the tone is deep that is not all that does: the
    ear has one band for everything under some 100 hertz, so what lies there is to be taken out of `x` before (`boom`)."""
    out = np.zeros((2, len(hz)))
    out[:, :x.shape[1]] = x[:, :len(hz)]
    round_it = np.exp(-2j * np.pi * np.cumsum(hz) / SR)
    z = hilbert(out, next_fast_len(len(hz)), axis=1)[:, :len(hz)] * round_it
    near = lp(z.real, wide) + 1j * lp(z.imag, wide)
    return ((z - near) * round_it.conj()).real


def lasts(hz, turns):
    """For how many samples of `hz` so many `turns` last."""
    return int(np.searchsorted(np.cumsum(hz) / SR, turns - 0.01))


def ground(r, hz, after, rng):
    """The ground's low tone led along `hz` for as long as one place of it lasts, falling in with the wave of what it comes `after`."""
    hold = r.take(*fresh(r, HOLDS, rng))
    turns, strength = swings(hold, 17, 36)
    hold = even(mono(hold), strength, 5)
    start = 0.05 + max(np.linspace(0, 1 / 20, 24), key=lambda o: float((along(hold, turns, hz[:JOIN], 0.05 + o) * after).sum()))
    return along(hold, turns, hz[:lasts(hz, turns[-int(0.03 * SR)] - turns[int(start * SR)])], start)


def driven(x, much):
    """Pressed a little, so that it grows the overtones by which a small speaker tells of it."""
    x = x / np.sqrt(2 * np.mean(x ** 2))
    return lp(np.tanh(x * (1 + 3 * much)) / np.tanh(1 + 3 * much), 1200, 1) if much else x


# --- bowls ------------------------------------------------------------------------------------------------------------------------------------------------------------------

BOWLS = { # the tone each take is known by, the second it is touched, and the pitches it may be tuned to
    'bowl_low_1': (296.2, 0.0, 60, 700), 'bowl_low_2': (296.2, 0.196, 60, 700), 'bowl_low_3': (296.6, 0.0, 60, 700), 'bowl_low_4': (302.1, 0.255, 60, 700), 'bowl_mid_1': (447.6, 0.195, 330, 700),
} # (their second tone lies an octave and a half above the first, as a bowl's does. Takes 2 to 4 of bowl_mid have theirs a minor seventh above, which would sound a note of its own)


def tuned(r, hz, length, seed, bright, take=None):
    """A bowl, by lot if not told which `take`, as it is when it is touched at `hz`; and how strong its tone is at each sample."""
    name = fresh(r, [take] if take else [n for n, (_, _, low, high) in BOWLS.items() if low < hz < high], seeded('bowl', seed, hz))
    about, touched, _, _ = BOWLS[name]
    x = hp(r.take(name, touched), about * 0.6, 3)
    own = pitched(x[:, :3 * SR], about * 0.97, about * 1.03)
    strength = np.sqrt(np.maximum(lp((lp(hp(x, own * 0.94, 3), own * 1.06, 3) ** 2).mean(0, keepdims=True), 8, 1)[0], 1e-16)) # (of both ears: between them its beats fall out)
    at = np.arange(min(int(length * SR), int((x.shape[1] - 1) * own / hz))) * hz / own
    return read_at(toned(x, own, bright), at), np.interp(at, np.arange(len(strength)), strength)


def pitched(x, low, high):
    """The pitch it is heard by, both ears together, between two: the middle of all that sounds there, for a bowl's tone is several close together that beat."""
    f, z = np.fft.rfftfreq(x.shape[1], 1 / SR), (np.abs(np.fft.rfft(x * np.hanning(x.shape[1]))) ** 2).sum(0)
    there = (f > low) & (f < high)
    return (f * z)[there].sum() / z[there].sum()


def bowl(r, hz, length, seed=0, bright=1.0, ring=3.2, take=None):
    """A bowl touched once, tuned to `hz`; it rings as long as is told (`ring`: seconds to about a third), whatever its own ring is."""
    x, s = tuned(r, hz, length, seed, bright, take)
    t = np.arange(x.shape[1]) / SR
    seen = (t > 0.4) & (t < 0.4 + 4.0 * ring) & (s > gain(-32) * s[t > 0.3].max())
    falls = -np.polyfit(t[seen], np.log(s[seen]), 1)[0]
    x = x * np.exp(np.minimum(t * (falls - 1 / ring), np.log(gain(20))))
    x = x * 0.25 / np.sqrt((lp(x, hz * 1.5, 3)[:, int(0.3 * SR):int(1.5 * SR)] ** 2).mean())
    hard = np.maximum(lp(np.abs(x).max(0)[None], 40, 1)[0] / 0.6, 1)
    x = fade(x / hard, 0.006, 0.3) # (the touch itself is no louder than what rings of it)
    out = np.zeros((2, int(length * SR)))
    out[:, :x.shape[1]] = x[:, :out.shape[1]]
    return out


def coming(r, hz, length, room, seed=0):
    """A bowl heard backwards: for `length` seconds it swells to the moment it would be touched, by itself and, half as strong, out of the `room` it is in. It is taken from where it is
    strongest, and its beats are taken out, or it would throb and be past its height before the moment comes."""
    x, s = tuned(r, hz, length + 1, seed, 1.0)
    first = int(np.argmax(s > 0.85 * s[:SR].max()))
    x, s = x[:, first:], np.maximum(s[first:], gain(-20) * s.max())
    x = fade(x / s * np.exp(-np.arange(len(s)) / SR / 1.1), 0.006, 0.3)
    near = np.concatenate([np.zeros((2, int(ROOMS[room][3] * SR))), x], 1)[:, :int(length * SR)]
    return level(drawn_in(x, room, length), -21) + level(fade(near, 0, length * 0.6)[:, ::-1], -12)


def toned(x, own, bright):
    """A bowl's upper parts brought under its tone `own`: to half as strong, and the less `bright` the less."""
    low, a, b = lp(x, own * 1.7, 4), int(0.1 * SR), int(1.1 * SR)
    high = lp(x - low, own * 6, 1)
    has = np.sqrt((high[:, a:b] ** 2).mean() / (low[:, a:b] ** 2).mean())
    return low + high * min(1.4, 0.5 * bright / has)


# --- air --------------------------------------------------------------------------------------------------------------------------------------------------------------------

WINDS = { # the steady stretch of each
    'wind': (('rush_comes_1', 1.2, 5.4), ('rush_comes_2', 1.2, 5.4), ('rush_comes_3', 1.0, 5.4), ('rush_comes_4', 1.2, 5.4), ('rush_light_1', 1.2, 5.0), ('rush_light_2', 1.2, 5.0), ('rush_light_4', 1.2, 5.0)),
    'carriage': (('rush_mouth_1', 0.1, 2.4), ('rush_mouth_2', 0.3, 2.4), ('rush_mouth_3', 0.2, 2.4), ('rush_mouth_4', 0.1, 2.4)), # (the air of a train in a tunnel, against its glass)
}
MIDST = 560.0 # hertz: where those winds have their weight


def rush(r, length, points, breadth=0.7, seed=0, of='wind'):
    """Air going by, about a pitch that moves, `points` [(second, hertz), ...], and `breadth` octaves broad: a wind of its own for each, run faster and slower with the pitch, and only so
    much of it let through as lies about that. Its gusts are evened out for the most part, for the moment has its own; the higher it goes, the stronger it blows."""
    hz, rng = told(points, length), seeded('rush', seed)
    name, a, b = fresh(r, WINDS[of], rng)
    x = unwhistled(uncracked(hp(r.take(name, a, b), 60)))
    at = np.cumsum(np.clip((hz / MIDST) ** 0.6, 0.45, 2.2))
    x = loop(even(x, loud(x), 1.5), at[-1] / SR + 1.3, 0.6)
    x = banded(read_at(x, at + rng.uniform(0, x.shape[1] - at[-1] - 2)), hz, breadth)
    return fade(even(x, loud(x), 2.5, left=0.1) * np.sqrt(hz / hz.max()), 0.004, 0.008) # (where it is broken off it does not click)


def gust(r, take, length, points, breadth=0.8, seed=0, top=0.4, run=1.0):
    """One gust with a shape of its own, a `take` run about `run` times as fast, its strongest at the second `top`; what is heard of it goes along `points`, as in `rush`."""
    hz, x = told(points, length), hp(r.take(take), 60)
    run = run * seeded(take, seed).uniform(0.9, 1.1)
    strongest = int(np.argmax(lp(loud(x)[None], 12, 1)[0]))
    at = strongest + (np.arange(len(hz)) - top * SR) * run
    return banded(read_at(x, at), hz, breadth, 20)


def uncracked(x, most=1.2):
    """A wind without what cracks in it: no moment of it, by what is heard about each pitch, is stronger by more than `most` times than the tenth of a second it lies in. It is looked
    through twice, for what lasts a hundredth of a second and for what lasts a few thousandths."""
    for n, about, tenth in ((512, 15, 41), (128, 5, 163)):
        _, _, z = _bins(x, n)
        strong = np.sqrt(np.maximum(uniform_filter1d((np.abs(z) ** 2).mean(0), about, axis=0, mode='nearest'), 1e-20))
        x = _back(z * np.minimum(1, most * median_filter(strong, (1, tenth), mode='nearest') / strong)[None], x, n)
    return x


def unwhistled(x, most=1.5):
    """A wind without the whistle in it: no pitch stands out of those about it by more than `most` times, neither for a moment nor all the while."""
    f, _, z = _bins(x, 4096)
    m = np.abs(z)
    about = uniform_filter1d(median_filter(m, (1, 25, 1), mode='nearest'), 9, axis=2, mode='nearest')
    z = z * np.minimum(1, most * about / np.maximum(m, 1e-12))
    power = (np.abs(z) ** 2).mean((0, 2))
    return _back(z * np.sqrt(np.minimum(1, leaning(power, f, 0.7) / leaning(power, f, 0.06)))[None, :, None], x, 4096)


def leaning(power, f, oct):
    """How much there is about each pitch, within `oct` octaves of it on either side."""
    o = np.log2(np.maximum(f, 20))
    return np.array([np.median(power[(o >= one - oct) & (o <= one + oct)]) for one in o]) + 1e-20


def loud(x):
    """How strong it is at each sample, both ears together."""
    return np.sqrt((x ** 2).mean(0))


HISS = 5500.0 # hertz: above this a wind is a hiss, and is held down


def banded(x, hz, breadth, lean=45):
    """Only what lies within `breadth` octaves about the moving pitch `hz`, and that alike, however the recording leans (by no more than `lean` decibels)."""
    f, t, z = _bins(x)
    about = np.log2(np.interp(t, np.arange(len(hz)) / SR, hz))
    oct = np.log2(np.maximum(f, 20))
    smooth = leaning((np.abs(z) ** 2).mean((0, 2)), f, 0.3)
    leans = np.sqrt(np.maximum(smooth / smooth.max(), gain(-lean) ** 2)) * np.sqrt(1 + (f / HISS) ** 6)
    return _back(z / leans[None, :, None] * np.exp(-0.5 * ((oct[None, :, None] - about[None, None, :]) / breadth) ** 2), x)
