#!/usr/bin/env python3
"""2026-12-23, the mounts heard as themselves (docs/SOUND.md; asked: "improve the sound design of both mounts dramatically"): cuts CC0
recordings of real horses, wagons and old motor cars (Freesound, most of them craigsmith's transfers of a film library's effects; each
credited in public/audio/CREDITS.md) into the ride's one-shots (public/audio/sfx/hoof_*, wagon_*, car_*) and its loops (public/audio/amb/ride_*).

    python3 -I tools/mount_sounds.py <folder of the Freesound previews, named by their id: 581834.mp3 ...> [--measure] [--to <folder>] [name ...]

(needs `pip install av numpy scipy`). Three kinds of cut:
  a shot    one hoof, knock or creak alone, from `LEAD` seconds before its onset, the transfer's own hiss turned down (`quiet`);
  a weave   a loop of wheels: grains of a long recording that hold no knock and no hoof, laid over one another at random, each made as loud
            as the rest, so nothing in it comes round and is known again;
  firings   a loop of an engine at a given speed: each explosion of a real engine idling (fifteen seconds of it, some three hundred and
            twenty, no two alike) lifted out and laid down again in its own order, closer together. The pipe and the iron ring as they did
            and only the rate has risen: a recording merely played faster is a toy's.
Mono MP3 at 44.1 kHz, 96 kbps; a shot's peak at -1.4 dBFS, a loop's rms at -22. Run `python3 tools/audio_levels.py` after it.
"""
import os
import sys

import av
import numpy as np
from scipy.signal import butter, istft, sosfiltfilt, stft

ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'public', 'audio')
RATE = 44100
PEAK = -1.4
LOOP_RMS = -22.0
LEAD = 0.006

# name: (length s, high-pass Hz, low-pass Hz, fade s, how far the hiss goes down (dB), played at, [(source id, onset s[, length s]), ...])
SHOTS = {
    'hoof_hard': (0.19, 55, 4600, 0.09, 12, 1, [('581834', 1.936), ('581834', 2.957), ('581834', 5.492), ('581834', 6.110), ('581834', 10.564), ('581834', 6.681)]),  # a shod trot on a lane
    'hoof_road': (0.22, 50, 3200, 0.1, 14, 1, [('434811', t) for t in (2.007, 6.138, 6.777, 8.090, 8.449, 5.771, 7.738, 4.143)]),  # hard earth with a skin of mud
    'hoof_soft': (0.2, 45, 2400, 0.1, 10, 1, [('479691', t) for t in (4.334, 3.903, 5.264, 3.037, 3.468, 2.602, 1.760)]),  # muffled hooves
    'hoof_mud': (0.3, 60, 3400, 0.13, 10, 1, [('870717', t) for t in (19.380, 15.517, 5.464, 9.191, 7.571, 26.192, 11.266)]),
    'hoof_gravel': (0.24, 80, 3800, 0.11, 10, 1, [('479693', t) for t in (23.163, 22.609, 13.010, 10.995, 14.148, 25.346)]),
    'wagon_knock': (0.34, 50, 1900, 0.2, 10, 1, [('437078', t) for t in (17.412, 28.683, 12.372, 21.890, 40.787, 10.935)]),  # a wheel against the box, an ox cart's
    'wagon_rattle': (0.5, 90, 3200, 0.26, 12, 1, [('480023', 11.24, 0.42), ('480023', 8.20, 0.5), ('480023', 9.20, 0.42), ('480023', 13.95, 0.36), ('480023', 8.88, 0.34)]),  # what is on it, shaken
    'wagon_creak': (0.7, 90, 2200, 0.24, 14, 1, [('438358', 20.65, 0.62), ('438358', 22.33, 0.52), ('438358', 23.48, 0.72), ('438358', 32.34, 0.9), ('438358', 45.97, 0.7), ('438358', 58.22, 0.7)]),
    'car_shift': (0.46, 60, 2800, 0.24, 14, 1, [('675264', t) for t in (13.633, 15.609, 19.727, 21.503, 8.030)]),
    'car_pop': (0.24, 70, 1500, 0.15, 12, 0.86, [('481663', t) for t in (16.280, 16.965, 17.625, 18.085, 18.745, 28.905, 29.210)]),  # an engine that misses
    'car_stop': (1.7, 45, 2600, 0.5, 12, 1, [('438033', 46.35, 1.5), ('438042', 36.0, 1.9), ('438033', 19.1, 1.4)]),
    'car_brake': (0.6, 90, 2400, 0.3, 12, 0.9, [('481702', 8.70, 0.6), ('481675', 34.61, 0.55), ('481702', 8.86, 0.45)]),
}
PRESSED = {'hoof_gravel': 1.6, 'hoof_mud': 1.6}
# the crank swung, swung again, and the engine catching: (source, from, to), one after another, each a little over the last
STARTS = {
    'car_start1': [('481716', 12.06, 12.62), ('481716', 14.16, 14.66), ('481716', 15.92, 18.1)],
    'car_start2': [('481716', 6.74, 7.24), ('481716', 12.06, 12.52), ('481716', 15.92, 17.9)],
}
# name: (source, from s, to s, high-pass, low-pass, seconds, a grain's least and most s, how much of the source's quietest grains are drawn from)
WEAVES = {
    'ride_wagon_soft': ('437078', 4.0, 46.0, 45, 1100, 14, 0.5, 1.1, 0.6),  # wooden wheels on earth, under an ox cart
    'ride_wagon_hard': ('675230', 0.15, 6.0, 55, 2200, 12, 0.35, 0.8, 0.9),  # a heavy wagon rolling
    'ride_brush': ('480049', 0.6, 22.0, 120, 2800, 12, 0.4, 0.9, 0.7),  # through a tall field
    'ride_ford': ('479745', 9.5, 21.6, 110, 3000, 12, 0.4, 0.9, 0.8),  # through a river
}
# the engine: (source, from s, to s, its firings a second there), and each loop's firings a second and seconds
ENGINE = ('438033', 4.0, 19.4, 21.6)
VOICE = 1.1  # how much of what its firings share is laid under each of them: the note the engine is heard at (0: a clatter with no note; past 2: an organ pipe)
FIRINGS = {'ride_engine22': (21.6, 9.0), 'ride_engine34': (34.0, 7.0), 'ride_engine50': (50.0, 6.0), 'ride_engine74': (74.0, 5.0)}


def load(path: str) -> np.ndarray:
    c = av.open(path)
    r = av.AudioResampler(format='flt', layout='mono', rate=RATE)
    x = np.concatenate([f.to_ndarray().reshape(-1) for fr in c.decode(audio=0) for f in r.resample(fr)])
    c.close()
    return x.astype(np.float64)


def band(x: np.ndarray, lo: float, hi: float) -> np.ndarray:
    x = sosfiltfilt(butter(2, lo, 'highpass', fs=RATE, output='sos'), x)
    return sosfiltfilt(butter(4, hi, 'lowpass', fs=RATE, output='sos'), x)


def quiet(x: np.ndarray, noise: np.ndarray, down: float) -> np.ndarray:
    """`x` with what does not stand over `noise` (the transfer's hiss) turned down by up to `down` dB, band by band, eased in time so it does not chirp."""
    n, hop = 1024, 256
    _, _, z = stft(x, RATE, nperseg=n, noverlap=n - hop)
    _, _, q = stft(noise, RATE, nperseg=n, noverlap=n - hop)
    floor = np.sqrt((np.abs(q) ** 2).mean(1, keepdims=True)) * 1.6
    gain = np.clip(1 - (floor / (np.abs(z) + 1e-12)) ** 2, 10 ** (-down / 20), 1)
    k = np.array([0.2, 0.6, 0.2])
    gain = np.apply_along_axis(lambda g: np.convolve(np.pad(g, 1, mode='edge'), k, 'valid'), 0, gain)
    held = gain.copy()
    for i in range(1, held.shape[1]):  # opens at once, closes over some 30 ms
        held[:, i] = np.maximum(gain[:, i], held[:, i - 1] * 0.82)
    _, y = istft(z * held, RATE, nperseg=n, noverlap=n - hop)
    return y[: len(x)] if len(y) >= len(x) else np.pad(y, (0, len(x) - len(y)))


def stillest(x: np.ndarray, seconds: float = 0.35) -> np.ndarray:
    """The quietest stretch of `x` that is not silence: its hiss."""
    n = int(seconds * RATE)
    at = range(0, max(1, len(x) - n), n // 4)
    level = [(float((x[a: a + n] ** 2).mean()), a) for a in at]
    level = [v for v in level if v[0] > 1e-10] or level
    a = min(level)[1]
    return x[a: a + n]


def slowed(x: np.ndarray, rate: float) -> np.ndarray:
    return x if rate == 1 else np.interp(np.arange(0, len(x) - 1, rate), np.arange(len(x)), x)


def shot(name: str, x: np.ndarray, at: float, length: float, lo: float, hi: float, fade: float, down: float, rate: float) -> np.ndarray:
    a, n, pad = int((at - LEAD) * RATE), int(length * RATE), int(0.12 * RATE)
    s = max(0, a - pad)
    near = x[max(0, a - 4 * RATE): a + 4 * RATE]
    y = quiet(band(x[s: a + n + pad], lo, min(hi / rate, 16000)), band(stillest(near), lo, min(hi / rate, 16000)), down)
    y = slowed(y[a - s: a - s + n], rate)
    up, end = int(0.002 * RATE), min(len(y) // 2, int(fade / rate * RATE))
    y[:up] *= np.linspace(0, 1, up)
    y[-end:] *= np.cos(np.linspace(0, np.pi / 2, end)) ** 2
    y /= np.abs(y).max()
    if name in PRESSED:  # gravel and mud are ticks: they are rounded over, so what lies between them is heard
        y = np.tanh(y * PRESSED[name]) / np.tanh(PRESSED[name])
    return y * 10 ** (PEAK / 20)


def start(raw, parts) -> np.ndarray:
    out = np.zeros(0)
    over = int(0.05 * RATE)
    for k, (sid, a, b) in enumerate(parts):
        x = raw(sid)
        y = quiet(band(x[int(a * RATE): int(b * RATE)], 50, 2800), band(stillest(x[: 15 * RATE]), 50, 2800), 14)
        y = y / np.abs(y).max() * (0.7 if k < len(parts) - 1 else 1)
        ramp = np.linspace(0, 1, over)
        y[:over] *= ramp
        y[-over:] *= ramp[::-1]
        out = np.concatenate([out[:-over], out[-over:] + y[:over], y[over:]]) if len(out) else y
    end = int(0.7 * RATE)  # the running engine is the loop's by then
    out[-end:] *= np.cos(np.linspace(0, np.pi / 2, end)) ** 2
    return out * 10 ** (PEAK / 20) / np.abs(out).max()


def levelled(x: np.ndarray) -> np.ndarray:
    return x * 10 ** (LOOP_RMS / 20) / np.sqrt((x ** 2).mean())


def weave(x: np.ndarray, a: float, b: float, lo: float, hi: float, seconds: float, least: float, most: float, share: float, rng) -> np.ndarray:
    y = band(x[int(a * RATE): int(b * RATE)], lo, hi)
    n = int(seconds * RATE)
    out = np.zeros(n)
    at = 0.0
    last: list[int] = []
    while at < n:
        size = int(rng.uniform(least, most) * RATE)
        tries = [int(rng.uniform(0, len(y) - size)) for _ in range(24)]
        crest = {t: np.abs(y[t: t + size]).max() / np.sqrt((y[t: t + size] ** 2).mean()) for t in tries}  # (a knock or a hoof stands out of its grain)
        good = sorted(tries, key=lambda t: crest[t])[: max(3, int(24 * share * 0.5))]
        good = [t for t in good if all(abs(t - u) > 0.4 * RATE for u in last[-3:])] or good
        t = good[int(rng.integers(len(good)))]
        last.append(t)
        g = y[t: t + size].copy()
        g *= rng.uniform(0.75, 1.15) / np.sqrt((g ** 2).mean())
        g *= np.sin(np.linspace(0, np.pi, size))  # (two of these half over one another keep one loudness)
        idx = (int(at) + np.arange(size)) % n  # (it closes on itself: what runs past the end is laid over the beginning)
        out[idx] += g
        at += size / 2
    return levelled(out)


def firings(x: np.ndarray, a: float, b: float, hz: float) -> tuple[np.ndarray, list[int]]:
    """The engine's stretch of the recording with its hiss down, and where each cylinder fires in it."""
    whole = band(x, 40, 5200)
    y = quiet(whole[int(a * RATE): int(b * RATE)], stillest(whole[int(20.5 * RATE): int(25 * RATE)]), 10)
    low = band(y, 60, 900)
    hop = 44
    e = np.sqrt(np.convolve(low ** 2, np.ones(8 * hop) / (8 * hop), 'same'))[::hop]
    rise = np.maximum(0, np.diff(np.log(e + 1e-4), prepend=np.log(e[0] + 1e-4)))
    rise = np.convolve(rise, np.hanning(9), 'same')
    period = RATE / hz / hop
    n = len(rise)
    score, back = rise.copy(), np.full(n, -1)
    lags = np.arange(int(period * 0.72), int(period * 1.32) + 1)
    cost = 6.0 * rise.std() * np.log(lags / period) ** 2 * 8
    for i in range(int(lags[-1]), n):
        prev = score[i - lags] - cost
        k = int(np.argmax(prev))
        score[i] += prev[k]
        back[i] = i - lags[k]
    i = int(n - lags[-1] + np.argmax(score[-int(lags[-1]):]))
    at = []
    while i >= 0:
        at.append(i * hop)
        i = int(back[i])
    return y, at[::-1]


def beat(y: np.ndarray, at: list[int], span: int, lead: int) -> tuple[list[int], list[np.ndarray]]:
    """The firings lined up with one another (each slid to where it is most like them all), and what the firings of each of the four cylinders have in common: the engine's own voice, out of the clatter round it."""
    use = [p for p in at if 2 * lead < p < len(y) - span - 2 * lead]
    mean = np.mean([y[p - lead: p - lead + span] for p in use], 0)
    for _ in range(6):
        slid = []
        for p in use:
            near = y[p - 2 * lead: p + span]
            fit = np.correlate(near, mean, 'valid') / np.sqrt(np.convolve(near ** 2, np.ones(span), 'valid') + 1e-9)
            slid.append(p - lead + int(np.argmax(fit)))
        slid = [min(max(q, 2 * lead), len(y) - span - 2 * lead) for q in slid]
        mean = np.mean([y[p - lead: p - lead + span] for p in slid], 0)
    each = [0.6 * mean + 0.4 * np.mean([y[p - lead: p - lead + span] for p in slid[c::4]], 0) for c in range(4)]
    return slid, each


def engine(y: np.ndarray, at: list[int], own: float, hz: float, seconds: float, rng) -> np.ndarray:
    lead = int(0.006 * RATE)
    room = int(1.55 * RATE / own)  # a firing with its ring, into the next one's beginning
    slid, voice = beat(y, at, room, lead)
    loud = np.sqrt(np.mean([(y[p - lead: p - lead + room] ** 2).mean() for p in slid]))
    voice = [v * loud / np.sqrt((v ** 2).mean()) for v in voice]
    idling = abs(hz - own) < 0.5
    keep = room if idling else int(min(room, 2.6 * RATE / hz))  # (closer together, each rings a little less long: the next one's gas is on it)
    window = np.ones(keep)
    window[:lead] = np.sin(np.linspace(0, np.pi / 2, lead)) ** 2
    fall = keep - max(lead, int(0.9 * RATE / hz))
    window[-fall:] = np.cos(np.linspace(0, np.pi / 2, fall)) ** 2
    if idling:  # the recording itself, its own firings said a little plainer, closed where it is most like its own beginning
        y = y.copy()
        for k, p in enumerate(slid):
            y[p - lead: p - lead + keep] += VOICE * voice[k % 4] * window
        n, cross = int(seconds * RATE), int(0.35 * RATE)
        s = slid[8]
        head = y[s: s + cross]
        ends = [p for p in slid if s + n - RATE < p < min(len(y) - cross, s + n + RATE)]
        fit = [float((head * y[p: p + cross]).sum() / np.sqrt((head ** 2).sum() * (y[p: p + cross] ** 2).sum())) for p in ends]
        e = ends[int(np.argmax(fit))]
        out = y[s: e].copy()
        ramp = np.sin(np.linspace(0, np.pi / 2, cross))
        out[:cross] = head * ramp + y[e: e + cross] * ramp[::-1]
        return levelled(out)
    count = int(round(seconds * hz / 4)) * 4
    n = int(round(count / hz * RATE))
    out = np.zeros(n)
    first = int(rng.integers(4, 12))
    for k in range(count):
        p = slid[(first + k) % len(slid)]
        g = (y[p - lead: p - lead + keep] + VOICE * voice[k % 4][:keep]) * window * rng.uniform(0.9, 1.08)
        t = int(k * RATE / hz + rng.normal(0, 0.01) * RATE / hz)
        out[(t + np.arange(keep)) % n] += g
    return levelled(out - out.mean())


def write_mp3(x: np.ndarray, path: str) -> None:
    out = av.open(path, 'w', format='mp3')
    st = out.add_stream('libmp3lame', rate=RATE)
    st.codec_context.bit_rate = 96000
    st.codec_context.layout = 'mono'
    x = x.astype(np.float32)
    for i in range(0, len(x), 1152):
        fr = av.AudioFrame.from_ndarray(x[None, i: i + 1152].copy(), format='fltp', layout='mono')
        fr.sample_rate = RATE
        for pkt in st.encode(fr):
            out.mux(pkt)
    for pkt in st.encode(None):
        out.mux(pkt)
    out.close()


def main() -> None:
    args = sys.argv[1:]
    measure = '--measure' in args
    to = args[args.index('--to') + 1] if '--to' in args else ROOT
    names = [a for i, a in enumerate(args) if i and not a.startswith('--') and args[i - 1] != '--to']
    cache: dict[str, np.ndarray] = {}

    def raw(sid: str) -> np.ndarray:
        if sid not in cache:
            cache[sid] = load(os.path.join(args[0], f'{sid}.mp3'))
        return cache[sid]

    def done(kind: str, name: str, y: np.ndarray) -> None:
        y = y * min(1, 10 ** (PEAK / 20) / np.abs(y).max())
        s = np.abs(np.fft.rfft(y * np.hanning(len(y))))
        f = np.fft.rfftfreq(len(y), 1 / RATE)
        print(f'{name}: {len(y) / RATE:.2f} s, rms {20 * np.log10(np.sqrt((y ** 2).mean())):.1f} dB, centroid {(s * f).sum() / s.sum():.0f} Hz')
        if not measure:
            os.makedirs(os.path.join(to, kind), exist_ok=True)
            write_mp3(y, os.path.join(to, kind, f'{name}.mp3'))

    def wanted(name: str) -> bool:
        return not names or name in names

    for name, (length, lo, hi, fade, down, rate, takes) in SHOTS.items():
        if wanted(name):
            for k, (sid, at, *own) in enumerate(takes):
                done('sfx', f'{name}{k + 1}', shot(name, raw(sid), at, own[0] if own else length, lo, hi, fade, down, rate))
    for name, parts in STARTS.items():
        if wanted(name):
            done('sfx', name, start(raw, parts))
    for k, (name, (sid, *w)) in enumerate(WEAVES.items()):
        if wanted(name):
            done('amb', name, weave(raw(sid), *w, np.random.default_rng(100 + k)))
    if any(wanted(n) for n in FIRINGS):
        sid, a, b, hz = ENGINE
        y, at = firings(raw(sid), a, b, hz)
        gaps = np.diff(at) / RATE
        print(f'{len(at)} firings, {1 / gaps.mean():.2f} a second, straying {gaps.std() / gaps.mean():.0%}')
        for k, (name, (rate, seconds)) in enumerate(FIRINGS.items()):
            if wanted(name):
                done('amb', name, engine(y, at, hz, rate, seconds, np.random.default_rng(200 + k)))
    if not measure:
        print('written; now run python3 tools/audio_levels.py')


if __name__ == '__main__':
    main()
