"""
Packs the plates of the realms (tools/realm_plates.mjs) for the menus: public/plates/<sign>.webp, 640 x 360, the darkest lifted a little
so a dungeon's stones still read at a hand's breadth beside its name (2026-12-23). Needs `pip install pillow numpy`.

    python3 -I tools/realm_plates.py <the pictures' folder> [public/plates]
"""

import sys
from pathlib import Path

import numpy as np
from PIL import Image

LEAST = 0.17  # the mean brightness a plate is lifted toward
MOST = 1.6    # and the most any is lifted by


def pack(source: Path, out: Path) -> int:
    im = Image.open(source).convert('RGB')
    a = np.asarray(im, np.float32) / 255
    mean = float((a @ np.array([0.2126, 0.7152, 0.0722], np.float32)).mean())
    k = min(MOST, max(1.0, LEAST / max(mean, 1e-3)))
    a = 1 - (1 - a) ** k  # what is dark rises, what is bright keeps its place under white
    target = out / f'{source.stem}.webp'
    Image.fromarray((a * 255 + 0.5).astype(np.uint8)).save(target, 'WEBP', quality=82, method=6)
    return target.stat().st_size


if __name__ == '__main__':
    folder, out = Path(sys.argv[1]), Path(sys.argv[2] if len(sys.argv) > 2 else 'public/plates')
    out.mkdir(parents=True, exist_ok=True)
    sizes = [pack(f, out) for f in sorted(folder.glob('*.png')) if '@' not in f.name]
    print(f'{len(sizes)} plates, {sum(sizes) / 1024:.0f} KB')
