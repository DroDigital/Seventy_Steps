"""A plain GLB (glb_plain.mjs) as arrays: positions in the file's world axes, triangles, per-vertex uv, normals, images."""
import json, struct, io, sys
import numpy as np
CT={5120:np.int8,5121:np.uint8,5122:np.int16,5123:np.uint16,5125:np.uint32,5126:np.float32}
NC={'SCALAR':1,'VEC2':2,'VEC3':3,'VEC4':4,'MAT4':16}
def load(path):
    d=open(path,'rb').read()
    assert d[:4]==b'glTF'
    at=12; ch={}
    while at<len(d):
        n,t=struct.unpack('<II',d[at:at+8]); ch[t]=d[at+8:at+8+n]; at+=8+n
    js=json.loads(ch[0x4E4F534A]); return js,ch.get(0x004E4942,b'')
def acc(js,b,i):
    a=js['accessors'][i]; v=js['bufferViews'][a['bufferView']]
    dt=np.dtype(CT[a['componentType']]); n=NC[a['type']]
    st=v.get('byteStride') or dt.itemsize*n
    off=v.get('byteOffset',0)+a.get('byteOffset',0)
    raw=np.frombuffer(b,np.uint8,count=(a['count']-1)*st+dt.itemsize*n,offset=off)
    idx=(np.arange(a['count'])[:,None]*st+np.arange(dt.itemsize*n)[None])
    out=raw[idx].reshape(-1).view(dt).reshape(a['count'],n)
    if a.get('normalized') and dt.kind in 'iu':
        out=np.maximum(out.astype(np.float32)/np.iinfo(dt).max,-1)
    return out
def images(js,b):
    out=[]
    for im in js.get('images',[]):
        v=js['bufferViews'][im['bufferView']]
        out.append((im.get('mimeType'),im.get('name'),b[v.get('byteOffset',0):v.get('byteOffset',0)+v['byteLength']]))
    return out
