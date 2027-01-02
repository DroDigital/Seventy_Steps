#!/usr/bin/env python3
"""Measures and draws what tools/impact_ab.mjs rendered (docs/IMPACT.md section 6): hits, blows, falls and shots, as they are and as they were.

    python3 tools/impact_ab.py <folder of the renders> [--sheet <picture.png>] [name ...]

(needs `pip install numpy scipy pillow`). For each case and side, over the events in it (each from its own attack): the loudest 400 ms (LUFS,
K-weighted), the peak (dBFS), how long the attack takes (ms from a tenth to nine tenths of its height), where its middle lies (Hz), how far the last
compressor was pressed as it landed and a sixth of a second on (dB), and the blows' own, and how unlike one another its plays are (dB, the mean difference of
their spectra over the first quarter second). `--sheet` draws the spectrograms, before over after.
"""
import json
import os
import re
import sys
import wave

import numpy as np
from scipy.signal import lfilter, stft

SR = 48000


def read(path):
    w = wave.open(path)
    x = np.frombuffer(w.readframes(w.getnframes()), np.int16).reshape(-1, 2) / 32768
    return x.astype(np.float64)


def weighted(x):
    x = lfilter([1.53512485958697, -2.69169618940638, 1.19839281085285], [1, -1.69065929318241, 0.73248077421585], x, axis=0)
    return lfilter([1, -2, 1], [1, -1.99004745483398, 0.99007225036621], x, axis=0)


def db(v):
    return 10 * np.log10(v + 1e-12)


def spectra(x):
    _, _, z = stft(x, SR, nperseg=512, noverlap=384)
    edges = np.geomspace(100, 16000, 25)
    f = np.fft.rfftfreq(512, 1 / SR)
    power = np.abs(z) ** 2
    rows = [power[(f >= a) & (f < b)].sum(0) if ((f >= a) & (f < b)).any() else power[np.argmin(abs(f - a))] for a, b in zip(edges, edges[1:])]
    return np.maximum(db(np.array(rows)), -75)


def measure(path, stats):
    x = read(path)
    mono = x.mean(1)
    k = weighted(x)
    marks = [t for name, t in stats['marks'] if name != 'stopped']
    pulled = np.array(stats['pulled'])
    out = {'peak': db((x ** 2).max()), 'press': 0.0, 'press_late': 0.0}
    loud, attack, centre, plays, press, late = [], [], [], [], [], []
    bus = []
    for t in marks:
        a = int(t * SR)
        span = mono[a: a + int(1.0 * SR)]
        if len(span) < 4800 or not span.any():
            continue
        env = np.sqrt(np.convolve(span ** 2, np.ones(48) / 48, 'same'))
        top = env[: int(0.7 * SR)].max()
        if top < 1e-4:
            continue
        hi = int(np.argmax(env >= 0.9 * top))
        lo = hi
        while lo > 0 and env[lo] > 0.1 * top:
            lo -= 1
        attack.append((hi - lo) / 48)
        seg = k[a + lo: a + lo + int(0.4 * SR)]
        loud.append(-0.691 + db((seg ** 2).mean(0).sum()))
        play = mono[a + lo: a + lo + int(0.25 * SR)]
        mag = np.abs(np.fft.rfft(play)) ** 2
        f = np.fft.rfftfreq(len(play), 1 / SR)
        centre.append(float(np.exp((mag[1:] * np.log(f[1:])).sum() / mag[1:].sum())))
        plays.append(spectra(play))
        at = t + lo / SR
        near = pulled[(pulled[:, 0] >= at) & (pulled[:, 0] <= at + 0.06), 1]
        far = pulled[(pulled[:, 0] >= at + 0.15) & (pulled[:, 0] <= at + 0.19), 1]
        press.append(near.min() if len(near) else 0)
        own = pulled[(pulled[:, 0] >= at) & (pulled[:, 0] <= at + 0.06), 2] if pulled.shape[1] > 2 else []
        bus.append(own.min() if len(own) else 0)
        late.append(far.min() if len(far) else 0)
    apart = [np.abs(p - q).mean() for p, q in zip(plays, plays[1:]) if p.shape == q.shape]
    if loud:
        out.update(lufs=np.mean(loud), attack=np.median(attack), centre=np.mean(centre), unlike=np.mean(apart) if apart else 0, press=np.mean(press), press_late=np.mean(late), bus=np.mean(bus), n=len(loud))
    return out


def sheet(folder, names, to):
    from PIL import Image, ImageDraw
    w, h, pad = 560, 150, 16
    im = Image.new('RGB', (2 * w + 3 * pad, len(names) * (h + 2 * pad) + pad), (18, 18, 20))
    d = ImageDraw.Draw(im)
    for r, name in enumerate(names):
        for c, side in enumerate(('before', 'after')):
            path = f'{folder}/{name}.{side}.wav'
            x0, y0 = pad + c * (w + pad), pad * 2 + r * (h + 2 * pad)
            d.text((x0, y0 - 13), f'{name} {side}', fill=(200, 200, 200))
            if not os.path.exists(path):
                continue
            x = read(path).mean(1)
            _, _, z = stft(x, SR, nperseg=1024, noverlap=768)
            f = np.fft.rfftfreq(1024, 1 / SR)
            p = np.abs(z)
            ys = np.geomspace(60, 16000, h)[::-1]
            rows = np.array([p[min(len(f) - 1, int(round(y / (SR / 1024))))] for y in ys])
            cols = np.linspace(0, rows.shape[1] - 1, w).astype(int)
            v = np.clip((20 * np.log10(rows[:, cols] + 1e-7) + 95) / 75, 0, 1)
            rgb = np.stack([np.clip(v * 2.2 - 0.5, 0, 1), np.clip(v * 1.7 - 0.7, 0, 1), np.clip(np.sin(v * np.pi) * 0.7 + (v > 0.85) * v, 0, 1)], -1)
            im.paste(Image.fromarray((rgb * 255).astype(np.uint8)), (x0, y0))
    im.save(to)


def main():
    argv = sys.argv[1:]
    to = None
    if '--sheet' in argv:
        i = argv.index('--sheet')
        to = argv[i + 1]
        del argv[i:i + 2]
    folder, only = argv[0], argv[1:]
    stats = {s: json.load(open(f'{folder}/stats.{s}.json')) for s in ('before', 'after') if os.path.exists(f'{folder}/stats.{s}.json')}
    names = [n for n in stats['after'] if not only or any(re.fullmatch(o.replace('*', '.*'), n) for o in only)]
    print(f"{'':20}{'side':8}{'LUFS':>7}{'peak':>7}{'attack':>8}{'centre':>8}{'press':>7}{'+1/6 s':>7}{'bus':>7}{'unlike':>8}")
    for n in names:
        for s in ('before', 'after'):
            if n not in stats.get(s, {}):
                continue
            m = measure(f'{folder}/{n}.{s}.wav', stats[s][n])
            if 'lufs' not in m:
                print(f'{n:20}{s:8} nothing is heard')
                continue
            print(f"{n:20}{s:8}{m['lufs']:7.1f}{m['peak']:7.1f}{m['attack']:8.1f}{m['centre']:8.0f}{m['press']:7.1f}{m['press_late']:7.1f}{m['bus']:7.1f}{m['unlike']:8.1f}")
    if to:
        sheet(folder, names, to)


if __name__ == '__main__':
    main()
