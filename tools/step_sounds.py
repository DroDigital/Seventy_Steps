#!/usr/bin/env python3
"""2026-12-12, the grounds heard as themselves: cuts CC0 footstep recordings (Freesound, all by Nox_Sound, one pair of boots; credited
in public/audio/CREDITS.md) into four takes each for leaves, snow, sand, gravel, mud and boards. Until now those grounds played the dirt's
(or the stone's) recording with a sound made in code laid over it, and the leaves' was a cricket's chirp.

    python3 -I tools/step_sounds.py <folder holding the Freesound previews, named by their id: 496420.mp3 613849.mp3 ...> [--measure]

(needs `pip install av numpy scipy`). Each take is one heel strike alone, from `LEAD` seconds before its onset, `length` long, high-passed
under the boot and low-passed so it sits with the darker recordings beside it (the dirt's is cut at 1.8 kHz), its tail faded, peak at
-1.4 dBFS, mono MP3 at 44.1 kHz and 96 kbps, as the other steps. `--measure` prints each take's spectral centroid. Run
`python3 tools/audio_levels.py` after it.
"""
import os
import sys

import av
import numpy as np
from scipy.signal import butter, sosfiltfilt

ROOT = os.path.join(os.path.dirname(__file__), '..', 'public', 'audio', 'sfx')
RATE = 44100
PEAK = -1.4
LEAD = 0.008  # seconds kept before the onset
FADE = 0.1  # seconds of the tail faded

# ground: (source id, onsets in s, length s, high-pass Hz, low-pass Hz)
GROUNDS = {
    'leaves': ('496420', [8.035, 9.017, 10.008, 10.947], 0.3, 90, 5200),  # Footsteps_Leaves_Stereo: boots in dry leaves
    'snow': ('613849', [3.682, 7.44, 8.383, 9.376], 0.34, 80, 4600),  # Footsteps_Mountain_Boots_Snow_Walk_Mono
    'sand': ('564893', [51.374, 54.37, 59.399, 61.478], 0.3, 80, 4200),  # Footsteps_Mountain_Boots_Wet_Sand_Sequence_Mono
    'gravel': ('556002', [5.901, 11.559, 13.67, 30.067], 0.3, 80, 5000),  # Footsteps_Mountain_Boots_Gravel_Mono
    'mud': ('548384', [2.113, 9.504, 10.877, 12.112], 0.34, 60, 3000),  # Footsteps_Mountain_Boots_Mud_Mono
    'boards': ('543685', [1.886, 6.843, 10.373, 21.153], 0.3, 60, 3600),  # Footsteps_Wood_Walk_Mono
}


def load(path: str) -> np.ndarray:
    c = av.open(path)
    r = av.AudioResampler(format='flt', layout='mono', rate=RATE)
    x = np.concatenate([f.to_ndarray().reshape(-1) for fr in c.decode(audio=0) for f in r.resample(fr)])
    c.close()
    return x.astype(np.float64)


def take(x: np.ndarray, at: float, length: float, lo: float, hi: float) -> np.ndarray:
    a = int((at - LEAD) * RATE)
    pad = int(0.05 * RATE)  # filtered with room either side, then trimmed: no edge in the filter's answer
    y = x[max(0, a - pad): a + int(length * RATE) + pad]
    y = sosfiltfilt(butter(2, lo, 'highpass', fs=RATE, output='sos'), y)
    y = sosfiltfilt(butter(4, hi, 'lowpass', fs=RATE, output='sos'), y)
    y = y[a - max(0, a - pad):][: int(length * RATE)].copy()
    up, down = int(0.003 * RATE), int(FADE * RATE)
    y[:up] *= np.linspace(0, 1, up)
    y[-down:] *= np.cos(np.linspace(0, np.pi / 2, down)) ** 2
    return y * 10 ** (PEAK / 20) / np.abs(y).max()


def centroid(y: np.ndarray) -> float:
    s = np.abs(np.fft.rfft(y * np.hanning(len(y))))
    return float((s * np.fft.rfftfreq(len(y), 1 / RATE)).sum() / s.sum())


def write_mp3(x: np.ndarray, path: str) -> None:
    out = av.open(path, 'w', format='mp3')
    st = out.add_stream('libmp3lame', rate=RATE)
    st.bit_rate = 96000
    st.layout = 'mono'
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
    folder = sys.argv[1]
    measure = '--measure' in sys.argv
    for ground, (sid, ats, length, lo, hi) in GROUNDS.items():
        x = load(os.path.join(folder, f'{sid}.mp3'))
        for k, at in enumerate(ats):
            y = take(x, at, length, lo, hi)
            if measure:
                print(f'step_{ground}{k + 1}: centroid {centroid(y):.0f} Hz, rms {20 * np.log10(np.sqrt((y ** 2).mean())):.1f} dB')
            else:
                write_mp3(y, os.path.join(ROOT, f'step_{ground}{k + 1}.mp3'))
    if not measure:
        print('written; now run python3 tools/audio_levels.py')


if __name__ == '__main__':
    main()
