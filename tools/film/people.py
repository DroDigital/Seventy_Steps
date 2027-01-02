"""
What the pages of the films' people lack for a near lens (2026-12-27, asked for: "retexture every character a little to match the quality", "every texture should have way more detail and sharpness"): a
person's page is 512 texels wide, 1024 the investigator's, and a face on it no more than eighty. It is made finer by Real-ESRGAN (tools/film/upscale.py), and what comes out is kept as what it
differs by from the page as a shader reads it, mid grey where it does not: so it lies on whatever their page has become since (a nightshirt, combed hair: src/render/film/redress.ts), and it
changes no colour that is broader than a finger, for that would make other people of them. The game lays it on in src/render/shaders/playerShade.ts (`FIGURE_FINE`).

The page it starts from is theirs with the colours it had before it was brought down to so few (2027-01-02: tools/film/tones.py, which is run first): of the other the network drew every border anew.

    python3 tools/film/people.py <weights.pth> [--keep 0.2] [--sheet <folder>] [who ...]        (needs torch, numpy, scipy, Pillow; a page takes a minute or two)

`--keep`: the share of the page as it was in the fine one; `--sheet`: also the fine page itself, to be looked at.
Peaslee's hair and Dr. Armitage's beard are drawn on what this leaves of their pages: after it, tools/film/combed.py for each of the two.
"""

import argparse
import importlib.util
import os
import sys
import time

import numpy as np
import torch
from PIL import Image, ImageDraw
from scipy import ndimage

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.join(HERE, '..', '..')
SIZES = {'peaslee': 2048, 'willett': 2048, 'gilman': 2048, 'investigator': 2048}  # who the lens comes near; the others are half as fine
OTHERS = ['carter', 'curtis', 'dyer', 'morgan', 'wilmarth', 'zamacona']
KEEP = {'investigator': 0.45}  # (he is to stay as he is: his page is only cleaned and made a little sharper)
BROAD = 5  # texels of their own page: nothing that lies broader than this is changed
EDGE = 3  # ...and so far past an edge of a piece its colours go on


def module(name, path):
    spec = importlib.util.spec_from_file_location(name, path)
    its = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(its)
    return its


s7m = module('s7m', os.path.join(ROOT, 'tools/creatures/s7m.py'))
upscale = module('upscale', os.path.join(HERE, 'upscale.py'))
tones = module('tones', os.path.join(HERE, 'tones.py'))


def page(who):
    """Their page, 0 to 1, and where on it their skin and clothes lie."""
    meta, blob = s7m.unpack(open(os.path.join(ROOT, 'public/people', f'{who}.s7m'), 'rb').read())
    b, p = bytes(blob), meta['pages'][0]
    size = p['size']
    rgb = tones.read(os.path.join(ROOT, 'public/film/people', f'{who}.tones.bin'))  # (its first row is the page's foot, as a shader has it)
    mask = Image.new('L', (size * 2, size * 2))
    pen = ImageDraw.Draw(mask)
    l = meta['lods'][0]
    uv = np.frombuffer(b, '<u2', l['verts'] * 2, l['uv']).reshape(-1, 2) / 65535 * size * 2
    for t in np.frombuffer(b, '<u2', l['tris'] * 3, l['idx']).reshape(-1, 3):
        pen.polygon([tuple(uv[i]) for i in t], fill=255, outline=255)
    held = np.asarray(mask.resize((size, size), Image.BOX)) > 0
    return rgb, ndimage.binary_dilation(held, iterations=1)


def read_smoothly(rgb, times):
    """The page at so many times its size, as a shader reads it between its texels."""
    x = torch.from_numpy(rgb.transpose(2, 0, 1)[None])
    return torch.nn.functional.interpolate(x, scale_factor=times, mode='bilinear', align_corners=False)[0].numpy().transpose(1, 2, 0)


def main():
    ask = argparse.ArgumentParser()
    ask.add_argument('weights')
    ask.add_argument('who', nargs='*')
    ask.add_argument('--keep', type=float, default=0.2)
    ask.add_argument('--sheet')
    a = ask.parse_args()
    net = upscale.network(a.weights)
    out = os.path.join(ROOT, 'public/film/people')
    os.makedirs(out, exist_ok=True)
    for who in a.who or [*SIZES, *OTHERS]:
        began = time.time()
        rgb, held = page(who)
        near = ndimage.distance_transform_edt(~held, return_distances=False, return_indices=True)
        full = rgb[near[0], near[1]]  # (no black beside a cheek, or the network draws a line there)
        fine = upscale.finer(net, full)
        size = SIZES.get(who, 1024)
        if fine.shape[0] != size:
            fine = np.stack([np.asarray(Image.fromarray(fine[..., k]).resize((size, size), Image.LANCZOS)) for k in range(3)], 2)
        was = np.stack([np.asarray(Image.fromarray(full[..., k]).resize((size, size), Image.LANCZOS)) for k in range(3)], 2)
        keep = KEEP.get(who, a.keep)
        fine = fine * (1 - keep) + was * keep
        times = size // rgb.shape[0]
        off = fine - read_smoothly(full, times)
        inside = np.repeat(np.repeat(ndimage.binary_dilation(held, iterations=EDGE), times, 0), times, 1).astype(np.float32)
        soft = [ndimage.gaussian_filter(x, BROAD * times, truncate=2.5) for x in (inside, *(off[..., k] * inside for k in range(3)))]
        off -= np.stack(soft[1:], 2) / np.maximum(soft[0], 1e-3)[..., None]
        off *= inside[..., None]
        told = np.clip(np.round(off * 255) + 128, 0, 255).astype(np.uint8)
        path = os.path.join(out, f'{who}.jpg')
        Image.fromarray(told).save(path, quality=90, subsampling=0, optimize=True)
        if a.sheet:
            os.makedirs(a.sheet, exist_ok=True)
            Image.fromarray((np.clip(read_smoothly(full, times) + (told.astype(np.float32) - 128) / 255, 0, 1) * 255).astype(np.uint8)).save(os.path.join(a.sheet, f'{who}.png'))
        print(f'{who}: {size} x {size}, {os.path.getsize(path) / 1024:.0f} KB, {np.abs(off[inside > 0]).mean() * 255:.1f} of 255 in the mean, {time.time() - began:.0f} s', flush=True)


if __name__ == '__main__':
    sys.exit(main())
