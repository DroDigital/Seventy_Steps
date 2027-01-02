"""An original (tripo/glb/<id>/model.glb) brought to tools/creatures/build/<name>/: body.npz as tripo_body.py writes it, and original.jpg, its texture's own
bytes. Unrigged pieces are read here with numpy (Blender's importer is slow on two million triangles); rigged ones go through tripo_body.py.
    python3 -I work/bring.py <name> <id> [x|-x|y|-y|rig]"""
import io, json, os, subprocess, sys, zipfile
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import numpy as np
import glbread
SCR = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
TOOLS = '/home/user/Seventy_Steps/tools/creatures'

def matrix(n):
    if 'matrix' in n: return np.array(n['matrix'], float).reshape(4, 4).T
    m = np.eye(4)
    s = np.array(n.get('scale', [1, 1, 1]), float); x, y, z, w = n.get('rotation', [0, 0, 0, 1])
    r = np.array([[1-2*(y*y+z*z), 2*(x*y-z*w), 2*(x*z+y*w)], [2*(x*y+z*w), 1-2*(x*x+z*z), 2*(y*z-x*w)], [2*(x*z-y*w), 2*(y*z+x*w), 1-2*(x*x+y*y)]])
    m[:3, :3] = r * s; m[:3, 3] = n.get('translation', [0, 0, 0])
    return m

def world(js, want):
    out = {}
    def walk(i, m):
        n = js['nodes'][i]; m = m @ matrix(n)
        if 'mesh' in n: out[i] = m
        for c in n.get('children', []): walk(c, m)
    for i in js['scenes'][js.get('scene', 0)]['nodes']: walk(i, np.eye(4))
    return out

def save(path, **arrays):
    with zipfile.ZipFile(path + '.part', 'w', zipfile.ZIP_DEFLATED, compresslevel=1) as z:
        for k, v in arrays.items():
            b = io.BytesIO(); np.lib.format.write_array(b, np.asanyarray(v), allow_pickle=False)
            z.writestr(k + '.npy', b.getvalue())
    os.replace(path + '.part', path)

def bring(name, tid, how):
    d = f'{SCR}/tripo/glb/{tid}'; plain = f'{d}/plain.glb'; work = f'{TOOLS}/build/{name}'
    os.makedirs(work, exist_ok=True)
    subprocess.run(['node', f'{TOOLS}/glb_plain.mjs', f'{d}/model.glb', plain], check=True, stdout=subprocess.DEVNULL, cwd='/home/user/Seventy_Steps')
    js, b = glbread.load(plain)
    ims = glbread.images(js, b)
    assert len(ims) >= 1, 'no texture'
    texture = js['materials'][0]['pbrMetallicRoughness']['baseColorTexture']['index']  # (what the material wears as its colour: never the largest, which may be its normals)
    mime, _, data = ims[js['textures'][texture]['source']]
    open(f'{work}/original.' + ('jpg' if 'jpeg' in mime else 'png' if 'png' in mime else 'bin'), 'wb').write(data)
    if how == 'rig':
        r = subprocess.run([sys.executable, '-I', f'{TOOLS}/tripo_body.py', name, plain], capture_output=True, text=True)
        if r.returncode: raise SystemExit(r.stderr[-800:] + r.stdout[-300:])
        print(r.stdout.strip().splitlines()[-1]); os.remove(plain); return
    P, T, UV, n = [], [], [], 0
    for i, m in world(js, None).items():
        for pr in js['meshes'][js['nodes'][i]['mesh']]['primitives']:
            p = glbread.acc(js, b, pr['attributes']['POSITION']).astype(float) @ m[:3, :3].T + m[:3, 3]
            uv = glbread.acc(js, b, pr['attributes']['TEXCOORD_0']).astype(np.float32)
            t = glbread.acc(js, b, pr['indices']).reshape(-1, 3).astype(np.int32)
            P.append(p); T.append(t + n); UV.append(uv[t]); n += len(p)
    p, t, uv = np.concatenate(P), np.concatenate(T), np.concatenate(UV)
    uv = np.stack([uv[..., 0], 1.0 - uv[..., 1]], -1)  # (Blender's v runs up)
    q = np.stack([p[:, 0], -p[:, 2], p[:, 1]], 1)  # (Blender's axes: z up)
    ahead = {'x': (1., 0, 0), '-x': (-1., 0, 0), 'y': (0, 1., 0), '-y': (0, -1., 0)}[how]
    up = np.array([0., 0, 1.]); axes = np.stack([np.cross(up, ahead), up, np.array(ahead)])
    q = q @ axes.T; q[:, 1] -= q[:, 1].min()
    from PIL import Image
    px = np.array(Image.open(io.BytesIO(data)).convert('RGB'))
    save(f'{work}/body.npz', P=q.astype(np.float32), T=t, UV=uv.astype(np.float32), tex=px, names=np.array([], str))
    os.remove(plain)
    print(f'{name}: {len(q)} points, {len(t)} triangles, texture {px.shape[1]}x{px.shape[0]} {len(data)//1000} kB {mime}; {q[:,1].max():.3f} high, {np.ptp(q[:,0]):.3f} across, {np.ptp(q[:,2]):.3f} deep')

if __name__ == '__main__': bring(*sys.argv[1:4])
