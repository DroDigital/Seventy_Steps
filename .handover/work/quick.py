"""quick.py <name> <out>: the cut npz drawn beside the shipped"""
import sys
sys.path[:0] = ['/home/user/Seventy_Steps/tools/creatures', '/home/user/Seventy_Steps/tools/creatures/creatures']
import numpy as np
from PIL import Image
sys.path.insert(0, '/tmp/claude-0/s/094454384426/scratchpad/work')
import view
name = sys.argv[1]
d = np.load(f'{name}_cut.npz')
tex = np.asarray(Image.open(f'/home/user/Seventy_Steps/tools/creatures/build/{name}/original.jpg').convert('RGB'))
n = len(d['tri'])
lod = {'pos': d['P'].reshape(-1, 3), 'uv': d['uv'].reshape(-1, 2), 'tris': np.arange(3 * n).reshape(-1, 3)}
Image.fromarray(np.concatenate([view.raster(lod, tex, v, 900) for v in ('front', 'back', 'left', 'right')], 1)).save(sys.argv[2])
