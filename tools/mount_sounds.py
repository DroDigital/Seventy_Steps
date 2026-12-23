#!/usr/bin/env python3
"""2026-12-23, the mounts heard as themselves (docs/SOUND.md; asked: "improve the sound design of both mounts dramatically"): cuts CC0
recordings of real horses, wagons and old motor cars (Freesound, most of them craigsmith's transfers of a film library's effects; each
credited in public/audio/CREDITS.md) into the ride's one-shots (public/audio/sfx/hoof_*, wagon_*, car_*) and its loops (public/audio/amb/ride_*).

    python3 -I tools/mount_sounds.py <folder holding the Freesound previews, named by their id: 581834.mp3 816801.mp3 ...> [--measure] [name ...]

(needs `pip install av numpy scipy`). A strike is one hoof alone, from `LEAD` seconds before its onset; a loop closes on itself (its last
`cross` seconds are the ones before its first, faded across), its level made even first, so that nothing in it comes round and is known again.
The transfers hiss: what lies under a take's own noise floor is turned down (`quiet`, measured in the moment before it, or in a still
stretch of the recording). Mono MP3 at 44.1 kHz, 96 kbps, a one-shot's peak at -1.4 dBFS, a loop's rms at -20. Run
`python3 tools/audio_levels.py` after it.
"""
import os
import sys

import av
import numpy as np
from scipy.ndimage import uniform_filter
from scipy.signal import butter, istft, sosfiltfilt, stft

ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'public', 'audio')
RATE = 44100
PEAK = -1.4
LOOP_RMS = -20.0
LEAD = 0.006

# one-shots: name: (length s, high-pass Hz, low-pass Hz, fade s, [(source id, onset s), ...])
SHOTS = {
    # one hoof on what is hard: a shod trot on a lane, and on concrete
    'hoof_hard': (0.17, 55, 5200, 0.07, [('581834', 1.936), ('581834', 2.957), ('581834', 5.492), ('581834', 6.110), ('581834', 10.564), ('581834', 6.681), ('816801', 1.844), ('816801', 4.570)]),
    'hoof_road': (0.2, 50, 3600, 0.09, [('434811', 2.007), ('434811', 6.138), ('434811', 6.777), ('434811', 8.090), ('434811', 8.449), ('434811', 5.771), ('434811', 7.738), ('434811', 4.143)]),
    'hoof_soft': (0.17, 45, 2600, 0.09, [('479691', 4.334), ('479691', 3.903), ('479691', 5.264), ('479691', 3.037), ('479691', 3.468), ('479691', 2.602), ('479691', 1.760)]),
    'hoof_mud': (0.3, 60, 3800, 0.13, [('870717', 19.380), ('870717', 15.517), ('870717', 5.464), ('870717', 9.191), ('870717', 7.571), ('870717', 26.192), ('870717', 11.266)]),
    'hoof_gravel': (0.22, 80, 4200, 0.1, [('479693', 23.163), ('479693', 22.609), ('479693', 13.010), ('479693', 10.995), ('479693', 14.148), ('479693', 25.346)]),
    # the wagon: a wheel's knock on its box, the load shaken, timber working
    'wagon_knock': (0.34, 55, 2600, 0.16, [('437083', 62.654), ('437083', 51.419), ('437083', 60.048), ('437083', 71.841), ('437078', 28.683), ('437078', 12.372), ('437078', 21.890)]),
    'wagon_rattle': (0.62, 90, 3400, 0.25, [('480023', 11.302), ('480023', 9.271), ('480023', 5.891), ('480023', 8.357)]),
    # the car: its lever, and the crank swung
    'car_shift': (0.5, 60, 3400, 0.2, [('675264', 13.633), ('675264', 15.609), ('675264', 19.727), ('675264', 21.503), ('675264', 8.030)]),
}


def load(path: str) -> np.ndarray:
    c = av.open(path)
    r = av.AudioResampler(format='flt', layout='mono', rate=RATE)
    x = np.concatenate([f.to_ndarray().reshape(-1) for fr in c.decode(audio=0) for f in r.resample(fr)])
    c.close()
    return x.astype(np.float64)


def band(x: np.ndarray, lo: float, hi: float) -> np.ndarray:
    x = sosfiltfilt(butter(2, lo, 'highpass', fs=RATE, output='sos'), x)
    return sosfiltfilt(butter(4, hi, 'lowpass', fs=RATE, output='sos'), x)
