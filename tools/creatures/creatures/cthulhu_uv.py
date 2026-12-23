"""
How Cthulhu's skin is laid on its page (build.py, `WAYS = {'unwrap': 'own'}`; tools/creatures/own_charts.py): the body cut
where its parts meet, each laid flat with the least stretch and cut again only where it will not lie (uv_charts.py); what is made by hand
brings its own places, each feeler one strip (cthulhu_pieces.py). Everything in metres: the packer sizes it.
"""

from __future__ import annotations

import numpy as np

import cthulhu_body as made_by
import cthulhu_pieces as pieces
import own_charts

BEAR = dict(low=0.40, high=2.4, pull=2.6, least=12, rounds=9)  # how much stretch the hide bears before it is cut again: a warted hide lies flat nowhere
REGIONS = (('head', 'neck', 'mantle1', 'mantle2'), ('chest', 'spine2'), ('spine1', 'belly', 'flankL', 'flankR', 'hips', 'sag', 'rump'),
           ('clavL', 'armL'), ('clavR', 'armR'), ('foreL',), ('foreR',), ('thighL', 'shinL'), ('thighR', 'shinR'))


def unwrap(points, tris):
    """The corners' places (T, 3, 2) of the triangles that have a place of their own: the skin's, then the pieces' (build.py `twins`)."""
    made = [e for e in pieces.pieces() if e['like'] is None]
    nb = len(tris) - sum(len(e['tris']) for e in made)
    t = tris[:nb]
    p = points[:int(t.max()) + 1]
    out = np.zeros((len(tris), 3, 2))
    out[:nb] = _body(p, t, _labels(p, t)) + [0.0, 5000.0]
    chart = 0
    at = nb
    for e in made:
        n = len(e['tris'])
        out[at:at + n] = e['uv'] + [own_charts.APART * chart, 0.0]
        at, chart = at + n, chart + 1
    print(f'  own charts: {chart} beside the body\'s', flush=True)
    return out


def _body(p, t, label):
    import uv_charts
    used, local = np.unique(t, return_inverse=True)
    return uv_charts.unwrap(p[used], local.reshape(-1, 3), label, **BEAR)


def _labels(p, t):
    """Each triangle's part of the body, in charts: REGIONS, a hand with its palm, a foot with its sole, and every digit and toe with its tip."""
    shares = made_by.flesh_shares(p)
    names = list(shares)
    most = np.stack([shares[b] for b in names], 1).argmax(1)
    region = {b: i for i, group in enumerate(REGIONS) for b in group}
    alone = sorted({b.replace('tip', 'dig') for b in names if b not in region})
    part = np.array([region[b] if b in region else len(REGIONS) + alone.index(b.replace('tip', 'dig')) for b in names])[most]
    return own_charts.tidied(np.sort(part[t], 1)[:, 1], t)
