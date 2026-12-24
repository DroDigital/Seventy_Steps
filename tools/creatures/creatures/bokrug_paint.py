"""
Bokrug's two pages (docs/creature_models/bokrug.md): what Tripo AI painted on the body, the fin and the weed, found again on the joined mesh, shell by
shell.

    base    the idol: "a sea-green stone idol chiselled in the likeness of Bokrug, the great water-lizard", "an exceedingly ancient idol
            coated with seaweed". The textures as they were made (tripo_page.py; the author, 2026-12-24): the weathered stone of the hide, its
            warts, its creases and the bands of its belly, the pale worn spines of the fin. The light painted in is evened (one side of the back
            came pale and the other dark, the muzzle nearly white), body and fin are brought to one brightness, and the blue in the grey goes
            two thirds of the way to the tale's sea green. Laid over it: the marks of the tool, faint; a few dark cracks; the lake's slime on what faces up
            and in every hollow. The eyes are blank as a statue's, and what is within the jaws is stone too
    woken   the god: the same drawing wet and full, kept as light and dark, a back near black, sea-green flanks blotched as a newt's are, the throat
            and the belly pale and banded; the web of the fin a thin yellow-green between dark spines, rust along its edge; the mouth raw; and the
            eyes open, a dull green gold with a slit in it. Nothing on him is lit: the lights are the doom's, under the water

The weed is one on both, its own dark olive and brown. The page turns from the one to the other as he wakes (bokrug.py `TURN`), from the jaws back.
"""

from __future__ import annotations

import numpy as np

import bokrug_body as made
import bokrug_fin as fin
import bokrug_skin as skin
import bokrug_weed as weed
import tripo_colours as colours
import tripo_page as page
import tripo_paint as tp

smooth = made.smooth


def _c(rgb):
    return np.array([rgb >> 16 & 255, rgb >> 8 & 255, rgb & 255]) / 255


STONE = _c(0x4e6c59)  # the sea green the idol's stone goes toward
GREEN = 0.65  # how far
IDOL, WEEDY = 0.29, 0.15  # the middle brightness of the stone and of the weed
WORN = _c(0x6c8671)  # where it is rubbed pale: its warts, its edges (no paler, nor PALE: by the investigator's lantern a paler skin burnt white, as Hypnos's did)
SLIME = _c(0x39452a)  # the lake's own green-brown film
CRACK = _c(0x1f2a24)
BACK = _c(0x1c332c)  # the living hide: along the back, nearly black
FLANK = _c(0x3d6a52)  # sea-green
LIMB = _c(0x35594a)
PALE = _c(0x6d7251)  # the throat's and the belly's sickly pale
BLOT = _c(0x15241f)
WART = _c(0x708a67)
RAW = _c(0x7a2a2c)  # the mouth's inside
GUM = _c(0x4a2a30)
TOOTH = _c(0xb9ad84)
WEB = _c(0x76853e)
WEBROOT = _c(0x31533e)
RUST = _c(0x84502a)
SPINE = _c(0x2a3a2a)
HORN = _c(0x8f8a66)
EYE = _c(0x7c9040)  # woken: a dull green gold
EYERIM = _c(0x3a3f1e)
SLIT = _c(0x0c0f0b)


def shells(surf, sk):
    """Which of bokrug_body.PARTS each texel is of (-1: none)."""
    lod = surf.lod
    of = skin.shells(lod['pos'], lod['tris'])
    first = of[lod['tris'][:, 0]]
    return np.where(surf.mask, first[np.maximum(surf.tri, 0)], -1)


def _over(col, on, share):
    return col + (on - col) * np.clip(share, 0.0, 1.0)[:, None]


def _evened(p, lum, share=0.8, near=0.30):
    """Tripo's light and dark told against what lies round about: its drawing kept, and the light it painted into the whole (one side of the
    back pale and the other dark, the muzzle's and the tail's flats nearly white) taken out by `share`."""
    from scipy.spatial import cKDTree
    key, cell = np.unique(np.floor(p / 0.12).astype(int), axis=0, return_inverse=True)
    cell = cell.reshape(-1)
    count = np.bincount(cell)
    tree = cKDTree(np.stack([np.bincount(cell, p[:, k]) for k in range(3)], 1) / count[:, None])
    log = np.log(np.maximum(lum, 0.02))
    mean = np.bincount(cell, log) / count
    far, at = tree.query(p, k=min(24, len(count)), workers=-1)
    w = np.exp(-0.5 * (far / near) ** 2) * count[at]
    about = (w * mean[at]).sum(1) / w.sum(1)
    tone = np.exp(log - share * about - (1.0 - share) * np.median(log))
    return np.where(tone > 1.0, 1.0 + 0.7 * (1.0 - np.exp(-(tone - 1.0) / 0.7)), np.maximum(tone, 0.12))


def _ridges(v, wide):
    """A thin line wherever a smooth field passes its middle."""
    return smooth(wide, 0.0, np.abs(v - 0.5))


class Hide:
    """The body's texels, and what is told of each from where it lies and from Tripo's own colours."""

    def __init__(self, surf, kit, m):
        p, n = surf.pos[m], surf.nrm[m]
        raw = made.made().colour(p)
        lum = tp.luma(raw)
        self.p, self.n, self.raw, self.ao = p, n, raw, surf.ao[m]
        x, y, z = np.abs(p[:, 0]), p[:, 1], p[:, 2]
        self.tone = _evened(p, lum)
        cut = np.linalg.norm(p - np.array(made.at(0.0, 0.163, 0.366)), axis=1)  # (where the wisp under his chin was cut away)
        self.cut = 0.8 * smooth(0.55, 0.25, cut)
        self.tone += (1.0 - self.tone) * self.cut
        warm = raw[:, 0] - raw[:, 2]
        trunk = smooth(-2.6, -1.9, z) * smooth(1.30, 1.05, x)
        self.belly = smooth(0.005, 0.07, warm) * trunk * smooth(2.2, 1.7, y) * smooth(0.35, -0.10, n[:, 1])
        self.belly = np.maximum(self.belly, 0.9 * smooth(-0.35, -0.80, n[:, 1]) * trunk * smooth(1.9, 1.4, y))
        self.head = smooth(2.0, 2.5, z) * smooth(1.2, 1.6, y)
        self.up = smooth(-0.15, 0.75, n[:, 1])
        self.mouth, self.teeth = _mouth(p, n, raw, lum, self.ao)
        self.noise = {k: kit.noise(s, seed=q, octaves=o)[m] for k, (s, q, o) in
                      {'broad': (0.55, 3, 3), 'mottle': (1.5, 11, 3), 'fine': (7.0, 23, 2), 'crack': (0.62, 47, 3)}.items()}
        self.facets = [f[m] for f in kit.cells(1.15, seed=5)]
        self.spots = [f[m] for f in kit.cells(1.7, seed=9)]
        self.small = [f[m] for f in kit.cells(4.2, seed=13)]


def _mouth(p, n, raw, lum, ao):
    """How much each texel is the inside of the mouth, and how much a tooth: by Tripo's own reds and ivories, between the lips."""
    x, y, z = np.abs(p[:, 0]), p[:, 1], p[:, 2]
    a = np.degrees(np.arctan2(y - skin.HINGE[0], z - skin.HINGE[1]))
    between = smooth(2.25, 2.55, z) * smooth(-34.0, -26.0, a) * smooth(14.0, 8.0, a) * smooth(0.95, 0.80, x)
    red = raw[:, 0] - 0.5 * (raw[:, 1] + raw[:, 2])
    within = between * np.maximum(smooth(0.02, 0.07, red) * smooth(0.45, 0.30, lum), smooth(0.68, 0.58, ao) * smooth(0.30, 0.16, lum))
    pale = between * smooth(0.40, 0.52, lum) * smooth(0.03, 0.10, raw[:, 0] - raw[:, 2]) * (z > 2.7)
    return within, pale


def _ball(p):
    """How much each texel is an eyeball's, the way it faces from the ball's middle, and how much it is the socket's about it."""
    share, rim, way = np.zeros(len(p)), np.zeros(len(p)), np.zeros((len(p), 3))
    big = made.BALL * made.SIZE
    for m in (1.0, -1.0):
        d = p * [m, 1.0, 1.0] - np.array(made.at(*made.EYE))
        r = np.linalg.norm(d, axis=1)
        on = smooth(big * 1.10, big * 1.02, r)
        share = np.maximum(share, on)
        rim = np.maximum(rim, smooth(big * 1.75, big * 1.15, r) * (1.0 - on))
        way = np.where((on > 0.0)[:, None], d / np.maximum(r, 1e-6)[:, None], way)
    return share, rim, way


def _tooled(h):
    """The marks of the tool: close strokes side by side, each patch of the stone cut its own way."""
    turn = 2.0 * np.pi * h.facets[1]
    e = np.stack([0.55 * np.cos(turn), np.sin(turn), np.cos(turn + 1.3)], 1)
    e /= np.linalg.norm(e, axis=1, keepdims=True)
    stroke = np.einsum('ij,ij->i', h.p, e) / 0.11 + 0.9 * h.noise['fine']
    saw = stroke - np.floor(stroke)
    return (saw - 0.5) * smooth(0.95, 0.55, h.facets[0])


def _stone(p, n, raw, warm=0.0):
    """A shell's own colours as the idol's stone: evened, held, and gone to the tale's sea green (`warm`: what is spared of that)."""
    even = colours.evened((p, n, raw), 0.35, 0.7)
    col = colours.held(even * IDOL / float(np.median(tp.luma(even))), 1.35 * IDOL, 1.75 * IDOL)
    return page.toward(col, STONE, GREEN * (1.0 - np.asarray(warm) * np.ones(len(p))))


def _idol(h):
    col = _stone(h.p, h.n, _over(h.raw, np.median(h.raw, axis=0), h.cut), 0.4 * h.belly)
    tone = tp.luma(col) / IDOL
    col = col * (1.0 + 0.16 * _tooled(h) * (1.0 - 0.65 * h.belly))[:, None]
    crack = _ridges(h.noise['crack'], 0.0085) * smooth(0.60, 0.46, h.noise['broad'])
    col = _over(col, CRACK, 0.65 * crack)
    film = h.up * smooth(0.42, 0.66, h.noise['mottle']) * (1.0 - 0.5 * h.head)
    pits = smooth(0.86, 0.62, h.ao) + 0.7 * smooth(0.62, 0.30, tone)
    tide = smooth(0.75, 0.20, h.p[:, 1] + 0.35 * (h.noise['mottle'] - 0.5))
    col = _over(col, SLIME * (0.65 + 0.6 * h.noise['fine'])[:, None], np.clip(0.45 * film + 0.45 * pits + 0.35 * tide, 0.0, 0.75))
    col = _over(col, STONE * 0.42, 0.85 * h.mouth)
    col = _over(col, WORN * 0.85, 0.7 * h.teeth)
    ball, rim, way = _ball(h.p)
    col = _over(col, CRACK * 1.3, 0.55 * rim)
    return _over(col, WORN * (0.74 + 0.20 * way[:, 1])[:, None], ball)


def _god(h):
    x, y, z = np.abs(h.p[:, 0]), h.p[:, 1], h.p[:, 2]
    tone = h.tone ** 0.95
    limb = np.maximum(smooth(1.05, 1.45, x), smooth(0.9, 0.5, y) * smooth(0.75, 1.0, x))
    dark = np.clip(1.10 * smooth(0.10, 0.85, h.n[:, 1]) * smooth(1.6, 2.5, y) + 0.55 * smooth(-2.4, -4.4, z) * smooth(1.35, 1.8, y), 0.0, 1.0)
    dark = np.clip(dark + 0.55 * (h.noise['broad'] - 0.5), 0.0, 1.0) * (1.0 - 0.35 * h.head)
    hue = _over(np.broadcast_to(FLANK, h.p.shape), LIMB, limb)
    hue = _over(hue, BACK, 0.90 * dark)
    # the blotches: great ones down the flanks and the tail, bars across the limbs, small ones where the green meets the pale
    great = smooth(0.52, 0.40, h.spots[0] + 0.30 * (h.noise['mottle'] - 0.5)) * (h.spots[1] > 0.35)
    hue = _over(hue, BLOT, 0.80 * great * (1.0 - h.belly) * (1.0 - 0.5 * h.head))
    border = h.belly * (1.0 - h.belly) * 4.0
    pale = PALE * (0.86 + 0.30 * h.noise['mottle'])[:, None]
    pale = _over(pale, _c(0x836338), 0.40 * smooth(0.52, 0.72, h.noise['broad']))  # (a newt's belly, some of it yellow as clay)
    hue = _over(hue, pale, h.belly)
    dots = smooth(0.46, 0.34, h.small[0]) * (h.small[1] > 0.45)
    hue = _over(hue, BLOT, 0.70 * dots * np.maximum(border, 0.35 * h.belly))
    col = hue * tone[:, None]
    col = _over(col, WART * np.minimum(tone, 1.4)[:, None], 0.60 * smooth(1.22, 1.52, h.tone) * (1.0 - h.belly))
    col = _over(col, BLOT * 0.8, 0.55 * smooth(0.55, 0.22, h.tone))
    claw = smooth(0.30, 0.42, h.raw.min(1)) * smooth(0.45, 0.25, y) * smooth(1.2, 1.4, x)
    col = _over(col, HORN * np.clip(tone, 0.6, 1.3)[:, None], 0.85 * claw)
    flesh = RAW * np.clip(0.45 + 0.75 * h.tone, 0.4, 1.35)[:, None]
    flesh = _over(flesh, GUM, smooth(3.0, 3.6, z) * 0.6)
    col = _over(col, flesh, 0.95 * h.mouth)
    col = _over(col, TOOTH * np.clip(h.tone, 0.5, 1.15)[:, None], 0.92 * h.teeth)
    lips = smooth(0.30, 0.10, np.abs(y - skin.HINGE[0] + 0.12 * (z - skin.HINGE[1]))) * smooth(2.6, 3.0, z) * (1.0 - h.mouth) * (1.0 - h.teeth)
    col = _over(col, col * [1.18, 0.98, 0.92], 0.6 * lips)
    ball, rim, way = _ball(h.p)
    col = _over(col, BLOT, 0.75 * rim)
    look = np.array([0.80, 0.10, 0.59])
    look /= np.linalg.norm(look)
    side = np.cross([0.0, 1.0, 0.0], look)
    side /= np.linalg.norm(side)
    over = np.cross(look, side)
    a, b, c = way @ side, way @ over, way @ look
    iris = EYE * (0.72 + 0.55 * h.noise['fine'] * smooth(0.95, 0.45, c))[:, None]
    iris = _over(iris, EYERIM, smooth(0.62, 0.20, c))
    slit = smooth(0.155, 0.105, np.abs(a) + 0.16 * b * b) * smooth(0.80, 0.70, np.abs(b)) * (c > 0.0)
    iris = _over(iris, SLIT, slit)
    iris = _over(iris, _c(0xcfd3b8), 0.75 * smooth(0.955, 0.975, way @ (np.array([0.62, 0.52, 0.59]) / np.linalg.norm([0.62, 0.52, 0.59]))))  # (wet)
    return _over(col, iris, ball)


def _fin(surf, kit, m, woken):
    p = surf.pos[m]
    raw = fin.made().colour(p)
    lum = tp.luma(raw)
    tone = np.clip(lum / max(float(np.median(lum)), 1e-3), 0.35, 1.8)
    x = (p[:, 2] - fin.FRONT) / fin.LONG
    tall = np.interp(x, [s[0][1] for s in fin.AS_MADE][::-1], fin.TIPS[::-1])
    up = np.clip((p[:, 1] - fin.back(p[:, 2])) / np.maximum(tall, 0.3), 0.0, 1.1)
    off = np.min([np.abs(x - fin._at(i, up)) for i in range(len(fin.AS_MADE))], 0) * fin.LONG
    spine = np.maximum(smooth(0.13, 0.07, off), smooth(0.045, 0.075, np.abs(p[:, 0])))
    fine, broad = kit.noise(6.0, seed=61, octaves=3)[m], kit.noise(1.1, seed=67, octaves=2)[m]
    if not woken:
        col = _stone(p, surf.nrm[m], raw)
        slime = smooth(0.45, 0.70, broad) * 0.40 + 0.30 * (1.0 - spine) * smooth(0.5, 0.1, up)
        return _over(col, SLIME * (0.7 + 0.6 * fine)[:, None], slime)
    web = _over(np.broadcast_to(WEBROOT, p.shape), WEB, smooth(0.12, 0.60, up))
    ribs = _ridges(kit.noise(2.6, seed=71, octaves=2)[m], 0.035)  # (the veins in it)
    web = _over(web, BLOT, 0.55 * ribs)
    web = _over(web, BLOT, 0.70 * smooth(0.60, 0.70, broad) * smooth(0.9, 0.5, up))
    web = _over(web, RUST, 0.85 * smooth(0.58, 0.80, up + 0.14 * (fine - 0.5)))
    col = web * (0.70 + 0.45 * tone)[:, None]
    bone = _over(np.broadcast_to(SPINE, p.shape), HORN, smooth(0.70, 1.0, up))
    return _over(col, bone * np.clip(tone, 0.6, 1.4)[:, None], spine)


def _weed(surf, m, name):
    """A frond as it was generated, its rib and its streaks, no two of one brightness."""
    p = surf.pos[m]
    raw = weed.colour(name, p)
    middle = WEEDY * (0.88 + 0.28 * np.sin(1.7 * list(weed.STRANDS).index(name)) ** 2)
    col = raw * middle / max(float(np.median(tp.luma(raw))), 0.02)
    return page.toward(colours.held(col, 1.4 * middle, 2.2 * middle), SLIME, 0.35)


def paint(surf, kit, skin_name, mod, sk):
    of = shells(surf, sk)
    woken = skin_name == 'woken'
    col = np.zeros(surf.pos.shape)
    for i, name in enumerate(made.PARTS):
        m = of == i
        if not m.any():
            continue
        if name == 'body':
            h = Hide(surf, kit, m)
            col[m] = _god(h) if woken else _idol(h)
        elif name == 'fin':
            col[m] = _fin(surf, kit, m, woken)
        else:
            col[m] = _weed(surf, m, name)
    col *= (0.76 + 0.26 * surf.ao)[..., None]
    return np.clip(col, 0, 1) * surf.mask[..., None], np.zeros(surf.mask.shape)
