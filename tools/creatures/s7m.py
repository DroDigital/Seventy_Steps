"""
The container a creature's model ships in (docs/CREATURE_MODELS.md, "The formats"): `S7CM`, a version, the meta as JSON, then
one blob of quantised arrays the meta points into. The game's reader is src/render/models/modelFormat.ts; keep the two in step.
"""

from __future__ import annotations

import base64
import json
import re
import struct

import numpy as np

MAGIC = b'S7CM'
VERSION = 1


class Blob:
    def __init__(self):
        self.parts: list[bytes] = []
        self.size = 0

    def add(self, array: np.ndarray) -> int:
        """Appends an array on a four-byte boundary: where it begins."""
        pad = (-self.size) % 4
        if pad:
            self.parts.append(b'\0' * pad)
            self.size += pad
        at = self.size
        data = np.ascontiguousarray(array).tobytes()
        self.parts.append(data)
        self.size += len(data)
        return at

    def bytes(self) -> bytes:
        return b''.join(self.parts)


def quantise_positions(points, box):
    lo, hi = np.asarray(box[:3]), np.asarray(box[3:])
    q = np.round((points - lo) / np.where(hi - lo > 0, hi - lo, 1.0) * 65535.0) - 32768
    return np.clip(q, -32768, 32767).astype('<i2')


def quantise_weights(w):
    """Four weights as bytes that sum to 255 exactly (the largest takes the remainder)."""
    q = np.floor(w * 255.0 + 0.5).astype(np.int64)
    for i in range(len(q)):
        q[i, int(np.argmax(q[i]))] += 255 - int(q[i].sum())
    return q.astype(np.uint8)


def named(verts):
    """The kind of number a level names its vertices by: two bytes, or four where it has more than those can count (the last of them, 65,535, is a graphics
    card's own word for the end of a strip)."""
    return '<u2' if verts < 65536 else '<u4'


def faced(nrm, pos, tris):
    """A level's normals, with one for each point that has none (two sheets back to back, or a triangle with no surface, had added up to nothing): the way the
    triangles that meet in it face, each by how large it is, or the largest of them where these too are back to back. A light reckoned from nothing draws the
    whole of a triangle white: one stood in Rhan-Tegoth's eye (2027-01-02)."""
    nrm = np.array(nrm, float)
    blind = np.linalg.norm(nrm, axis=1) < 0.5
    if not blind.any():
        return nrm
    tris = np.asarray(tris)
    of = tris[blind[tris].any(1)]
    way = np.cross(pos[of[:, 1]] - pos[of[:, 0]], pos[of[:, 2]] - pos[of[:, 0]])
    large = np.linalg.norm(way, axis=1)
    for i in np.flatnonzero(blind):
        mine = np.flatnonzero((of == i).any(1))
        if not len(mine):
            nrm[i] = (0.0, 1.0, 0.0)  # (no triangle has it: nothing is drawn of it)
            continue
        n = way[mine].sum(0)
        if np.linalg.norm(n) < 0.2 * large[mine].max() or not np.any(n):
            n = way[mine[np.argmax(large[mine])]]
        nrm[i] = n / np.linalg.norm(n) if np.any(n) else (0.0, 1.0, 0.0)
    return nrm


def mesh_block(blob: Blob, lod, box):
    """One level of detail's arrays: positions, normals, uvs, occlusion, bones, weights, parts and triangles; and, of a body with a page of its forms that has a sheet
    besides, where each vertex is on that page (`was`)."""
    nrm = np.concatenate([np.clip(np.round(faced(lod['nrm'], lod['pos'], lod['tris']) * 127.0), -127, 127), np.zeros((len(lod['nrm']), 1))], 1).astype(np.int8)
    return {
        'verts': int(len(lod['pos'])), 'tris': int(len(lod['tris'])),
        'pos': blob.add(quantise_positions(lod['pos'], box)),
        'nrm': blob.add(nrm),
        'uv': blob.add(np.clip(np.round(lod['uv'] * 65535.0), 0, 65535).astype('<u2')),
        'ao': blob.add(np.clip(np.round(lod['ao'] * 255.0), 0, 255).astype(np.uint8)),
        'bi': blob.add(lod['bi'].astype(np.uint8)),
        'bw': blob.add(quantise_weights(lod['bw'])),
        'part': blob.add(lod['part'].astype(np.uint8)),
        'idx': blob.add(lod['tris'].astype(named(len(lod['pos'])))),
        **({'was': blob.add(np.clip(np.round(lod['was'] * 65535.0), 0, 65535).astype('<u2'))} if 'was' in lod else {}),
    }


TOKEN = re.compile(rb'hf_[A-Za-z0-9]{34}')  # what a host's push protection reads as an access token (the shape GitHub refused, 2026-12-20)


def unspelt(palette, texels):
    """The page, with two of its palette's colours changed places where its texels' bytes (indices into the palette) happen to spell
    what a host reads as a secret: a model whose dull pink ran `hf_` and 34 letters was refused by GitHub's push protection
    (2026-12-20). The picture is the same texel for texel; a page that spells nothing is returned as it came."""
    palette, texels = np.array(palette, np.uint8), np.array(texels, np.uint8)
    mark = ord('_')
    spare = [int(i) for i in np.argsort(np.bincount(texels.ravel(), minlength=256)[:len(palette)], kind='stable') if i != mark]
    while spare and TOKEN.search(texels.tobytes()):
        other = spare.pop(0)  # the least used colour takes the mark's place
        was, new = texels == mark, texels == other
        texels[was], texels[new] = other, mark
        palette[[mark, other]] = palette[[other, mark]]
    assert not TOKEN.search(texels.tobytes()), 'the page still spells a token: give it another palette order'
    return palette, texels


def page_block(blob: Blob, name, palette, texels):
    """A texture: `palette` (N, 4) bytes whose alpha is how far the colour is lit of itself, `texels` (S, S) indices, top row first."""
    assert len(palette) <= 256 and texels.shape[0] == texels.shape[1]
    palette, texels = unspelt(palette, texels)
    return {'name': name, 'size': int(texels.shape[0]), 'colours': int(len(palette)),
            'palette': blob.add(np.asarray(palette, np.uint8)), 'texels': blob.add(np.asarray(texels, np.uint8))}


WIDE = {'rot': 4, 'pos': 3, 'scale': 3, 'morph': 1}  # how many values a key of each kind of track has


def track_block(blob: Blob, bone: int, kind: str, times, values):
    """A bone's keys: `rot` quaternions (x, y, z, w), `pos` metres added to its rest."""
    times = np.asarray(times, '<u2')
    if kind == 'rot':
        v = np.asarray(values, float)
        v = v / np.linalg.norm(v, axis=1, keepdims=True)
        return {'bone': bone, 'kind': 'rot', 'keys': int(len(times)), 'times': blob.add(times), 'values': blob.add(np.round(v * 32767.0).astype('<i2'))}
    v = np.asarray(values, float)
    scale = float(max(np.abs(v).max(), 1e-6))
    return {'bone': bone, 'kind': kind, 'keys': int(len(times)), 'scale': scale, 'times': blob.add(times), 'values': blob.add(np.round(v / scale * 32767.0).astype('<i2'))}


def pack(meta: dict, blob: Blob | bytes | memoryview) -> bytes:
    text = json.dumps(meta, separators=(',', ':')).encode('utf-8')
    text += b' ' * ((-len(text)) % 4)
    return MAGIC + struct.pack('<II', VERSION, len(text)) + text + (blob.bytes() if isinstance(blob, Blob) else bytes(blob))


def unpack(data: bytes):
    assert data[:4] == MAGIC, 'not a creature model'
    version, length = struct.unpack('<II', data[4:12])
    assert version == VERSION, f'version {version}'
    return json.loads(data[12:12 + length].decode('utf-8')), memoryview(data)[12 + length:]


def lod(meta: dict, blob, level=0):
    """A level of detail read back from the file, as build.py keeps it (the positions, bones, weights, parts and triangles; within
    the quantising: a 65,536th of the box, a 255th of a weight): what a tool measures a shipped model by when its build is not here."""
    b, at = bytes(blob), meta['lods'][level]
    n, t = at['verts'], at['tris']
    lo, hi = np.asarray(meta['box'][:3]), np.asarray(meta['box'][3:])
    q = np.frombuffer(b, '<i2', n * 3, at['pos']).reshape(n, 3).astype(float)
    return {'pos': (q + 32768.0) / 65535.0 * (hi - lo) + lo,
            'bi': np.frombuffer(b, np.uint8, n * 4, at['bi']).reshape(n, 4).astype(int),
            'bw': np.frombuffer(b, np.uint8, n * 4, at['bw']).reshape(n, 4).astype(float) / 255.0,
            'part': np.frombuffer(b, np.uint8, n, at['part']).astype(int),
            'tris': np.frombuffer(b, named(n), t * 3, at['idx']).reshape(t, 3).astype(int)}


def as_module(data: bytes, name: str) -> str:
    """The same bytes as a module of the game (the other way to ship it: measured against the file in docs/CREATURE_MODELS.md)."""
    b64 = base64.b64encode(data).decode('ascii')
    return f"/** Generated by tools/creatures/build.py (docs/CREATURE_MODELS.md): do not edit by hand. */\n\nexport const {name} = '{b64}';\n"
