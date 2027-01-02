"""
Whether a dressed body looks the same at every distance: the levels of detail it is drawn in farther off lie elsewhere on its sheet than the nearest (each is
cut by itself, and what is laid anew of it has a place of its own), so a picture that was made for the nearest alone leaves triangles of the others black.
That was Bokrug's idol (2027-01-02): whole at arm's length, with black rags on his back and brow from a few steps off.

    python3 -I tools/creatures/wear_levels.py [<id> ...] [--from <dir>]      the shipped models, or those in <dir> with their pictures in <dir>/textures

For every skin and each farther level: how much of its surface, in triangles that show from corner to corner what the nearest level shows nowhere about that
place. wear.py says it of each body it dresses. Next to none is right; a hundredth of a body is to be looked at.
"""

from __future__ import annotations

import argparse
import os
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
if __name__ == '__main__':
    sys.path[:0] = [HERE, os.path.join(HERE, 'creatures')]

import numpy as np  # noqa: E402
from scipy.spatial import cKDTree  # noqa: E402

WITHIN = np.array([(1, 1, 1), (4, 1, 1), (1, 4, 1), (1, 1, 4), (4, 4, 1), (1, 4, 4), (4, 1, 4)], float)
WITHIN /= WITHIN.sum(1, keepdims=True)  # the places in a triangle that are looked at
MANY = 200000  # places on the nearest level it is held against,
ABOUT = 12  # so many of them about each,
FACING = 0.02  # and the way they face counts as this much of the body's height: the two sides of a cloth are not one place
NEAR = 0.03  # of its height: farther from the nearest level than this, a place has nothing to be held against
OFF = 60  # of 255: how far a colour, or how far it is lit, lies outside all of theirs to be something else
LOOK = 0.01  # the share of a body past which it is said aloud


def _shown(sheet, uv):
    h, w = sheet.shape[:2]
    return sheet[np.clip(((1 - uv[..., 1]) * h).astype(int), 0, h - 1), np.clip((uv[..., 0] * w).astype(int), 0, w - 1)].astype(np.int16)


def apart(levels, sheets):
    """`levels`: each a dict of `pos`, `uv`, `tris`; `sheets`: the sheet as each skin has it, (H, W, 4) bytes. For each skin, the share of every farther level."""
    def corners(level):
        pos, uv = level['pos'][level['tris']].astype(float), level['uv'][level['tris']].astype(float)
        n = np.cross(pos[:, 1] - pos[:, 0], pos[:, 2] - pos[:, 0])
        area = np.linalg.norm(n, axis=1)
        return pos, uv, n / np.maximum(area, 1e-12)[:, None], area
    pos, uv, n, area = corners(levels[0])
    high = np.ptp(pos[..., 1])
    rng = np.random.default_rng(1)
    of = rng.choice(len(pos), MANY, p=area / area.sum())
    share = rng.dirichlet((1, 1, 1), MANY)
    tree = cKDTree(np.column_stack([np.einsum('nk,nkd->nd', share, pos[of]), n[of] * FACING * high]))
    place = np.einsum('nk,nkd->nd', share, uv[of])
    far = []
    for level in levels[1:]:
        pos, uv, n, area = corners(level)
        at = np.einsum('sk,tkd->tsd', WITHIN, pos)
        key = np.concatenate([at, np.repeat(n[:, None] * FACING * high, len(WITHIN), 1)], -1)
        off, which = tree.query(key, k=ABOUT)
        far.append((np.einsum('sk,tkd->tsd', WITHIN, uv), which, off[..., 0] < NEAR * high, area))
    out = {}
    for skin, sheet in sheets.items():
        near = _shown(sheet, place)
        out[skin] = []
        for uv, which, held, area in far:
            mine, low, most = _shown(sheet, uv), near[which].min(2), near[which].max(2)
            other = (np.maximum(low - mine, mine - most).max(-1) > OFF) & held
            out[skin].append(float(area[other.all(1)].sum() / area.sum()))
    return out


def told(levels, sheets):
    """The same in words, for a dressing's report."""
    most = np.max(list(apart(levels, sheets).values()), axis=0)
    return f'farther levels unlike the nearest on {"/".join(f"{100 * v:.2f}" for v in most)}%{" (LOOK AT IT: wear_levels.py)" if max(most) > LOOK else ""}'


def main():
    import repaint
    import s7m
    import wear_sheet

    ap = argparse.ArgumentParser()
    ap.add_argument('ids', nargs='*')
    ap.add_argument('--from', dest='source')
    a = ap.parse_args()
    folder = a.source or repaint.MODELS
    if a.source:
        wear_sheet.TEXTURES = os.path.join(a.source, 'textures')
    for name in a.ids or sorted(f[:-4] for f in os.listdir(folder) if f.endswith('.s7m')):
        meta, blob = s7m.unpack(open(os.path.join(folder, f'{name}.s7m'), 'rb').read())
        if 'sheet' not in meta:
            continue
        levels = [repaint.level({**meta, 'lods': [lod]}, blob, 0.0) for lod in meta['lods']]
        wear_sheet._pictures.clear()
        sheet = wear_sheet.Sheet.read(meta, blob)
        for skin, shares in apart(levels, {p['name']: sheet.composed(p['name']) for p in meta['pages']}).items():
            print(name.ljust(24), skin.ljust(9), ' '.join(f'{100 * v:5.2f}%' for v in shares), '  LOOK AT IT' if max(shares) > LOOK else '', flush=True)


if __name__ == '__main__':
    main()
