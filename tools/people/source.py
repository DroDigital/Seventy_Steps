"""Read the unrigged, single-material Tripo Studio exports in game coordinates."""
import io
import json
from pathlib import Path
import struct
import subprocess
import sys

import numpy as np
from PIL import Image

HERE = Path(__file__).resolve().parent
BUILD = HERE / 'build'
CREATURES = HERE.parent / 'creatures'
sys.path.append(str(CREATURES))  # (after this folder: both have a lids.py)
import tripo


class Source(tripo.Body):
    def __init__(self, path):
        plain = path.with_suffix('.plain.glb')
        subprocess.run(['node', str(CREATURES / 'glb_plain.mjs'), str(path), str(plain)], check=True)
        with plain.open('rb') as f:
            f.seek(12)
            length, kind = struct.unpack('<II', f.read(8))
            glb = json.loads(f.read(length))
            f.read(8)
            data = f.read()
        def view(i):
            v = glb['bufferViews'][i]
            start = v.get('byteOffset', 0)
            return memoryview(data)[start:start + v['byteLength']]
        def array(i, width):
            a = glb['accessors'][i]
            dtype = {5126: '<f4', 5125: '<u4', 5123: '<u2'}[a['componentType']]
            return np.frombuffer(view(a['bufferView']), dtype, count=a['count'] * width, offset=a.get('byteOffset', 0)).reshape(-1, width)
        if glb.get('animations') or glb.get('skins') or len(glb['meshes']) != 1 or any(k in n for n in glb['nodes'] for k in ('matrix','scale','rotation','translation')):
            raise ValueError('Expected one unrigged mesh in the original Studio export axes')
        prim, = glb['meshes'][0]['primitives']
        p = array(prim['attributes']['POSITION'], 3).astype(float)
        self.P = p[:, [2, 1, 0]] * [-1, 1, 1]  # Studio +X forward, +Y up
        self.P[:, 1] -= self.P[:, 1].min()
        self.k = 1.0 / self.P[:, 1].max()
        self.P *= self.k
        self.T = array(prim['indices'], 1).reshape(-1, 3).astype(int)
        self.UV = array(prim['attributes']['TEXCOORD_0'], 2)[self.T].astype(float)
        self.UV[:, :, 1] = 1 - self.UV[:, :, 1]
        tex = glb['materials'][prim['material']]['pbrMetallicRoughness']['baseColorTexture']['index']
        image = glb['images'][glb['textures'][tex]['source']]
        self.picture = bytes(view(image['bufferView']))  # (its texture as it was downloaded)
        self.tex = np.asarray(Image.open(io.BytesIO(self.picture)).convert('RGB'))
        self._tree = self._tris = None


if __name__ == '__main__':
    for name in sys.argv[1:]:
        p = Source(BUILD / (name + '.glb')).P
        x, y, z = p.T
        print(name, p.min(0).round(3), p.max(0).round(3))
        for xx in np.arange(0.10, np.max(x), 0.02):
            pts = p[(abs(x - xx) < 0.01) & (y > 0.57) & (y < 0.90)]
            if len(pts):
                print(round(xx, 2), np.round(np.percentile(pts[:,1:], [1,99], axis=0).ravel(),3))
        for yy in [0.02,0.12,0.22,0.34,0.52,0.64,0.83,0.96]:
            pts = p[(abs(y-yy) < 0.014)&(x>0)]
            if len(pts):
                print('y',yy,np.round(np.percentile(pts[:,[0,2]], [1,99],axis=0).ravel(),3))
