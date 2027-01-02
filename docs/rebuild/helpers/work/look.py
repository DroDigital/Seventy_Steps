import sys, bpy
from mathutils import Vector
src=sys.argv[sys.argv.index('--')+1]
bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.ops.import_scene.gltf(filepath=src)
for o in bpy.data.objects:
    if o.type!='MESH': print(o.type,o.name); continue
    c=[o.matrix_world@Vector(v) for v in o.bound_box]
    lo=[min(p[i] for p in c) for i in range(3)]; hi=[max(p[i] for p in c) for i in range(3)]
    print(o.name, len(o.data.polygons), 'uv',len(o.data.uv_layers),'mats',[m.name for m in o.data.materials], 'lo',[round(x,3) for x in lo],'hi',[round(x,3) for x in hi])
for i in bpy.data.images: print(i.name,i.size[:])
