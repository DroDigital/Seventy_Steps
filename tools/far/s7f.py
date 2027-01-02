"""
The container a far body ships in (docs/HORIZON.md): `S7FB`, a version, the meta's length, the meta as JSON, then one deflated blob. Positions
are sixteen bits across the body's box, a fourth the light that reaches the hollow it lies in; a normal and how far it is covered (snow, moss,
weed) are a byte each; so are what it is made of, how its patch is tinted, its windows and their seed; a jointed body has two bones to a
vertex, and one that wears its own picture (studio_sculpt.py) two of sixteen bits across it, a `.webp` beside it (its own, or that of the body `wears` names). All are laid out plane by plane as differences, which deflate well. The game's reader is src/render/far/farFormat.ts: keep the two in step.
"""

from __future__ import annotations

import json
import struct
import zlib

import numpy as np

MAGIC = b'S7FB'
VERSION = 1


def _planes(a: np.ndarray, bits: int) -> bytes:
    """`a` (n, k), as differences down each column, low bytes and then high."""
    kind = {8: np.uint8, 16: np.uint16, 32: np.uint32}[bits]
    v = a.astype(np.int64) & ((1 << bits) - 1)
    d = np.diff(v, axis=0, prepend=np.zeros((1, v.shape[1]), np.int64)) & ((1 << bits) - 1)
    d = d.astype(kind)
    out = []
    for k in range(d.shape[1]):
        col = d[:, k]
        for b in range(bits // 8):
            out.append(((col >> (8 * b)) & 0xFF).astype(np.uint8).tobytes())
    return b''.join(out)


def write(path: str, mesh, meta: dict) -> int:
    """Writes `mesh` (mesh.Mesh) to `path`; `meta` is what else the game is to know (its bones, its lamps, its eyes). Returns its bytes."""
    m = mesh.ordered()
    lo, hi = m.pos.min(0), m.pos.max(0)
    size = np.maximum(hi - lo, 1e-3)
    q = np.clip(np.round((m.pos - lo) / size * 65535), 0, 65535).astype(np.int64)
    ao = np.clip(np.round(m.ao * 65535), 0, 65535).astype(np.int64)
    pos = np.concatenate([q, ao[:, None]], 1)
    n = np.where(np.linalg.norm(m.nrm, axis=1, keepdims=True) < 0.5, [0.0, 1.0, 0.0], m.nrm)  # (a corner of nothing but slivers has no normal of its own)
    n = n / np.linalg.norm(n, axis=1, keepdims=True)
    nrm = np.concatenate([np.clip(np.round(n * 127), -127, 127), np.clip(np.round(m.cover * 127), 0, 127)[:, None]], 1).astype(np.int64)
    mat = np.clip(np.round(m.mat), 0, 255).astype(np.int64)
    tri = m.tri.astype(np.int64)
    zig = np.diff(tri.ravel(), prepend=0)
    zig = np.where(zig >= 0, zig * 2, -zig * 2 - 1)[:, None]
    parts = [_planes(pos, 16), _planes(nrm, 8), _planes(mat, 8)]
    if m.bone is not None:
        parts.append(_planes(m.bone.astype(np.int64), 8))
    if m.uv is not None:
        parts.append(_planes(np.clip(np.round(m.uv * 65535), 0, 65535).astype(np.int64), 16))
    # (the index is a difference already: only split into planes)
    parts.extend(((zig[:, 0] >> (8 * b)) & 0xFF).astype(np.uint8).tobytes() for b in range(4))
    raw = b''.join(parts)
    c = zlib.compressobj(9, zlib.DEFLATED, -15)
    blob = c.compress(raw) + c.flush()
    head = {**meta, 'verts': len(m.pos), 'tris': len(tri), 'box': [round(float(v), 3) for v in (*lo, *hi)], 'jointed': m.bone is not None, **({'painted': True} if m.uv is not None else {}), 'raw': len(raw)}
    js = json.dumps(head, separators=(',', ':')).encode()
    with open(path, 'wb') as f:
        f.write(MAGIC + struct.pack('<II', VERSION, len(js)) + js + blob)
    return 12 + len(js) + len(blob)
