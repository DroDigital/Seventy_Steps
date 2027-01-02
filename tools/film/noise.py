"""Fields that meet themselves on every side, for the films' materials (materials.py): each `n` by `n`, u to the right and v down the rows (row 0 is v 0)."""
import numpy as np
from scipy import ndimage


class Field:
    def __init__(self, n, seed):
        self.n = n
        self.rng = np.random.default_rng(seed)
        self.u, self.v = np.meshgrid((np.arange(n) + 0.5) / n, (np.arange(n) + 0.5) / n)
        k = np.fft.fftfreq(n) * n
        self.ku, self.kv = np.meshgrid(k, k)

    def cloud(self, low, high, fall=1.0, stretch=(1.0, 1.0)):
        """Noise whose waves lie between `low` and `high` to the tile, weaker by `fall` as they shorten; `stretch` draws it out along u or v. About 0, a deviation of 1."""
        r = np.hypot(self.ku * stretch[0], self.kv * stretch[1])
        r[0, 0] = 1
        amp = r ** -fall * (r >= low) * (r <= high)
        amp[0, 0] = 0
        spec = np.fft.fft2(self.rng.standard_normal((self.n, self.n))) * amp
        f = np.real(np.fft.ifft2(spec))
        return (f - f.mean()) / (f.std() + 1e-12)

    def blur(self, f, texels):
        return ndimage.gaussian_filter(f, texels, mode='wrap')

    def warp(self, f, du, dv):
        """`f` read from beside itself, by du and dv tiles."""
        rows, cols = np.indices(f.shape, dtype=float)
        return ndimage.map_coordinates(f, [rows + dv * self.n, cols + du * self.n], order=1, mode='grid-wrap')

    def cells(self, count, jitter=1.0):
        """The distance to the nearest and the next of `count` by `count` scattered points, in cells, and which it is."""
        c = count
        pts = (np.indices((c, c)).transpose(1, 2, 0)[..., ::-1] + 0.5 + jitter * (self.rng.random((c, c, 2)) - 0.5))
        x, y = self.u * c, self.v * c
        ix, iy = np.floor(x).astype(int), np.floor(y).astype(int)
        near = np.full((self.n, self.n), 9.0)
        nxt = np.full((self.n, self.n), 9.0)
        who = np.zeros((self.n, self.n), int)
        for oy in (-1, 0, 1):
            for ox in (-1, 0, 1):
                jx, jy = (ix + ox) % c, (iy + oy) % c
                p = pts[jy, jx]
                d = np.hypot(p[..., 0] - jx + ix + ox - x, p[..., 1] - jy + iy + oy - y)
                closer = d < near
                nxt = np.where(closer, near, np.minimum(nxt, d))
                near = np.where(closer, d, near)
                who = np.where(closer, jy * c + jx, who)
        return near, nxt, who

    def scratches(self, count, length, wide=0.7, way=None, bend=0.12):
        """Fine lines laid over the tile, 0..1: `length` in tiles, `way` radians they mostly run (any, by default)."""
        out = np.zeros((self.n, self.n))
        for _ in range(count):
            a = self.rng.random() * np.pi * 2 if way is None else way + self.rng.normal(0, 0.16)
            l = length * (0.3 + self.rng.random())
            steps = max(4, int(l * self.n * 1.4))
            turn = np.cumsum(self.rng.normal(0, bend / np.sqrt(steps), steps)) + a
            x = self.rng.random() + np.cumsum(np.cos(turn)) * l / steps
            y = self.rng.random() + np.cumsum(np.sin(turn)) * l / steps
            deep = self.rng.random() * np.sin(np.linspace(0, np.pi, steps)) ** 0.5
            np.maximum.at(out, ((y * self.n).astype(int) % self.n, (x * self.n).astype(int) % self.n), deep)
        return np.clip(self.blur(out, wide) * (2.2 * wide), 0, 1)


def step(a, b, x):
    t = np.clip((x - a) / (b - a), 0, 1)
    return t * t * (3 - 2 * t)


def mix(a, b, k):
    k = np.asarray(k)
    if np.ndim(a) == 3 or np.ndim(b) == 3 or (np.ndim(a) == 1 and np.size(a) == 3):
        k = k[..., None]
    return np.asarray(a) * (1 - k) + np.asarray(b) * k
