"""The films' stuffs from real ones (2026-12-26, asked for: "every texture should have way more detail", "hyper-realistic"): surfaces from Poly Haven and ambientCG (CC0), each brought to the
two pictures a fine material wears (render/film/fine.ts): its colour, about the mean the sets' own tints are laid over, and its form: the slope of its surface along u and v as a share of
FINE_SLOPE, and how glossy it is there.

  python3 -I tools/film/scans.py <folder of downloads> [name ...]

The folder holds one folder a scan, by its maker's own name for it, with its maps in it, named as Poly Haven names them: Diffuse, nor_gl, Rough, AO and Displacement (2k). Who made each, and under what licence it
is here: public/film/LICENSE-materials.txt."""
import json
import os
import sys

import numpy as np
from PIL import Image

HERE = os.path.dirname(os.path.abspath(__file__))
OUT = os.path.join(HERE, '..', '..', 'public', 'film')
SLOPE = 0.7  # data/filmMatter.ts FINE_SLOPE

# what each stuff is of; `mean`: the colour its sets' tints are laid over; `gloss`: its mean, and how much of the scan's own unevenness is kept; `turn`: a quarter, so that a wood's grain runs along v
STUFFS = {
    'joinery': dict(of='walnut_veneer', mean=(.69, .61, .51), gloss=(.64, 1.2), size=2048, tone=1.5, slope=1.0),
    'planks': dict(of='wood_floor_worn', mean=(.60, .52, .44), gloss=(.45, 1.0), size=2048, turn=True, own=.45),
    'herringbone': dict(of='herringbone_parquet', mean=(.67, .58, .46), gloss=(.62, 1.0), size=2048, tone=1.25),
    'quarry': dict(of='floor_tiles_06', mean=(.64, .64, .61), gloss=(.56, 1.2), size=2048, own=.7),
    'glazed': dict(of='long_white_tiles', mean=(.76, .76, .73), gloss=(.78, 1.0), size=1024, own=.6, turn=True),
    'distemper': dict(of='painted_plaster_wall', mean=(.83, .81, .78), gloss=(.24, .4), size=1024, tone=1.5),
    'blanket': dict(of='poly_wool_herringbone', mean=(.60, .59, .57), gloss=(.09, .3), size=1024, deep=.35),
    'sheeting': dict(of='rough_linen', mean=(.85, .84, .81), gloss=(.12, .3), size=1024, own=.1, deep=.2, tone=1.3),
    'baize': dict(of='caban', mean=(.66, .655, .645), gloss=(.06, .3), size=1024, own=.1, deep=.35, tone=1.4),
    'plush': dict(of='quatrefoil_jacquard_fabric', mean=(.59, .58, .55), gloss=(.17, .5), size=1024, own=.1, deep=1.1, tone=1.4),
    'hide': dict(of='brown_leather', mean=(.70, .63, .55), gloss=(.53, 1.2), size=1024, own=.5, deep=.3, tone=1.2),
    'marble': dict(of='marble_01', mean=(.58, .567, .557), gloss=(.86, .8), size=1024, own=.5),
    'ashlar': dict(of='medieval_blocks_03', mean=(.61, .605, .58), gloss=(.18, .6), size=2048, own=.55),
    'flags': dict(of='monastery_stone_floor', mean=(.63, .625, .60), gloss=(.26, .8), size=2048, own=.55),
    'bricks': dict(of='red_brick_03', mean=(.60, .48, .43), gloss=(.15, .5), size=1024, own=.8),
    'tiles': dict(of='grey_roof_tiles_02', mean=(.45, .465, .50), gloss=(.39, .8), size=1024, own=.8),
    'crag': dict(of='rock_boulder_dry', mean=(.62, .615, .60), gloss=(.2, .8), size=2048, own=.5),
    'basalt': dict(of='seaside_rock', mean=(.50, .50, .51), gloss=(.42, 1.0), size=1024, own=.4, tone=1.4),
    # what two men's coats are of (render/film/woollen.ts): about a grey of a half, since a coat keeps the colour it was painted; `flat`: the share of its breadth over which no part of it is lighter
    # than another, or what is laid again and again shows; `plain`: how far a yarn of a loud colour goes to that of the others, and `loud`: how far off theirs it is where that begins, and where it is all of it
    'homespun': dict(of='dirty_carpet', mean=(.47, .47, .47), gloss=(.07, .2), size=1024, own=.7, tone=.8, flat=.03, plain=1, loud=(.05, .16)),
    'serge': dict(of='Fabric029', mean=(.47, .47, .47), gloss=(.09, .3), size=1024, own=.6, tone=.62, flat=.16, plain=.5, loud=(.12, .37)),
}


def picture(folder, name):
    for end in ('jpg', 'png'):
        f = os.path.join(folder, f'{name}.{end}')
        if os.path.exists(f):
            return np.asarray(Image.open(f).convert('RGB'), np.float32) / 255
    return None


def sized(a, n):
    out = [np.asarray(Image.fromarray(a[..., k].astype(np.float32), 'F').resize((n, n), Image.LANCZOS)) for k in range(a.shape[2])]
    return np.stack(out, 2)


def saved(a, file):
    Image.fromarray((np.clip(a, 0, 1) * 255 + .5).astype(np.uint8)).save(file, quality=88, subsampling=0, optimize=True)
    print(os.path.basename(file), a.shape[:2], os.path.getsize(file) // 1024, 'KB')


def spread(a, share):
    """`a`, which meets itself at its edges, softened over so much of its breadth."""
    ways = [np.exp(-2 * (np.pi * share * np.fft.fftfreq(n) * n) ** 2) for n in a.shape[:2]]
    return np.real(np.fft.ifft2(np.fft.fft2(a, axes=(0, 1)) * (ways[0][:, None] * ways[1][None])[..., None], axes=(0, 1))).astype(np.float32)


def make(folder, name):
    s = STUFFS[name]
    d = os.path.join(folder, s['of'])
    colour, normal, rough = (picture(d, k) for k in ('Diffuse', 'nor_gl', 'Rough'))
    shut, high = picture(d, 'AO'), picture(d, 'Displacement')
    way = normal * 2 - 1
    up = np.maximum(way[..., 2], .2)
    slope = np.stack([-way[..., 0] / up, way[..., 1] / up], 2) * s.get('slope', 1)  # (its first row is v 0, and v goes down the picture)
    rough = rough[..., :1]
    # its colour: as much of its own hue as it is to keep, about the mean the tints are laid over
    if 'plain' in s:
        mean = colour.mean((0, 1))
        own = colour / np.maximum(colour.mean(2, keepdims=True), 1e-3)
        off = np.abs(own - mean / mean.mean()).max(2, keepdims=True)
        loud = np.clip((off - s['loud'][0]) / (s['loud'][1] - s['loud'][0]), 0, 1) * s['plain']
        colour = colour * (1 - loud) + colour.mean(2, keepdims=True) * mean / mean.mean() * loud
    if 'flat' in s:
        colour = colour / np.maximum(spread(colour.mean(2, keepdims=True), s['flat']), 1e-3)
    grey = (colour @ np.array([.2126, .7152, .0722], np.float32))[..., None]
    even = grey / grey.mean()
    hued = colour / colour.mean((0, 1))
    tone = even * (hued / np.maximum(hued.mean(2, keepdims=True), 1e-3)) ** s.get('own', 1)
    tone = np.maximum(tone, 1e-3) ** s.get('tone', 1)
    if shut is not None:
        tone = tone * (1 - .6 * (1 - shut[..., :1]))
    if high is not None and 'deep' in s:
        h = high[..., :1]
        tone = tone * (1 + s['deep'] * np.clip((h - h.mean()) / max(4 * h.std(), 1e-3), -1, 1))
    tone = tone / tone.mean((0, 1)) * np.array(s['mean'], np.float32)
    mean, keeps = s['gloss']
    gloss = mean + keeps * (rough.mean() - rough)
    if s.get('turn'):
        tone, gloss, slope = np.rot90(tone), np.rot90(gloss), np.rot90(slope)
        slope = np.stack([slope[..., 1], -slope[..., 0]], 2)
    n = s['size']
    tone, slope, gloss = sized(tone, n), sized(slope, n), sized(gloss, n)
    saved(tone, os.path.join(OUT, f'{name}.jpg'))
    saved(np.concatenate([slope / (2 * SLOPE) + .502, gloss], 2), os.path.join(OUT, f'{name}.form.jpg'))


if __name__ == '__main__':
    at = sys.argv[1]
    for n in sys.argv[2:] or STUFFS:
        make(at, n)
