"""
The face in R'lyeh's stars (docs/HORIZON.md; the author: "make cthulu way more subtle and maybe not even modeled but rather in the distant stars as a faintly
dithered face"): a small grey picture of it, which the sky reads as how thick the stars lie (src/render/shaders/skyFace.ts). It is no portrait. It has no
brow to frown with and no eyes to glare with: a long swollen head, two level hollows set too far apart, and where a mouth would be a fall of feelers that thin
away until they are only stars. Sculpted here, lit from above, and fading to nothing on every side.

    python3 tools/far/star_face.py [--look <dir>]      # writes public/far/star_face.webp
"""

from __future__ import annotations

import pathlib
import sys

import numpy as np
from PIL import Image, ImageFilter

from flesh import CUT, Body, skin
from look import _draw

SIZE = 128
FINE = 4  # drawn this much larger, and brought down
HALF = 1.3  # half the picture's width, where the head is about one wide


def head():
    b = Body().using('hide', 0, 0.22)
    b.orb((0, 0.54, -0.16), (0.60, 0.60, 0.56)).orb((0, 0.14, 0.06), (0.50, 0.40, 0.44)).orb((0.09, 0.94, -0.30), (0.40, 0.34, 0.40)).orb((-0.30, 0.52, -0.16), (0.33, 0.46, 0.42)).orb((0.31, 0.50, -0.16), (0.33, 0.46, 0.42))  # the swollen head, drawn up and back
    b.orb((0, -0.20, 0.14), (0.31, 0.30, 0.34))  # narrowing to where its feelers begin
    for s in (1, -1):
        b.limb((s * 0.36, 0.06, 0.24), (s * 0.17, -0.34, 0.34), 0.11, 0.07, k=0.16)  # what stands for a cheek
        tilt = np.radians(-9 * s)  # the outer end a little the lower: nothing of a frown in it
        turn = np.array([[np.cos(tilt), -np.sin(tilt), 0], [np.sin(tilt), np.cos(tilt), 0], [0, 0, 1]]).T
        b.orb((s * 0.30, 0.10, 0.50), (0.155, 0.10, 0.34), turn, op=CUT, k=0.07)  # the hollow, and no eye in it
    for x, far, down, bend, r in ((-.24, -.62, -1.12, .10, .052), (-.19, -.40, -1.30, -.10, .060), (-.13, -.24, -1.08, .07, .056), (-.06, -.13, -1.42, .09, .064), (0.01, .05, -1.20, -.08, .060), (.08, .13, -1.46, .06, .062), (.14, .31, -1.10, -.09, .056), (.20, .42, -1.34, .08, .060), (.25, .68, -1.06, -.06, .050)):
        z = 0.34 - abs(x) * 0.5
        mid = (x + far) / 2
        b.chain([(x, -0.22, z), (x * 0.9 + bend * 0.4, -0.52, z + 0.10), (mid + bend, (down - 0.5) / 2, z + 0.02), (far, down, z - 0.12)], [r, r * 0.95, r * 0.6, r * 0.12], n=12, k=0.05)
    return skin(b, 0.022, rough=0.03, grain=0.4, folds=0.006, seed=5, reach=0.5, most=60000)


def face() -> Image.Image:
    m = head()
    p, n = m.pos, m.nrm
    over, left = np.array([-0.28, 0.80, 0.52]), np.array([-0.9, 0.15, 0.25])
    open_ = np.clip((m.ao - 0.2) / 0.5, 0, 1)
    for s in (1, -1):  # what lies in the hollows has none of it
        into = np.hypot((p[:, 0] - s * 0.30) / 0.168, (p[:, 1] - 0.10 + 0.14 * (s * p[:, 0] - 0.30)) / 0.112)
        open_ *= np.where(p[:, 2] > 0, np.clip((into - 0.8) / 0.3, 0, 1), 1)
    light = np.clip(n @ (over / np.linalg.norm(over)), 0, 1) ** 1.3 * 0.8 + np.clip(n @ (left / np.linalg.norm(left)), 0, 1) ** 2 * 0.3
    edge = np.clip(1 - n[:, 2], 0, 1) ** 2.2 * 0.5  # its outline a little the brighter, as a dust cloud's is
    grey = ((light + edge) * open_ * np.where(p[:, 1] < -0.3, 1.6, np.clip((p[:, 2] + 0.35) / 0.4, 0.15, 1)))[:, None].repeat(3, 1)
    w = SIZE * FINE
    k = w / (2 * HALF)
    img, z = _draw(np.stack([w / 2 + p[:, 0] * k, w / 2 - (p[:, 1] - 0.02) * k, p[:, 2]], 1), m.tri, grey, w, w)
    g = np.where(z < -1e17, 0, img[..., 0])
    wide = np.asarray(Image.fromarray((np.clip(g, 0, 1) * 255).astype('u1')).filter(ImageFilter.GaussianBlur(w / 24)), float) / 255
    g = np.clip(g + 0.7 * (g - wide), 0, 1)
    y, x = np.mgrid[0:w, 0:w] / (w / 2) - 1
    away = np.clip((1 - np.hypot(x * 1.15, y)) / 0.5, 0, 1) * np.clip((1.05 - y) / 0.8, 0, 1) ** 0.6  # the feelers go first
    g *= away * (2 - away)
    small = np.asarray(Image.fromarray((np.clip(g, 0, 1) * 255).astype('u1')).filter(ImageFilter.GaussianBlur(FINE * 0.7)).resize((SIZE, SIZE), Image.LANCZOS), float) / 255
    small = np.clip(small / np.quantile(small, 0.99), 0, 1)
    return Image.fromarray((small * 255).round().astype('u1'))


if __name__ == '__main__':
    made = face()
    if '--look' in sys.argv:
        made.resize((512, 512), Image.NEAREST).save(pathlib.Path(sys.argv[sys.argv.index('--look') + 1]) / 'star_face.png')
    made.save(pathlib.Path(__file__).resolve().parents[2] / 'public' / 'far' / 'star_face.webp', lossless=True)
