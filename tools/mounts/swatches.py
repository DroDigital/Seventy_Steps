"""
What the mounts are made of, cut out of the Studio's own sculpts (docs/MOUNTS.md "The surface"): the wagon, the harness and the car's wheels are forged
piece by piece, but their oak, iron, leather, hickory and rubber are the paint Tripo laid on what it made for them (sources.json). A sculpt
is looked at straight on, unlit, and pieces of a board, a strap or a flap are cut from the picture and laid along the forged pieces' own grain.
Colours are 0..1; along (`u`) and across (`v`) are metres on the forged piece.
"""
from pathlib import Path

import numpy as np
from scipy.ndimage import map_coordinates

from glb import BUILD, Sculpt, painted

PX = 1500  # of a view, to the sculpt's own unit (its longest side); a little finer than the Studio's texture is there
WAGON = 4.2  # metres a unit is on the wagon's sculpts (their rear wheel is .34 across, and stands 1.44 m)
HORSE = 2.9  # ...and on the harnessed horse's
CAR = 3.5  # ...and on the motor car's
VIEWS = {'left': ((0, 0, -1), (0, 1, 0), (1, 0, 0)), 'top': ((-1, 0, 0), (0, 0, 1), (0, 1, 0))}  # right, up and toward the eye

# (view, the box cut from it in its pixels, whether the grain or the strap's length runs down it, how far it leans: pixels right for each down)
CUTS = {
    'oak': (WAGON, [('wagon2:left', (612, 398, 775, 482), 0, 0), ('wagon2:left', (610, 495, 775, 572), 0, 0), ('wagon2:left', (806, 362, 975, 482), 0, 0), ('wagon2:left', (806, 495, 975, 570), 0, 0),
                    ('wagon1:left', (208, 355, 590, 445), 0, 0), ('wagon1:left', (210, 468, 588, 600), 0, 0), ('wagon1:left', (1032, 275, 1282, 425), 0, 0), ('wagon1:left', (1032, 430, 1300, 585), 0, 0)]),
    'dark': (WAGON, [('wagon2:top', (234, 448, 360, 582), 1, 0), ('wagon2:top', (372, 505, 478, 582), 1, 0), ('wagon2:top', (234, 606, 360, 772), 1, 0), ('wagon2:top', (544, 604, 648, 775), 1, 0), ('wagon2:top', (372, 640, 460, 770), 1, 0)]),
    'ash': (WAGON, [('wagon1:top', (145, 655, 620, 780), 0, 0)]),
    'iron': (WAGON, [('wagon2:top', (205, 78, 428, 122), 0, 0), ('wagon2:top', (448, 84, 720, 128), 0, 0)]),
    'strap': (WAGON, [('wagon1:left', (618, 533, 644, 612), 1, 0), ('wagon1:left', (619, 489, 645, 521), 1, 0)]),
    'hide': (HORSE, [('horse_harness:left', (580, 380, 632, 440), 0, 0), ('horse_harness:left', (674, 304, 745, 342), 0, 0)]),
    'rein': (HORSE, [('horse_harness:left', (648, 440, 696, 508), 1, -.085)]),
    'hickory': (CAR, [('car1:left', (199, 812, 216, 903), 1, .26), ('car1:left', (1229, 815, 1246, 903), 1, .24), ('car1:left', (187, 645, 203, 722), 1, .05), ('car1:left', (1190, 637, 1206, 726), 1, .237)]),
    'rubber': (CAR, [('car1:left', (1200, 932, 1270, 955), 0, 0), ('car1:left', (8, 748, 34, 792), 1, 0), ('car1:left', (1038, 742, 1064, 796), 1, 0)]),
    'cloth': (WAGON, [('wagon1:top', (150, 812, 245, 958), 1, 0)]),
}


def view(file, name):
    """A sculpt seen straight on in its own colours: (H, W, 3), 0..1. Kept in `build/`: it takes some seconds."""
    kept, made = BUILD / f'{file}.{name}.npy', BUILD / f'{file}.glb'
    if kept.exists() and kept.stat().st_mtime > max(made.stat().st_mtime, Path(__file__).stat().st_mtime):
        return np.load(kept).astype(float) / 255
    out = np.round(np.clip(_seen(Sculpt(painted(file)), name), 0, 1) * 255).astype(np.uint8)
    np.save(kept, out)
    return out.astype(float) / 255  # (as it is when it is read again, so that every bake writes the same file)


def _seen(s, name):
    right, up, near = (np.array(v, float) for v in VIEWS[name])
    x, y, d = s.P @ right, s.P @ up, s.P @ near
    x, y = (x - x.min()) * PX, (y.max() - y) * PX
    width, height = int(x.max()) + 2, int(y.max()) + 2
    out, depth = np.zeros((height * width, 3)), np.full(height * width, -np.inf)
    tex, size = s.tex.astype(float) / 255, len(s.tex)
    a, b, c = s.T.T
    area = (x[b] - x[a]) * (y[c] - y[a]) - (x[c] - x[a]) * (y[b] - y[a])
    x0, y0 = np.floor(x[s.T].min(1)).astype(int), np.floor(y[s.T].min(1)).astype(int)
    w, h = np.ceil(x[s.T].max(1)).astype(int) - x0 + 1, np.ceil(y[s.T].max(1)).astype(int) - y0 + 1
    seen = np.flatnonzero(np.abs(area) > 1e-9)
    for lo in range(0, len(seen), 60000):  # every triangle's box of pixels at once
        q = seen[lo:lo + 60000]
        many = (w * h)[q]
        k = np.repeat(q, many)
        off = np.arange(many.sum()) - np.repeat(np.r_[0, np.cumsum(many)[:-1]], many)
        gx, gy = x0[k] + off % w[k], y0[k] + off // w[k]
        A, B, C = s.T[k].T
        l1 = ((gx - x[A]) * (y[C] - y[A]) - (x[C] - x[A]) * (gy - y[A])) / area[k]
        l2 = ((x[B] - x[A]) * (gy - y[A]) - (gx - x[A]) * (y[B] - y[A])) / area[k]
        share = np.stack([1 - l1 - l2, l1, l2], 1)
        on = (share >= -.01).all(1) & (gx >= 0) & (gx < width) & (gy >= 0) & (gy < height)
        k, share, at = k[on], share[on], (gy * width + gx)[on]
        z = (share * d[s.T[k]]).sum(1)
        order = np.lexsort((z, at))
        order = order[np.r_[at[order][1:] != at[order][:-1], True]]  # the nearest of each pixel's
        order = order[z[order] > depth[at[order]]]
        depth[at[order]] = z[order]
        uv = np.einsum('nk,nkd->nd', share[order], s.UV[k[order]])
        place = [(1 - uv[:, 1]) * size - .5, uv[:, 0] * size - .5]
        out[at[order]] = np.stack([map_coordinates(tex[..., i], place, order=1, mode='nearest') for i in range(3)], 1)
    return out.reshape(height, width, 3)


class Swatches:
    """`cuts[name]`: a list of pictures (along, across, 3), each with its pixels to the metre."""

    def __init__(self, only=None):
        seen, self.cuts = {}, {}
        for name, (scale, boxes) in CUTS.items():
            if only and name not in only:
                continue
            self.cuts[name] = []
            for source, (x0, y0, x1, y1), down, lean in boxes:
                if source not in seen:
                    file, way = source.split(':')
                    seen[source] = view(file, way)
                rows, cols = np.mgrid[y0:y1, x0:x1].astype(float)
                cut = np.stack([map_coordinates(seen[source][..., c], [rows, cols + lean * (rows - y0)], order=1) for c in range(3)], -1)
                self.cuts[name].append((cut if down else cut.transpose(1, 0, 2), PX / scale))
        self.mean = {n: np.exp(np.concatenate([np.log(c.reshape(-1, 3) + .01) for c, _ in cuts]).mean(0)) - .01 for n, cuts in self.cuts.items()}

    def lay(self, name, u, v, wide, piece, whole=False, length=.40, level=.7):
        """The colours of `name` at `u` metres along and `v` (0..1) across a `piece` `wide` metres across (all arrays). A cut is shorter than a
        board: every `length` metres it runs on into another, or into the same one from elsewhere. `whole`: the cut's own edges come to the
        piece's edges. `level`: how far each cut is brought to the look all of its name share."""
        cuts = self.cuts[name]
        at = u / length + _hash(piece, 1)
        k = np.floor(at)
        part = at - k
        y = v * wide
        turn = np.clip((part - .74 + .05 * np.sin(y * 160 + piece) + .03 * np.sin(y * 410 + piece * 3.1)) / .22, 0, 1)
        turn = (turn * turn * (3 - 2 * turn))[:, None]
        out = np.zeros((len(u), 3))
        for step, share in ((0, 1 - turn), (1, turn)):
            s = piece * 1.7 + (k + step) * 3.3
            pick = (_hash(s, 2) * len(cuts)).astype(int) % len(cuts)
            for i, (cut, px) in enumerate(cuts):
                of = (pick == i) & (share[:, 0] > 0)
                if not of.any():
                    continue
                q, (long, broad) = s[of], cut.shape[:2]
                need = length * 1.27 * px  # (what it is seen for: it begins where that much of it is left, if it has as much)
                along = (part[of] - step + .27) * length * px
                along = np.where(_hash(q, 3) < .5, need - along, along) + _hash(q, 4) * max(long - need, 0)
                across = v[of] * (broad - 1) if whole else y[of] * px + _hash(q, 5) * np.maximum(broad - wide[of] * px, 0)
                across = np.where(_hash(q, 6) < .5, broad - 1 - across, across)
                got = np.stack([map_coordinates(cut[..., c], [along, across], order=1, mode='mirror') for c in range(3)], 1)
                own = np.exp(np.log(cut.reshape(-1, 3) + .01).mean(0)) - .01
                out[of] += got * (self.mean[name] / own) ** level * share[of]
        return out


def _hash(n, k):
    v = np.sin(np.asarray(n, float) * 12.9898 + k * 78.233) * 43758.5453
    return v - np.floor(v)
