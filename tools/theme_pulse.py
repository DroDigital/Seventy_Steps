#!/usr/bin/env python3
"""Where the great hits of the title's theme fall (2026-12-30): what hangs behind the title beats with them (docs/TITLE.md). It finds the
track's bar, and which bars the great hits come on, and prints THEME.hit and THEME.pulse as src/data/playTuning.ts wants them. Run it when the
theme is changed or cut anew, listen whether it is right, put down there what it says, and the file's new length in
tests/themeLoop.test.ts: `python3 tools/theme_pulse.py [file]` (needs `pip install av numpy`)."""
import os, re, sys
import av
import numpy as np

ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..')
FILE = sys.argv[1] if len(sys.argv) > 1 else os.path.join(ROOT, 'public', 'music', 'subterranean-pulse.mp3')
HOP, WINDOW = 0.01, 0.046  # seconds from one look at it to the next, and in one
LOW = 250  # Hz: a great hit is heard under this
RISES = 6  # looks over which a hit rises
BARS = np.arange(1.5, 6.0, 0.001)  # seconds that a bar may have
NEAR = 7  # looks that a hit may be off the count
FIRST = 0.5  # of the strongest hit: the first to come up to this is where the count begins
STANDS_OUT = 1.8  # the great hits come on every second bar (or fourth) where those are so many times as strong as the bars between, in the first minute: that is what a menu is open for
MOST = 0.8  # of a beat is left, at the least, from the last great hit to the first of the next pass


def tuning(name):
    theme = re.search(r'export const THEME = \{(.*?)\n\}', open(os.path.join(ROOT, 'src', 'data', 'playTuning.ts'), encoding='utf-8').read(), re.S).group(1)
    return float(re.search(r'\b' + name + r':\s*([\d.]+)', theme).group(1))


def load(path):
    with av.open(path) as c:
        parts = [f.to_ndarray().astype(np.float64).mean(axis=0) for f in c.decode(audio=0)]
        return np.concatenate(parts), c.streams.audio[0].codec_context.sample_rate


def strength(sound, rate):
    """How great a hit there is at every look (0 to 1): by how much the depths have come up just after it."""
    hop, win = round(HOP * rate), round(WINDOW * rate)
    shape = np.hanning(win)
    low = np.fft.rfftfreq(win, 1 / rate) < LOW
    level = np.array([np.abs(np.fft.rfft(sound[i:i + win] * shape))[low].sum() for i in range(0, len(sound) - win, hop)])
    came = np.zeros_like(level)
    came[:-RISES] = np.maximum(0, level[RISES:] - level[:-RISES])
    return came / came.max()


sound, rate = load(FILE)
hits = strength(sound, rate)
reach = np.array([hits[max(0, i - NEAR):i + NEAR + 1].max() for i in range(len(hits))])  # the strongest within reach
start = next(i for i in range(len(hits)) if hits[i] >= FIRST and hits[i] == hits[max(0, i - 20):i + 21].max()) * HOP


def on(every, seconds=1e9):
    """How strong the hits are on a count from the first."""
    at = np.arange(start, min(len(reach) * HOP - 0.02, start + seconds), every)
    return reach[np.round(at / HOP).astype(int)]


usual = reach.mean()
bar = max(BARS, key=lambda every: (on(every).mean() - usual) * np.sqrt(len(on(every))))
every = bar
for _ in range(2):
    if on(every * 2, 60).mean() < STANDS_OUT * on(every, 60)[1::2].mean():
        break
    every *= 2

# the exact count, from where each of them stands
counts = np.arange(len(on(every)))
at = []
for n in counts:
    i = round((start + n * every) / HOP)
    a = max(0, i - NEAR)
    at.append((a + int(hits[a:i + NEAR + 1].argmax())) * HOP)
at = np.array(at)
clear = on(every) > usual * 1.5
exact, foot = np.polyfit(counts[clear], at[clear], 1)
off = np.abs(at - foot - counts * exact)[clear] * 1000

length = len(sound) / rate
one_pass = length - tuning('trim') - tuning('overlap') - (tuning('hit') - tuning('overlap'))  # (src/render/audio/themeLoop.ts passLength)
hit = foot + WINDOW / 2 + RISES * HOP / 2  # (a look is known by its beginning, and a rise by its foot)
print(f'a bar is {bar:.3f} s, and a great hit comes every {round(every / bar)} bars; {int(clear.sum())} of them stand clear, {off.mean():.0f} ms off the count on average, {off.max():.0f} at the most')
print(f'THEME.hit: about {hit:.2f}, THEME.pulse: {{ every: {exact:.3f}, last: {int(one_pass / exact - MOST)} }}')
print(f'the file is {os.path.getsize(FILE)} bytes long')
