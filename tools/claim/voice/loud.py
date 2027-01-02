"""loudness after BS.1770: lufs(x, window) by time"""

import numpy as np, scipy.signal as ss, pyloudnorm

SR = 48000
_m = pyloudnorm.Meter(SR)


def k(x):
    for f in _m._filters.values():
        x = ss.lfilter(f.b, f.a, x, axis=-1) * f.passband_gain
    return x


def lufs(x, win=3.0, hop=0.05):
    """[(at the middle of each window)], stereo in (2,n)"""
    p = (k(x) ** 2).sum(0)
    c = np.r_[0, np.cumsum(p)]
    h = int(hop * SR)
    w = int(win * SR)
    i = np.arange(0, x.shape[1], h)
    a = np.maximum(i - w // 2, 0)
    b = np.minimum(i + w // 2, x.shape[1])
    return i / SR, -0.691 + 10 * np.log10((c[b] - c[a]) / w + 1e-12)


def peak(x):
    return 20 * np.log10(np.abs(ss.resample_poly(x, 4, 1, axis=-1)).max() + 1e-12)
