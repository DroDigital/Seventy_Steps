"""
What the films' far views are built of (2026-12-26, asked for: "hyper-realistic"): faces laid down stuff by stuff, each with its place in metres of its own surface and a tint, and made into Blender's
meshes in one go. X goes right, Y away from the lens, Z up; the lens stands at the origin.
"""
import math

import bpy
import numpy as np


class Heap:
    """Faces of many stuffs, in layers; `put` sets the frame that what follows is laid in: where it stands, how it is turned, and how it leans."""

    def __init__(self):
        self.parts = {}
        self.at(0, 0, 0)
        self.layer = 'a'
        self.tint = (1, 1, 1)

    def at(self, x, y, z, yaw=0.0, lean=(0.0, 0.0), grow=0.0):
        self.o, self.c, self.s, self.lean, self.grow = np.array([x, y, z], float), math.cos(yaw), math.sin(yaw), lean, grow

    def world(self, p):
        p = np.asarray(p, float).reshape(-1, 3)
        k = 1 + self.grow * p[:, 2]
        x, y, z = p[:, 0] * k + self.lean[0] * p[:, 2], p[:, 1] * k + self.lean[1] * p[:, 2], p[:, 2]
        return np.stack([x * self.c - y * self.s, x * self.s + y * self.c, z], 1) + self.o

    def face(self, stuff, points, uv=None, ident=0.0):
        p = np.asarray(points, float)
        if uv is None:  # metres along its own two ways
            u = p[1] - p[0]
            lu = np.linalg.norm(u) or 1
            u = u / lu
            n = np.cross(p[1] - p[0], p[2] - p[0])
            ln = np.linalg.norm(n) or 1
            v = np.cross(n / ln, u)
            uv = np.stack([p @ u, p @ v], 1)
        self.parts.setdefault((self.layer, stuff), []).append((self.world(p), np.asarray(uv, float), self.tint, ident))

    def box(self, stuff, x0, x1, y0, y1, z0, z1, skip=''):
        a, b, c, d = (x0, y0), (x1, y0), (x1, y1), (x0, y1)
        for name, (p, q) in {'f': (a, b), 'r': (b, c), 'b': (c, d), 'l': (d, a)}.items():
            if name not in skip:
                self.face(stuff, [(*p, z0), (*q, z0), (*q, z1), (*p, z1)])
        if 't' not in skip:
            self.face(stuff, [(*a, z1), (*b, z1), (*c, z1), (*d, z1)])
        if 'd' not in skip:
            self.face(stuff, [(*d, z0), (*c, z0), (*b, z0), (*a, z0)])

    def tube(self, stuff, a, b, ra, rb, n=8, cap=True):
        a, b = np.asarray(a, float), np.asarray(b, float)
        way = b - a
        long = np.linalg.norm(way) or 1
        way /= long
        side = np.cross(way, [0, 0, 1] if abs(way[2]) < 0.9 else [1, 0, 0])
        side /= np.linalg.norm(side)
        other = np.cross(way, side)
        ring = lambda c, r: [c + r * (math.cos(t) * side + math.sin(t) * other) for t in (2 * math.pi * i / n for i in range(n))]
        ra_, rb_ = ring(a, ra), ring(b, rb)
        for i in range(n):
            j = (i + 1) % n
            w = 2 * math.pi * max(ra, rb) / n
            self.face(stuff, [ra_[j], ra_[i], rb_[i], rb_[j]], [((i + 1) * w, 0), (i * w, 0), (i * w, long), ((i + 1) * w, long)])
        if cap and rb > 0.01:
            self.face(stuff, rb_[::-1])

    def meshes(self, stuffs):
        """Blender's meshes, one to a layer and stuff."""
        out = {}
        for (layer, stuff), faces in self.parts.items():
            verts = np.concatenate([f[0] for f in faces])
            sizes = np.array([len(f[0]) for f in faces])
            start = np.concatenate([[0], np.cumsum(sizes)[:-1]])
            me = bpy.data.meshes.new(f'{layer}:{stuff}')
            me.vertices.add(len(verts))
            me.vertices.foreach_set('co', verts.astype(np.float32).ravel())
            me.loops.add(len(verts))
            me.loops.foreach_set('vertex_index', np.arange(len(verts), dtype=np.int32))
            me.polygons.add(len(faces))
            me.polygons.foreach_set('loop_start', start.astype(np.int32))
            me.polygons.foreach_set('loop_total', sizes.astype(np.int32))
            uv = me.uv_layers.new(name='UVMap')
            uv.data.foreach_set('uv', np.concatenate([f[1] for f in faces]).astype(np.float32).ravel())
            tint = me.color_attributes.new('tint', 'FLOAT_COLOR', 'CORNER')
            rows = np.concatenate([np.tile([*f[2], f[3]], (len(f[0]), 1)) for f in faces])
            tint.data.foreach_set('color', rows.astype(np.float32).ravel())
            me.update(calc_edges=True)
            me.validate()
            me.materials.append(stuffs[stuff])
            o = bpy.data.objects.new(me.name, me)
            bpy.context.scene.collection.objects.link(o)
            out.setdefault(layer, []).append(o)
        return out


def picture(folder, name, map_, ends=('jpg', 'png')):
    import os
    for e in ends:
        f = os.path.join(folder, name, f'{map_}.{e}')
        if os.path.exists(f):
            return f
    raise FileNotFoundError(f'{folder}/{name}/{map_}')


def photographed(folder, name, metres, tone=(1, 1, 1), rough=1.0, bump=1.0, own=1.0):
    """A stuff of a scan's: its colour, by its tint; its slope; how rough it is."""
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    t = m.node_tree
    n, l = t.nodes, t.links
    b = n['Principled BSDF']
    uv = n.new('ShaderNodeUVMap')
    size = n.new('ShaderNodeVectorMath')
    size.operation = 'SCALE'
    size.inputs['Scale'].default_value = 1 / metres
    l.new(uv.outputs[0], size.inputs[0])

    def image(map_, colour):
        i = n.new('ShaderNodeTexImage')
        i.image = bpy.data.images.load(picture(folder, name, map_), check_existing=True)
        if not colour:
            i.image.colorspace_settings.name = 'Non-Color'
        l.new(size.outputs[0], i.inputs[0])
        return i
    tint = n.new('ShaderNodeVertexColor')
    tint.layer_name = 'tint'
    by = n.new('ShaderNodeMix')
    by.data_type, by.blend_type = 'RGBA', 'MULTIPLY'
    by.inputs['Factor'].default_value = 1
    grey = n.new('ShaderNodeHueSaturation')
    grey.inputs['Saturation'].default_value = own
    l.new(image('Diffuse', True).outputs['Color'], grey.inputs['Color'])
    l.new(grey.outputs[0], by.inputs['A'])
    l.new(tint.outputs['Color'], by.inputs['B'])
    dye = n.new('ShaderNodeMix')
    dye.data_type, dye.blend_type = 'RGBA', 'MULTIPLY'
    dye.inputs['Factor'].default_value = 1
    dye.inputs['B'].default_value = (*tone, 1)
    l.new(by.outputs['Result'], dye.inputs['A'])
    l.new(dye.outputs['Result'], b.inputs['Base Color'])
    r = n.new('ShaderNodeMath')
    r.operation = 'MULTIPLY'
    r.inputs[1].default_value = rough
    l.new(image('Rough', False).outputs['Color'], r.inputs[0])
    l.new(r.outputs[0], b.inputs['Roughness'])
    nm = n.new('ShaderNodeNormalMap')
    nm.inputs['Strength'].default_value = bump
    l.new(image('nor_gl', False).outputs['Color'], nm.inputs['Color'])
    l.new(nm.outputs[0], b.inputs['Normal'])
    return m


def plain(name, colour, rough=0.5, metal=0.0, emit=None):
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    b = m.node_tree.nodes['Principled BSDF']
    b.inputs['Base Color'].default_value = (*colour, 1)
    b.inputs['Roughness'].default_value = rough
    b.inputs['Metallic'].default_value = metal
    if emit:
        b.inputs['Emission Color'].default_value = (*emit[0], 1)
        b.inputs['Emission Strength'].default_value = emit[1]
    return m


def water(name, colour=(0.004, 0.008, 0.012), rough=0.06, ripple=0.35, size=0.6):
    m = plain(name, colour, rough)
    t = m.node_tree
    n, l = t.nodes, t.links
    co = n.new('ShaderNodeTexCoord')
    stretch = n.new('ShaderNodeMapping')
    stretch.inputs['Scale'].default_value = (1, 0.55, 1)
    l.new(co.outputs['Object'], stretch.inputs[0])
    waves = [n.new('ShaderNodeTexNoise') for _ in range(2)]
    for w, k in zip(waves, (size, size * 4.1)):
        w.inputs['Scale'].default_value = k
        w.inputs['Detail'].default_value = 5
        l.new(stretch.outputs[0], w.inputs['Vector'])
    add = n.new('ShaderNodeMath')
    add.operation = 'MULTIPLY_ADD'
    add.inputs[1].default_value = 0.35
    l.new(waves[1].outputs[0], add.inputs[0])
    l.new(waves[0].outputs[0], add.inputs[2])
    bump = n.new('ShaderNodeBump')
    bump.inputs['Strength'].default_value = ripple
    bump.inputs['Distance'].default_value = 0.12
    l.new(add.outputs[0], bump.inputs['Height'])
    l.new(bump.outputs[0], n['Principled BSDF'].inputs['Normal'])
    return m
