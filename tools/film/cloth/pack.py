"""What was laid for a scene, made small (2026-12-27; tools/film_lay.mjs): where its elbows fall goes in as it is; of the cloth every stretch is told as its middle and as few shapes as it takes to be within a millimetre of all that
was laid (its principal components), and of each moment only how much of each shape there is in it. What the game reads: src/render/film/laid.ts.

    python3 -I tools/film/cloth/pack.py <folder of tools/film_lay.page.js's answers> <scene> <out.bin> [--keep]      (--keep: the cloth the file has of others stays in it)
"""

import base64
import json
import struct
import sys
from pathlib import Path

import numpy as np

UNIT = 2e-5  # metres
KEYS = 15  # moments a second that are kept
NEAR = (0.0012, 0.0003)  # metres: nearly all of it is within the one, and most within the other
FAR = {4e-5: (0.0035, 0.0009), 1.5e-4: (0.008, 0.0025)}  # ...and of a blanket, and of a curtain in the wind, by what they are told in
MOST = 48
FEW = {'who', 'net', 'from', 'count', 'pose', 'unit'}


def packed(k: np.ndarray, unit: float, near: tuple[float, float]) -> tuple[np.ndarray, np.ndarray, np.ndarray, np.ndarray]:
    middle = np.round(k.mean(axis=0) / unit) * unit
    off = k - middle
    u, s, v = np.linalg.svd(off, full_matrices=False)
    for parts in range(1, min(MOST, len(s)) + 1):
        shapes = v[:parts]
        big = np.abs(shapes).max(axis=1, keepdims=True)
        ints = np.round(shapes / big * 127).astype(np.int8)
        shares = u[:, :parts] * s[:parts] * big[:, 0] / 127
        most = np.maximum(np.abs(shares).max(axis=0), 1e-12)
        fine = np.round(shares / most * 32767).astype(np.int16)
        size = (most / 32767).astype(np.float32)
        err = np.abs((fine * size) @ ints.astype(np.float64) - off)
        if np.quantile(err, 0.999) < near[0] and np.sqrt((err**2).mean()) < near[1]:
            break
    return np.round(middle / unit).astype('<i2'), size.astype('<f4'), fine.astype('<i2'), ints


def read(path: Path) -> list[tuple[dict, list[bytes]]]:
    data = path.read_bytes()
    long = struct.unpack('<I', data[4:8])[0]
    at = 8 + long
    out = []
    for k in json.loads(data[8:at])['takes']:
        blocks = []
        for n in (k['long'] * 2, k['parts'] * 4, k['count'] * k['parts'] * 2, k['parts'] * k['long']):
            blocks.append(data[at:at + n])
            at += n + (-n & 3)
        out.append((k, blocks))
    return out


def main() -> None:
    raw, scene, out = Path(sys.argv[1]), sys.argv[2], Path(sys.argv[3])
    takes: list[tuple[dict, list[bytes]]] = []
    worst = 0.0
    for path in sorted(raw.glob(f'{scene}.*.json')):
        its = json.loads(path.read_text())
        assert its['unit'] == UNIT and its['rate'] == 2 * KEYS
        for k in its['takes']:
            unit = k.get('unit', UNIT)
            told = np.frombuffer(base64.b64decode(k['keys']), '<i2').reshape(k['count'], k['long']).astype(np.float64) * unit
            wide = np.concatenate([told[:1], told, told[-1:]])
            even = told if k.get('still') else ((wide[:-2] + 2 * wide[1:-1] + wide[2:]) / 4)[::2]  # (how it lies as they have breathed out and in: just those two)
            middle, size, shares, shapes = packed(even, unit, FAR.get(unit, NEAR))
            head = {**{n: v for n, v in k.items() if n in FEW}, 'count': len(even), 'long': k['long'], 'parts': len(size)}
            takes.append((head, [middle.tobytes(), size.tobytes(), shares.tobytes(), shapes.tobytes()]))
            laid = (shares * size.astype(np.float64)) @ shapes.astype(np.float64) + middle * unit
            worst = max(worst, float(np.abs(laid - even).max()))
    if '--keep' in sys.argv and out.exists():
        new = {(k['who'], k['net']) for k, _ in takes}
        takes = [t for t in read(out) if (t[0]['who'], t[0]['net']) not in new] + takes
    takes.sort(key=lambda t: (t[0]['who'], t[0]['net'], t[0]['from']))
    falls = json.loads((raw / f'{scene}.falls').read_text())
    head = json.dumps({'unit': UNIT, 'takes': [k for k, _ in takes], 'falls': falls}, separators=(',', ':')).encode()
    head += b' ' * (-len(head) & 3)
    out.write_bytes(b'LAID' + struct.pack('<I', len(head)) + head + b''.join(b + b'\0' * (-len(b) & 3) for _, its in takes for b in its))
    print(f'{scene}: {len(falls)} elbows, {len(takes)} stretches of cloth, {sum(k["parts"] for k, _ in takes)} shapes, {out.stat().st_size / 1024:.0f} KB, at worst {worst * 1000:.1f} mm off')


main()
