"""
The films' far views (2026-12-26, asked for: "hyper-realistic", "impressive and awesome looking in every way"): built in Blender from nothing (town.py) and photographed by its path tracer in layers, as a
film's matte painter would lay them on glass, so that they part as the lens moves (src/render/film/matteView.ts).

    <python with bpy> -I tools/film/matte/paint.py <folder of scans> town [--layers abcd] [--wide 2560] [--spp 64] [--out folder] [--look]

The folder holds Poly Haven's maps (CC0) as tools/film/scans.py reads them. Each layer is two pictures: `<name>_<layer>.webp`, how it is lit by the moon and by its street lamps, with what is not there
left clear; and `<name>_<layer>.data.webp`: how a room's light lies in each window (red), whose window it is (green: a number of its own; under .15, water) and how far off each thing is (blue).
`--look`: one picture of all of it instead, to see by. Needs `pip install bpy numpy pillow` (a tool only).
"""
import argparse
import math
import sys
import time
from pathlib import Path

HERE = Path(__file__).resolve().parent
sys.path.insert(0, str(HERE))

import bpy  # noqa: E402
import numpy as np  # noqa: E402
from PIL import Image  # noqa: E402

import build  # noqa: E402
import town  # noqa: E402

VIEW = 100  # degrees across
TANGENT = math.tan(math.radians(VIEW / 2))
SPAN = (-0.7, 0.44)  # what it takes in from top to bottom, as tangents from the level
MOON = (0.05, 0.27, 0.12)  # toward it (right, up, for each metre away), and its radius
DEPTH = {'a': (8, 60), 'b': (30, 170), 'c': (90, 420), 'd': (240, 640)}


def light(kind, name, at, power, colour, size):
    d = bpy.data.lights.new(name, kind)
    d.color = colour
    d.energy = power
    if kind == 'SUN':
        d.angle = size
    else:
        d.shadow_soft_size = size
    o = bpy.data.objects.new(name, d)
    bpy.context.scene.collection.objects.link(o)
    if kind == 'SUN':
        from mathutils import Vector
        o.rotation_euler = Vector(at).to_track_quat('Z', 'Y').to_euler()
    else:
        o.location = at
    return o


def heaven():
    """The sky they all stand under and the wet of the roofs gives back: next to nothing but about the moon, and along the land."""
    w = bpy.data.worlds.new('sky')
    w.use_nodes = True
    n, l = w.node_tree.nodes, w.node_tree.links

    def do(op, *inputs):
        k = n.new('ShaderNodeMath')
        k.operation = op
        for i, v in enumerate(inputs):
            if isinstance(v, (int, float)):
                k.inputs[i].default_value = v
            else:
                l.new(v, k.inputs[i])
        return k.outputs[0]
    way, split, to = n.new('ShaderNodeTexCoord'), n.new('ShaderNodeSeparateXYZ'), n.new('ShaderNodeVectorMath')
    to.operation = 'DOT_PRODUCT'
    l.new(way.outputs['Generated'], split.inputs[0])
    l.new(way.outputs['Generated'], to.inputs[0])
    long = math.sqrt(MOON[0] ** 2 + 1 + MOON[1] ** 2)
    to.inputs[1].default_value = (MOON[0] / long, 1 / long, MOON[1] / long)
    off = do('ARCCOSINE', do('MINIMUM', to.outputs['Value'], 1.0))
    glow = do('ADD', do('MULTIPLY', 1.5, do('EXPONENT', do('MULTIPLY', off, -5.0))), do('MULTIPLY', 0.36, do('EXPONENT', do('MULTIPLY', off, -1.8))))
    land = do('MULTIPLY', 0.05, do('EXPONENT', do('MULTIPLY', do('ABSOLUTE', split.outputs[2]), -5.0)))
    join = n.new('ShaderNodeCombineColor')
    for i, (a, b, c) in enumerate(((0.62, 0.5, 0.009), (0.86, 0.95, 0.014), (0.82, 1.3, 0.024))):
        l.new(do('ADD', do('ADD', do('MULTIPLY', glow, a), do('MULTIPLY', land, b)), c), join.inputs[i])
    l.new(join.outputs[0], n['Background'].inputs[0])
    return w


def window_pane(name):
    """Dark glass that throws the night back."""
    return build.plain(name, (0.006, 0.008, 0.01), 0.09)


def telling(kind, name):
    """What the second picture shows of a stuff: how a room's light lies in a window, whose it is, and how far off it is."""
    m = bpy.data.materials.new(f'{name}.data')
    m.use_nodes = True
    n, l = m.node_tree.nodes, m.node_tree.links
    n.clear()
    out, emit, join = n.new('ShaderNodeOutputMaterial'), n.new('ShaderNodeEmission'), n.new('ShaderNodeCombineColor')
    l.new(emit.outputs[0], out.inputs[0])
    l.new(join.outputs[0], emit.inputs[0])
    far, scale = n.new('ShaderNodeCameraData'), n.new('ShaderNodeMapRange')
    l.new(far.outputs['View Distance'], scale.inputs[0])
    scale.name = 'far'
    l.new(scale.outputs[0], join.inputs[2])
    if kind == 'water':
        join.inputs[1].default_value = 0.1
    if kind == 'glass':
        tint, uv, split = n.new('ShaderNodeVertexColor'), n.new('ShaderNodeUVMap'), n.new('ShaderNodeSeparateXYZ')
        tint.layer_name = 'tint'
        l.new(uv.outputs[0], split.inputs[0])

        def do(op, a, b=None, c=None):
            k = n.new('ShaderNodeMath')
            k.operation = op
            for i, v in enumerate((a, b, c)):
                if v is None:
                    continue
                if isinstance(v, (int, float)):
                    k.inputs[i].default_value = v
                else:
                    l.new(v, k.inputs[i])
            return k.outputs[0]
        ident, u, v = tint.outputs['Alpha'], split.outputs[0], split.outputs[1]
        lit = do('GREATER_THAN', ident, 0.2)
        wild = do('FRACT', do('MULTIPLY', ident, 91.7))
        across = do('ABSOLUTE', do('SUBTRACT', u, 0.5))
        # a lamp somewhere in the room, curtains drawn back to either side and in some a person who stands and looks out
        glow = do('MULTIPLY_ADD', do('EXPONENT', do('MULTIPLY', do('ADD', do('POWER', do('SUBTRACT', u, do('MULTIPLY_ADD', wild, 0.5, 0.25)), 2.0), do('POWER', do('SUBTRACT', v, 0.55), 2.0)), -5.0)), 0.75, 0.25)
        curtain = do('SUBTRACT', 1.0, do('MULTIPLY', do('GREATER_THAN', do('MULTIPLY_ADD', v, 0.09, across), 0.42), 0.55))
        head = do('LESS_THAN', do('ADD', do('POWER', do('DIVIDE', do('SUBTRACT', u, 0.5), 0.12), 2.0), do('POWER', do('DIVIDE', do('SUBTRACT', v, 0.63), 0.115), 2.0)), 1.0)
        body = do('MULTIPLY', do('LESS_THAN', do('ADD', do('POWER', do('DIVIDE', do('SUBTRACT', u, 0.5), 0.27), 2.0), do('POWER', do('DIVIDE', v, 0.52), 4.0)), 1.0), 1.0)
        someone = do('MULTIPLY', do('MAXIMUM', head, body), do('GREATER_THAN', do('FRACT', do('MULTIPLY', ident, 37.3)), 0.68))
        l.new(do('MULTIPLY', do('MULTIPLY', do('MULTIPLY', glow, curtain), do('SUBTRACT', 1.0, do('MULTIPLY', someone, 0.94))), lit), join.inputs[0])
        l.new(do('MULTIPLY', ident, lit), join.inputs[1])
    return m


def stage(scans, wide):
    bpy.ops.wm.read_factory_settings(use_empty=True)
    s = bpy.context.scene
    s.render.engine = 'CYCLES'
    s.cycles.device = 'CPU'
    s.render.resolution_x = wide
    s.render.resolution_y = round(wide * (SPAN[1] - SPAN[0]) / (2 * TANGENT))
    s.render.film_transparent = True
    s.render.use_simplify, s.cycles.texture_limit_render = True, '1024' # (a scan's two metres are some forty points of the picture at the nearest: read whole they are two gigabytes)
    s.render.image_settings.file_format = 'PNG'
    s.render.image_settings.color_mode = 'RGBA'
    cam = bpy.data.cameras.new('lens')
    cam.angle = math.radians(VIEW)
    cam.shift_y = (SPAN[0] + SPAN[1]) / 2 / (2 * TANGENT)
    cam.clip_start, cam.clip_end = 0.5, 3000
    o = bpy.data.objects.new('lens', cam)
    o.rotation_euler = (math.pi / 2, 0, 0)
    s.collection.objects.link(o)
    s.camera = o
    s.world = heaven()
    p = lambda name, *a, **k: build.photographed(scans, name, *a, **k)
    stuffs = {
        'brick': p('red_brick_03', 2.0, (0.5, 0.42, 0.42), worn=0.85), 'plaster': p('plastered_wall_04', 2.6, (0.46, 0.44, 0.4), worn=1.0), 'stone': p('medieval_blocks_03', 2.6, (0.46, 0.48, 0.5), worn=0.8),
        'timber': p('plank_flooring_04', 2.0, (0.34, 0.3, 0.28), worn=0.8), 'beam': p('dark_wood', 1.4, (0.2, 0.18, 0.17), own=0.4), 'wood': p('dark_wood', 1.4, (0.34, 0.32, 0.31), own=0.45), 'crate': p('plank_flooring_04', 1.1, (0.3, 0.27, 0.24), own=0.5, worn=0.9),
        'slate': p('roof_slates_03', 2.4, (0.3, 0.34, 0.4), 0.9), 'tiles': p('grey_roof_tiles_02', 2.4, (0.42, 0.34, 0.32), 0.9), 'slab': build.riven('slab', (0.085, 0.1, 0.125)), 'tile': build.riven('tile', (0.13, 0.075, 0.058), (0.5, 0.9)),
        'flags': p('monastery_stone_floor', 2.6, (0.3, 0.32, 0.34), 1.1, 1.3, puddles=True), 'earth': p('monastery_stone_floor', 2.6, (0.24, 0.25, 0.25), 1.2, 1.3, worn=0.8), 'rope': build.plain('rope', (0.12, 0.09, 0.05), 0.9),
        'tower': p('castle_brick_01', 5.0, (0.24, 0.27, 0.32), 0.9), 'iron': build.plain('iron', (0.02, 0.022, 0.025), 0.45, 0.6), 'pot': build.plain('pot', (0.2, 0.09, 0.05), 0.8), 'bark': build.plain('bark', (0.03, 0.026, 0.024), 0.9),
        'black': build.plain('black', (0.012, 0.012, 0.014), 0.8), 'skin': build.plain('skin', (0.3, 0.22, 0.17), 0.6), 'gas': build.plain('gas', (0.1, 0.2, 0.1), 0.4, 0, ((0.62, 1.0, 0.62), 9.0)), 'flame': build.plain('flame', (0.2, 0.1, 0.05), 0.4, 0, ((1.0, 0.55, 0.2), 14.0)),
        'glass': window_pane('glass'), 'water': build.water('water'),
    }
    return s, stuffs


def night(lights, boats):
    way = (MOON[0], 1.0, 0.44)
    light('SUN', 'moon', way, 7, (0.72, 0.9, 1.0), math.radians(1.6)).visible_glossy = False # (what is wet has the disc itself in it, below)
    light('SUN', 'sky', (-0.45, -0.8, 0.7), 0.1, (0.5, 0.75, 1.0), math.radians(60))
    for i, at in enumerate(lights):
        light('POINT', f'lamp{i}', at, 820, (0.6, 1.0, 0.62), 0.14)
    for i, at in enumerate(boats):
        light('POINT', f'boat{i}', at, 260, (1.0, 0.55, 0.2), 0.08)
    # the moon itself, where water and wet stone can see it
    far = 950
    disc = bpy.data.meshes.new('disc')
    n = 64
    at = np.array([MOON[0] * far, far, MOON[1] * far])
    r = MOON[2] * far
    disc.from_pydata([tuple(at + [r * math.cos(2 * math.pi * i / n), 0, r * math.sin(2 * math.pi * i / n)]) for i in range(n)], [], [tuple(range(n))])
    disc.materials.append(build.plain('moon', (0, 0, 0), 1, 0, ((0.8, 0.95, 1.0), 5.0)))
    o = bpy.data.objects.new('disc', disc)
    bpy.context.scene.collection.objects.link(o)
    o.visible_camera = o.visible_diffuse = o.visible_shadow = False


def shoot(s, file, spp, clean, raw):
    c = s.cycles
    c.samples = spp
    c.use_adaptive_sampling = not raw
    c.adaptive_threshold = 0.03
    c.use_denoising = clean
    c.max_bounces, c.diffuse_bounces, c.glossy_bounces, c.transparent_max_bounces = (0, 0, 0, 4) if raw else (4, 2, 3, 4)
    c.sample_clamp_indirect = 4
    s.view_settings.view_transform = 'Raw' if raw else 'Standard'
    s.view_settings.exposure = 0 if raw else -1 # (so that what shines keeps its shape: the view's own gain gives it back, src/render/film/matteView.ts)
    s.render.dither_intensity = 0
    s.render.filepath = str(file)
    t = time.time()
    bpy.ops.render.render(write_still=True)
    print(file.name, round(time.time() - t), 's', flush=True)


def main():
    a = argparse.ArgumentParser()
    a.add_argument('scans')
    a.add_argument('what', choices=['town'])
    a.add_argument('--layers', default='abcd')
    a.add_argument('--wide', type=int, default=2560)
    a.add_argument('--spp', type=int, default=64)
    a.add_argument('--out', default=str(HERE.parents[2] / 'public' / 'film' / 'views'))
    a.add_argument('--look', action='store_true')
    a.add_argument('--keep', help='writes what was built as a .blend')
    a.add_argument('--kept', help='and takes it from there again, as it was lit then')
    a = a.parse_args()
    out = Path(a.out)
    out.mkdir(parents=True, exist_ok=True)
    t = time.time()
    if a.kept:
        bpy.ops.wm.open_mainfile(filepath=a.kept)
        s = bpy.context.scene
        s.render.resolution_y, s.render.resolution_x = round(a.wide * s.render.resolution_y / s.render.resolution_x), a.wide
    else:
        s, stuffs = stage(a.scans, a.wide)
        heap = build.Heap()
        lights, boats = town.compose(heap)
        heap.meshes(stuffs)
        del heap
        night(lights, boats)
    layers = {k: [o for o in s.objects if o.name.startswith(f'{k}:')] for k in town.LAYERS}
    print('built', sum(len(o.data.polygons) for os in layers.values() for o in os), 'faces', round(time.time() - t), 's', flush=True)
    if a.keep:
        bpy.ops.wm.save_as_mainfile(filepath=a.keep)
    if a.look:
        shoot(s, out / f'{a.what}_look.png', a.spp, True, False)
        return
    twins = {}
    for k in a.layers:
        for name, objects in layers.items():
            for o in objects:
                o.visible_camera = name == k
        raw = out / f'{a.what}_{k}.png'
        shoot(s, raw, a.spp, True, False)
        near, far = DEPTH[k]
        kept = {}
        for o in layers[k]:
            stuff = o.name.split(':')[1].split('.')[0]
            m = twins.setdefault(stuff, telling(stuff, stuff))
            scale = m.node_tree.nodes['far']
            scale.inputs[1].default_value, scale.inputs[2].default_value = near, far
            kept[o] = o.data.materials[0]
            o.data.materials[0] = m
        data = out / f'{a.what}_{k}.data.png'
        shoot(s, data, 16, False, True)
        for o, m in kept.items():
            o.data.materials[0] = m
        for f, how in ((raw, dict(quality=97, method=6)), (data, dict(lossless=True, method=5))):
            im = Image.open(f)
            if f is data: # (whose window it is, in steps that stay apart)
                told = np.asarray(im.convert('RGB')).copy()
                told[..., 1] = np.where(told[..., 1] > 51, np.round(told[..., 1] / 255 * 63) / 63 * 255, np.where(told[..., 1] > 12, 26, 0))
                im = Image.fromarray(told)
            im.save(f.with_suffix('.webp'), **how)
            print(f.with_suffix('.webp').name, im.size, f.with_suffix('.webp').stat().st_size // 1024, 'KB', flush=True)
            f.unlink()


if __name__ == '__main__':
    main()
