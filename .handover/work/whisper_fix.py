import io, os, struct, json, sys
sys.path.insert(0, '/tmp/claude-0/s/094454384426/scratchpad/work')
import numpy as np
from PIL import Image
from bring import save
S = '/tmp/claude-0/s/094454384426/scratchpad'
W = '/home/user/Seventy_Steps/tools/creatures/build/whisperer'
with open(S + '/tripo/glb/01a272e7-6bcd-7001-8b8f-092f75debb07/model.glb', 'rb') as f:
    f.read(12); ln, _ = struct.unpack('<I4s', f.read(8)); js = json.loads(f.read(ln)); f.read(8); at = f.tell()
    im = js['images'][js['textures'][js['materials'][0]['pbrMetallicRoughness']['baseColorTexture']['index']]['source']]
    v = js['bufferViews'][im['bufferView']]; f.seek(at + v.get('byteOffset', 0)); data = f.read(v['byteLength'])
print(im['mimeType'], im['name'][:5], len(data))
open(W + '/original.jpg', 'wb').write(data)
z = np.load(W + '/body.npz'); d = {k: z[k] for k in z.files}
d['tex'] = np.array(Image.open(io.BytesIO(data)).convert('RGB'))
save(W + '/body.npz', **d)
os.remove(W + '/original.png')
print({k: v.shape for k, v in d.items()}, os.listdir(W))
