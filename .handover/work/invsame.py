import sys; sys.path[:0]=['/home/user/Seventy_Steps/tools/creatures']
import numpy as np, s7m
meta, blob = s7m.unpack(open('/tmp/claude-0/s/094454384426/scratchpad/people_bare/investigator.s7m','rb').read())
b = bytes(blob); z = np.load('/home/user/Seventy_Steps/tools/player/build/body/pages.npz')
m = meta['maps']; n = m['form']['size']
form = np.frombuffer(b, np.uint8, n*n*2, m['form']['at']).reshape(n,n,2)
print('forms the same:', np.array_equal(form, z['normal']), 'off by', np.abs(form.astype(int)-z['normal']).max())
h = m['sheen']['size']; sh = np.frombuffer(b, np.uint8, h*h, m['sheen']['at']).reshape(h,h)
half = z['sheen'][...,0].reshape(h,2,h,2).mean((1,3)).round().astype(np.uint8)
print('sheen the same:', np.array_equal(sh, half), np.abs(sh.astype(int)-half).max())
p = meta['pages'][0]; pal = np.frombuffer(b, np.uint8, p['colours']*4, p['palette']).reshape(-1,4)
page = pal[np.frombuffer(b, np.uint8, n*n, p['texels']).reshape(n,n)][...,:3]
mine = z['palette'][z['texels']][...,:3]
d = np.abs(page.astype(int)-mine); print('page off: mean', d.mean().round(3), 'most', d.max())
