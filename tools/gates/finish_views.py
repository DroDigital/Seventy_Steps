"""
The files the gates' veils show, out of what tools/gates/capture_views.mjs took (2026-12-24; docs/PORTALS.md).

    python3 -I tools/gates/finish_views.py <raw dir> [public/gates] [--sheet sheet.png] [id ...]     (needs pip install numpy pillow)

Of each raw picture: the colour brought to one light, so a dim realm's window shines as a bright one's does (its brightest thirtieth to WHITE, its dark lifted by
LIFT, its own hue a little deepened), what lay under the foot of the veil filled in from the ground above it; and below it, half as high, how far off everything is
(BACK over the distance: white at the veil, black the sky). One WebP each.
"""
import sys
from pathlib import Path

import numpy as np
from PIL import Image

WHITE, LIFT, DEEPEN, FULL, QUALITY = 0.86, 0.80, 1.18, 0.5, 84
TAME = {'yuggoth_gate': (0.5, 0.8)}  # a land whose colour at night is a paint pot's: the share of its hue kept, and of its light


def finish(path: Path) -> tuple[Image.Image, float]:
    raw = np.asarray(Image.open(path).convert('RGB')).astype(np.float32)
    tall = raw.shape[0] // 2
    colour = (raw[:tall] / 255) ** 2
    near = (raw[tall:, :, 0] * 256 + raw[tall:, :, 1]) / 65535
    # under the veil's foot nothing was drawn: the ground above it goes on down
    for x in range(near.shape[1]):
        empty = np.nonzero(near[:, x] > 0)[0]
        last = empty[-1] if len(empty) else tall - 1
        near[last + 1:, x] = 1
        colour[last + 1:, x] = colour[max(0, last - 1), x]
    top = np.percentile(colour.max(2), 97)
    light = np.clip(colour * (WHITE / max(top, 0.02)), 0, None)
    light = light / np.maximum(1, light.max(2, keepdims=True))  # what shines past white keeps its hue
    grey = light @ np.array([0.2126, 0.7152, 0.0722], np.float32)
    light = np.clip(grey[..., None] + (light - grey[..., None]) * DEEPEN, 0, 1) ** LIFT
    # no hue louder than its window can bear (Vermont's hills by night were a green like paint)
    most = light.max(2)
    full = (most - light.min(2)) / np.maximum(most, 1e-4)
    held = np.where(full > FULL, FULL + (1 - FULL) * 0.45 * (1 - np.exp(-(full - FULL) / (0.45 * (1 - FULL)))), full)
    light = most[..., None] - (most[..., None] - light) * (held / np.maximum(full, 1e-4))[..., None]
    hue, bright = TAME.get(path.stem, (1, 1))
    grey = light @ np.array([0.2126, 0.7152, 0.0722], np.float32)
    light = (grey[..., None] + (light - grey[..., None]) * hue) * bright
    depth = Image.fromarray((near * 255 + 0.5).astype(np.uint8)).resize((near.shape[1], tall // 2), Image.BOX)
    sheet = Image.new('RGB', (near.shape[1], tall + tall // 2))
    sheet.paste(Image.fromarray((light * 255 + 0.5).astype(np.uint8)), (0, 0))
    sheet.paste(depth.convert('RGB'), (0, tall))
    return sheet, float(top)


def main() -> None:
    args = [a for a in sys.argv[1:]]
    sheet_to = None
    if '--sheet' in args:
        i = args.index('--sheet')
        sheet_to = args[i + 1]
        del args[i:i + 2]
    raw, out = Path(args[0]), Path(args[1] if len(args) > 1 else 'public/gates')
    only = set(args[2:])
    out.mkdir(parents=True, exist_ok=True)
    done = []
    for path in sorted(raw.glob('*.png')):
        if only and path.stem not in only:
            continue
        sheet, top = finish(path)
        to = out / f'{path.stem}.webp'
        sheet.save(to, quality=QUALITY, method=6)
        print(f'{to}  {to.stat().st_size // 1024} KB  (its light as taken: {top:.2f})')
        done.append((path.stem, sheet))
    if sheet_to and done:
        w, h = 480, 320
        page = Image.new('RGB', (4 * w, -(-len(done) // 4) * h))
        for i, (_, s) in enumerate(done):
            page.paste(s.crop((0, 0, s.width, s.width * 2 // 3)).resize((w, h)), ((i % 4) * w, i // 4 * h))
        page.save(sheet_to)


main()
