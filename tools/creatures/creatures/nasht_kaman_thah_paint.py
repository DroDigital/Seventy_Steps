"""
The priests' page (docs/creature_models/nasht_kaman_thah.md, Phase 21c): the textures Tripo AI painted on the men and the crowns, worn as they were made
(tripo_page.py; the author, 2026-12-24), their highlights left in: nothing of them is evened or held down. Laid over them, and why:

  the grooves   where a sleeve hung against the robe Tripo painted the dark between them: the arms are lifted off it now, so both sides take the cloth beside
  the skin      Kaman-Thah came a pale friar: his face, hands and feet are brought to Nasht's brown, one people and one temple, their lines as painted
  the brown     his robe came a violet black: it is let up and brought to a brown, its folds as painted
  the crown     the two takes it is made of are one red (the brick red of the cap)
  the whites    wool, beards and linen came as white as paper, and the game's moon and lantern burnt them out, folds and all, in a halo: each is let down
                as a whole, in one measure, to the lightness of the game's other pale cloth, so that its own highlights are what is seen (PALE)

Since 2026-12-28 they wear the generator's own pictures (nasht_kaman_thah_wear.py); what is put right in them is done there (mends/nasht_kaman_thah.py), and
the whites are no longer let down. Of this page nothing is seen: it is only what build.py lays on the undressed model, and wear.py takes off again.
"""

from __future__ import annotations

from functools import lru_cache

import numpy as np

import priests_pieces as pieces
import priests_whole as whole
import tripo_page as page
from priests_plan import J, back, side
from tripo_colours import luma
from tripo_paint import ramp

FINE = 0.0020  # metres: how far about a texel its colour is taken
BY = 0.045  # how far from a groove the cloth is its own colour again
BROWN = np.array([0.335, 0.245, 0.185])  # the hue Kaman-Thah's robe is brought toward...
ROBE = (0.55, 1.55)  # ...how far of the way, and how much lighter it is let up
SKIN = 0.85  # how far his skin goes to Nasht's
PALE = {'robe': 0.66, 'beard': 0.74, 'linen': 0.68}  # what is left of the lightness of Nasht's robe, of both beards, and of the crowns' white bulbs
HANDS = {1.0: 0.62, -1.0: 0.88}  # what is left of the lightness of Kaman-Thah's hands, his left and his right: each came lighter than his face
RED = 0.80  # how far the crown's high back goes to the cap's red


def _some(of, p, seed=5):
    rng = np.random.default_rng(seed)
    return np.mean([of(p + rng.normal(0.0, FINE, p.shape)) for _ in range(5)], 0)


@lru_cache(maxsize=None)
def _beside(m, sleeve):
    """The dense man's points away from the grooves (on a sleeve, or on the robe), as he stands, and where each was on him as generated."""
    from scipy.spatial import cKDTree
    P = pieces.whole(m)[0]
    away = np.maximum(pieces.plane(m, P, 'L'), pieces.plane(m, P, 'R'))
    arm = (P[:, 1] > 0.66) & (P[:, 1] < pieces.ARMPIT[m] + 0.02)
    on = P[(away > BY) & arm] if sleeve else P[((away < -BY) & arm) | ~arm]
    return cKDTree(on), on


def man(m, p):
    """The colour of places on man `m` or his feet, in his own frame."""
    b = pieces.made(m)
    q = np.array(p, float)
    away = np.maximum(pieces.plane(m, q, 'L'), pieces.plane(m, q, 'R'))
    x, y, z = q.T
    if m == 'k':  # (where the cowl was pared off his back: the cloth lower down it)
        pared = (y > 1.29) & (z < 0.0) & (pieces._cowl(p) > -0.012) & (np.abs(x) < 0.27)
        q[pared, 1] = 1.24 - 0.75 * (y[pared] - 1.29)
        q[pared, 2] = -0.150
    wrist = np.array(J[m]['wrist'])
    dark = (y > 0.92 if m == 'n' else y > 0.93) & (y < pieces.ARMPIT[m] + 0.03) & (np.abs(away) < BY)
    dark |= (y > 0.66) & (y < pieces.ARMPIT[m] + 0.03) & (away <= 0.0) & (away > -BY)
    for sleeve in (False, True):
        k = np.flatnonzero(dark & ((away > 0.0) == sleeve) & (np.hypot(np.abs(x) - wrist[0], y - wrist[1]) > (0.05 if sleeve else 0.0)))
        if len(k):
            tree, on = _beside(m, sleeve)
            d, i = tree.query(q[k], k=6)
            w = 1.0 / np.maximum(d, 1e-3) ** 2
            q[k] = (on[i] * w[..., None]).sum(1) / w.sum(1)[:, None]
    return _some(lambda r: b.colour(r), pieces.as_made(m, q))


def _bare(m, p, c):
    """How far each place is bare skin, by where it is and how it is painted: hair is grey, cloth is elsewhere."""
    j = J[m]
    y = p[:, 1]
    face = y > j['neck'][1] + 0.005 + 0.5 * np.maximum(0.0, np.hypot(p[:, 0], p[:, 2]) - 0.10)
    hands = np.zeros(len(p), bool)
    for s in 'LR':
        w, k = side(m, 'wrist', s), side(m, 'knuckle', s)
        t = np.clip((p - w) @ (k - w) / ((k - w) @ (k - w)), 0.0, 2.2)
        hands |= np.linalg.norm(p - w - t[:, None] * (k - w), axis=1) < 0.052
    if m == 'k':  # (his are broad, and what is pale about them is no cloth of his)
        hands |= (np.abs(p[:, 0]) > 0.25) & (y > 0.64) & (y < 0.93) & (luma(c) > 0.30)
    feet = y < 0.12
    sat = (c[:, 0] - c[:, 2]) / np.maximum(c[:, 0], 0.03)
    return (face | hands | feet) * ramp(0.20, 0.38, sat)


@lru_cache(maxsize=None)
def _skins():
    """The middle colour of each man's bare face."""
    out = {}
    for m in 'nk':
        P = pieces.whole(m)[0]
        P = P[(P[:, 1] > J[m]['head'][1] + 0.02) & (P[:, 2] > 0.03) & (P[:, 1] < pieces.SKULL[m] - 0.02)]
        c = pieces.made(m).colour(pieces.as_made(m, P))
        out[m] = np.median(c[_bare(m, P, c) > 0.8], 0)
    return out


def _hair(m, p, c):
    """How far each place is his beard or his brows: on his face or down his breast, and grey."""
    j, y = J[m], p[:, 1]
    over = y > j['neck'][1] + 0.02 + 0.5 * np.maximum(0.0, np.hypot(p[:, 0], p[:, 2]) - 0.10)
    return over * (1.0 - _bare(m, p, c))


def _nasht(p, c):
    """His wool and his beard let down from the paper's white; his skin as painted."""
    hair, bare = _hair('n', p, c), _bare('n', p, c)
    return c * (bare + (1.0 - bare) * (PALE['robe'] + (PALE['beard'] - PALE['robe']) * hair))[:, None]


def _kaman(p, c):
    """His skin and his robe brought to what they are."""
    bare = _bare('k', p, c)
    ours, his = _skins()['k'], _skins()['n']
    skin = c * (his / ours) ** SKIN
    hand = (np.abs(p[:, 0]) > 0.25) & (p[:, 1] < 0.95) & (p[:, 1] > 0.60)
    skin = skin * np.where(hand, np.where(p[:, 0] > 0.0, HANDS[1.0], HANDS[-1.0]), 1.0)[:, None]
    head = p[:, 1] > J['k']['neck'][1] + 0.02 + 0.5 * np.maximum(0.0, np.hypot(p[:, 0], p[:, 2]) - 0.10)
    cloth = page.toward(c, BROWN, ROBE[0]) * ROBE[1]
    c = np.where(head[:, None], c * (1.0 - (1.0 - PALE['beard']) * _hair('k', p, c))[:, None], cloth)
    return c + (skin - c) * bare[:, None]


@lru_cache(maxsize=None)
def _reds():
    """The middle red of the cap, and of its high back as generated."""
    P = pieces.whole('crown')[0]
    high = _on_high(P)
    cap, back_ = pieces.made('crown').colour(pieces.cap_place(P[~high])), pieces.made('panel').colour(pieces.panel_place(P[high]))
    red = lambda c: np.median(c[(c[:, 0] > 1.6 * c[:, 1]) & (luma(c) > 0.05)], 0)  # noqa: E731
    return red(cap), red(back_)


def _on_high(p):
    """Which places on the crown are the high back of the cap's, which the second take gave."""
    return (p[:, 2] < -0.080) & (pieces.field('panel', pieces.panel_place(p), 0.04) * 0.5 < pieces.field('crown', pieces.cap_place(p), 0.05) * float(pieces.SIZE.min()))


def crown(p):
    """The colour of places on the crown, in its own frame."""
    high = _on_high(p)
    cap = pieces.made('crown')
    c = _some(cap.colour, pieces.cap_place(p))
    if high.any():
        want, had = _reds()
        r = _some(pieces.made('panel').colour, pieces.panel_place(p[high]))
        c[high] = page.toward(r, want, RED) * (luma(want) / luma(had))
    white = ramp(0.42, 0.22, (c[:, 0] - c[:, 2]) / np.maximum(c[:, 0], 0.03))
    return c * (1.0 - (1.0 - PALE['linen']) * white)[:, None]


def paint(surf, kit, skin, mod, sk):
    of, level = whole.told(surf.lod['pos'], np.asarray(surf.lod['tris'], int))
    shells = whole.meshes(level)
    which = np.full(surf.mask.shape, -1)
    which[surf.mask] = of[np.asarray(surf.lod['tris'], int)[surf.tri[surf.mask], 0]]
    col = np.zeros(surf.pos.shape)
    for k in np.unique(which[surf.mask]):
        on, name = which == k, shells[k][0]
        p = back(name[0], surf.pos[on])
        if name.endswith('crown'):
            col[on] = crown(whole.crown_back(name[0], p))
        else:
            c = man(name[0], p)
            col[on] = _kaman(p, c) if name[0] == 'k' else _nasht(p, c)
    col = col * page.shade(surf, 0.80)
    return np.clip(col, 0, 1) * surf.mask[..., None], np.zeros(surf.mask.shape)
