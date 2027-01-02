"""One textured, unrigged mesh exported by Tripo Studio, read in the game's axes: +y up, +z ahead, +x left (docs/MOUNTS.md)."""
import hashlib
import io
import json
import struct
import subprocess
import sys
from pathlib import Path

import numpy as np
from PIL import Image

HERE = Path(__file__).resolve().parent
BUILD = HERE / 'build'
CREATURES = HERE.parent / 'creatures'
sys.path.insert(0, str(CREATURES))
import tripo  # noqa: E402


class Sculpt(tripo.Body):
    """The export `<folder>/<name>.glb`, standing on y = 0 and `scale` times its size (the Studio makes its longest side one metre)."""

    def __init__(self, name, scale=1.0, folder=BUILD):
        path = folder / f'{name}.glb'
        plain = folder / f'{name}.plain.glb'
        if not plain.exists() or plain.stat().st_mtime < path.stat().st_mtime:
            subprocess.run(['node', str(CREATURES / 'glb_plain.mjs'), str(path), str(plain)], check=True, stdout=subprocess.DEVNULL)
        with plain.open('rb') as f:
            f.seek(12)
            length, _ = struct.unpack('<II', f.read(8))
            glb = json.loads(f.read(length))
            f.read(8)
            data = f.read()

        def view(i):
            v = glb['bufferViews'][i]
            at = v.get('byteOffset', 0)
            return data[at:at + v['byteLength']]

        def array(i, width):
            a = glb['accessors'][i]
            dtype = {5126: '<f4', 5125: '<u4', 5123: '<u2'}[a['componentType']]
            return np.frombuffer(view(a['bufferView']), dtype, count=a['count'] * width, offset=a.get('byteOffset', 0)).reshape(-1, width)
        node, = [n for n in glb['nodes'] if 'mesh' in n]
        if glb.get('skins') or glb.get('animations') or any(k in node for k in ('matrix', 'rotation', 'scale')):
            raise ValueError(f'{name}: expected one unrigged mesh in the Studio\'s own export axes')
        prim, = glb['meshes'][node['mesh']]['primitives']
        p = array(prim['attributes']['POSITION'], 3).astype(float) + node.get('translation', [0, 0, 0])
        self.P = p[:, [2, 1, 0]] * [-1, 1, 1]  # the Studio's +x is ahead
        self.P[:, 1] -= self.P[:, 1].min()
        self.P *= scale
        self.k = scale
        self.T = array(prim['indices'], 1).reshape(-1, 3).astype(int)
        self.UV = array(prim['attributes']['TEXCOORD_0'], 2)[self.T].astype(float)
        self.UV[:, :, 1] = 1 - self.UV[:, :, 1]
        tex = glb['materials'][prim['material']]['pbrMetallicRoughness']['baseColorTexture']['index']
        image = glb['images'][glb['textures'][tex]['source']]
        self.tex = np.asarray(Image.open(io.BytesIO(view(image['bufferView']))).convert('RGB'))
        self._tree = self._tris = None


def checked(mount):
    """The name of a mount's export in `build/`, once it is the very file sources.json records."""
    return _recorded(json.loads((HERE / 'sources.json').read_text())['mounts'][mount], mount)


def painted(file):
    """...and of a sculpt whose paint alone is used (`paint_only`), or whose paint another's pieces wear."""
    kept = json.loads((HERE / 'sources.json').read_text())
    return _recorded(next((m for m in kept['mounts'].values() if m['file'] == file), None) or {'file': file, **kept['paint_only'][file]}, file)


def _recorded(source, name):
    path = BUILD / (source['file'] + '.glb')
    if not path.exists():
        raise SystemExit(f"{path} is not here: export model {source['model_id']} from the Studio as a GLB, texture 2048 (docs/MOUNTS.md)")
    if hashlib.sha256(path.read_bytes()).hexdigest() != source['sha256']:
        raise SystemExit(f'{path} is not the export sources.json records for {name} (the Studio writes a model in other bytes at each export: if it is the same model, record this one)')
    return source['file']
