"""
Builds a creature's model and bakes it for the game (docs/CREATURE_MODELS.md):

    python3 -I tools/creatures/build.py ghoul [--grey] [--redo mesh,paint,clips] [--sheet out.png] [--module] [--only a,b] [--stop]

clay (creatures/<id>.py) -> a dense mesh -> Blender: the triangle budget, the UVs, two lighter levels of detail -> weights and
occlusion -> the texture pages (paint.py) -> the clips (keykit.py) -> public/creatures/models/<id>.s7m. Each stage is kept in
tools/creatures/build/<id>/ (gitignored) and made again only when asked (`--redo`) or missing. `--grey` bakes the block-out: the
mesh in one flat grey, for judging the silhouette in the game before any detail. Needs `pip install bpy numpy pillow scipy`.
After the seams, capcheck.py foretells the self-hit pass on capsules (advisory; `--stop` ends the build on a deep fault). `--only
a,b` solves and measures those clips alone, against the built mesh, keeping the others' kept results, and writes no model.
"""

from __future__ import annotations

import argparse
import importlib
import json
import os
import sys
import time

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path[:0] = [HERE, os.path.join(HERE, 'creatures')]

import numpy as np  # noqa: E402

import mesh_ops  # noqa: E402
from capfit import capsules  # noqa: E402,F401  (the parts' capsules: capfit.py, which capcheck.py and chainapart.py read too)
import preview  # noqa: E402
import s7m  # noqa: E402
import sdf  # noqa: E402

ROOT = os.path.dirname(os.path.dirname(HERE))
OUT = os.path.join(ROOT, 'public', 'creatures', 'models')
STEP = 0.012  # the clay's grid, metres


# How the build does the stages that have more than one way (2026-12-02, the author: the charts' unwrap is the default; judged in
# the game, docs/CREATURE_MODELS.md "What a full Blender adds"). `--alt unwrap=smart66,pack=skyline` is the first ghoul's way.
WAYS = {'unwrap': 'charts', 'pack': 'blender'}


def log(*a):
    print(*a, flush=True)


def build_mesh(mod, work, alt=None):
    """The three levels of detail, each with positions, normals, uvs, occlusion, bones, weights and parts."""
    sk, clay = mod.skeleton(), mod.clay()
    alt = {**WAYS, **getattr(mod, 'WAYS', {}), **(alt or {})}  # the build's own ways (or the creature's: its `WAYS`), and another asked for by name to compare (mesh_alt.py)
    import mesh_alt
    t = time.time()
    step = getattr(mod, 'STEP', STEP)  # a small body (a swarm's rat) asks a finer grid of its own
    if hasattr(mod, 'body'):  # a body given whole (generated with Tripo AI: tripo.py), not grown from clay
        points, quads = mod.body()
    else:
        field, origin = sdf.field_of(clay, step)
        points, quads = sdf.surface_nets(field, origin, step)
    log(f'  clay: {len(points)} points, {len(quads)} quads ({time.time() - t:.1f} s)')
    extra_tris = getattr(mod, 'EXTRA_TRIS', 0)
    if 'mesh' in alt:
        body_p, body_t = mesh_alt.decimate(alt['mesh'], points, quads, mod.TRIS[0] - extra_tris, sk, clay, smooth=2)
    elif hasattr(mod, 'few'):  # a body whose module lays its triangles itself (hoses that must bend: hose_mesh.py)
        body_p, body_t = mod.few(mod.TRIS[0] - extra_tris)
    elif hasattr(mod, 'spare'):  # more of the budget where the eye goes (a face, the fingers): the creature names the points (mesh_ops.decimate)
        owner = _weigh(sk, points, clay, quads)[2]
        body_p, body_t = mesh_ops.decimate(points, quads, mod.TRIS[0] - extra_tris, smooth=2, spare=mod.spare(sk, points, owner),
                                           first=getattr(mod, 'SPARE_FIRST', 2.0))  # (how much is spared: mesh_ops.decimate)
    else:
        body_p, body_t = mesh_ops.decimate(points, quads, mod.TRIS[0] - extra_tris, smooth=2)
    extras = mod.extras(sk, body_p, body_t) if hasattr(mod, 'extras') else []  # pieces made by hand on the finished body: a crest, rags
    assert sum(len(e['tris']) for e in extras) <= extra_tris, 'more added triangles than EXTRA_TRIS allows'
    extra_tris = sum(len(e['tris']) for e in extras)
    # the body and its added pieces unwrapped together, so they share the page
    all_p, all_t, bone_of, blend_of = [body_p], [body_t], [np.full(len(body_p), -1)], [np.full((len(body_p), 2, 2), -1.0)]
    at = len(body_p)
    for e in extras:
        all_p.append(e['points'])
        all_t.append(e['tris'] + at)
        bone_of.append(np.array([sk.index(b) if b else -1 for b in e['bones']]))  # (no bone named: weighted from the clay, as the body is)
        blend_of.append(_blend(sk, e))
        at += len(e['points'])
    P, T, fixed = np.concatenate(all_p), np.concatenate(all_t), np.concatenate(bone_of)
    boost = None
    if hasattr(mod, 'DENSITY'):  # more texels where it is looked at: by the bone a triangle's clay belongs to
        owner = _weigh(sk, P, clay, T)[2]
        owner[fixed >= 0] = fixed[fixed >= 0]
        per_bone = np.array([mod.DENSITY.get(n, 1.0) for n in sk.names])
        boost = per_bone[owner][T].mean(1)
        if hasattr(mod, 'seen'):  # and less where nobody can look: how much of its due each triangle gets
            boost = boost * mod.seen(P, T)
    if hasattr(mod, 'twins'):  # one piece laid many times has one place on the page (mesh_alt.shared)
        P2, T2, corner_uv = mesh_alt.shared(alt, P, T, mod.twins(P, T), boost=boost, body=(mod, sk, clay, fixed))
    else:
        P2, T2, corner_uv = mesh_alt.unwrap(alt, P, T, boost=boost, body=(mod, sk, clay, fixed)) if 'unwrap' in alt or 'pack' in alt else mesh_ops.unwrap(P, T, boost=boost)
    assert len(P2) == len(P) and (T2 == T).all(), 'the unwrap reordered the mesh'
    nb = len(body_t)
    part_of_bone = np.zeros(len(sk.names), np.uint8)
    for i, (name, bones) in enumerate(mod.PARTS.items()):
        part_of_bone[[sk.index(b) for b in bones]] = i
    lods = []
    for level, target in enumerate(mod.TRIS):
        if level == 0:
            p, tris, cuv = P, T, corner_uv
            fix, two = fixed, np.concatenate(blend_of)
        else:
            if hasattr(mod, 'lighter'):  # a body that thins its own far levels (Rhan-Tegoth's fur, a strand at a time)
                bp, bt, buv = mod.lighter(level, body_p, body_t, corner_uv[:nb], target - extra_tris)
            else:
                bp, bt, buv = mesh_ops.lighter(body_p, body_t, corner_uv[:nb], target - extra_tris,
                                               level not in getattr(mod, 'ACROSS_SEAMS', ()), level in getattr(mod, 'CLOSED', ()))
            p = np.concatenate([bp] + all_p[1:])
            shift = len(bp) - len(body_p)
            tris = np.concatenate([bt] + [t + shift for t in all_t[1:]])
            cuv = np.concatenate([buv, corner_uv[nb:]])
            fix = np.concatenate([np.full(len(bp), -1)] + bone_of[1:])
            two = np.concatenate([np.full((len(bp), 2, 2), -1.0)] + blend_of[1:])
        smooth = mesh_ops.normals(p, tris)
        bi, bw, owner = _weigh(sk, p, clay, tris)
        if 'weights' in alt:
            import weights_alt
            bi, bw = weights_alt.weights(alt['weights'], sk, p, tris, bi, bw, fix < 0)
        rigid = fix >= 0
        bi[rigid] = 0
        bi[rigid, 0] = fix[rigid]
        bw[rigid] = [1.0, 0.0, 0.0, 0.0]
        shared = two[:, 1, 0] >= 0  # a point of cloth on two bones (drape.py): each by how near it is
        bi[shared, 0], bi[shared, 1] = two[shared, 0, 0], two[shared, 1, 0]
        bw[shared, 0], bw[shared, 1] = two[shared, 0, 1], two[shared, 1, 1]
        owner[rigid] = fix[rigid]
        open_ = mesh_ops.occlusion(p, smooth, tris)
        if getattr(mod, 'SHADED_CARRIED', False):  # (a body carried far from how it was made, its arms folded: what is open to the light as made or as carried is not dark in the other)
            rot, pos, _ = mod.solve(sk, mod.base(sk))
            seen = sk.skin(p, bi, bw, sk.skin_matrices(rot, pos))
            open_ = np.maximum(open_, mesh_ops.occlusion(seen, mesh_ops.normals(seen, tris), tris))
        ao = 0.5 + 0.5 * open_  # (half of it: the texture carries its own shade, and the game's lights the rest)
        ao[rigid] = np.maximum(ao[rigid], 0.75)
        source, uv, out_tris = mesh_ops.split_corners(p, tris, cuv)
        lods.append({'pos': p[source], 'nrm': smooth[source], 'uv': uv, 'ao': ao[source], 'bi': bi[source], 'bw': bw[source],
                     'part': part_of_bone[owner[source]], 'tris': out_tris})
        log(f'  lod {level}: {len(out_tris)} triangles, {len(source)} vertices, {len(p)} points')
    np.savez(os.path.join(work, 'mesh.npz'), **{f'{k}{i}': v for i, lod in enumerate(lods) for k, v in lod.items()}, levels=len(lods))
    return lods


def _weigh(sk, points, clay, faces):
    """A skeleton's weights of a mesh's points; given its faces too when it asks for them (`MESHED`: a body joined of pieces before
    the collapse, each point weighted by the piece its whole connected part lies on, as wilbur_whateley.py's)."""
    if getattr(sk, 'MESHED', False):
        return sk.weights(points, clay, faces=faces)
    return sk.weights(points, clay)


def _blend(sk, e):
    """A hand-made piece's points that ride two bones (drape.py's `blend`): (bone, weight) twice a point, or -1 where it rides one."""
    out = np.full((len(e['points']), 2, 2), -1.0)
    for i, b in enumerate(e.get('blend') or []):
        if len(b) == 2:
            out[i] = [(sk.index(b[0][0]), b[0][1]), (sk.index(b[1][0]), b[1][1])]
    return out


def load_mesh(work):
    d = np.load(os.path.join(work, 'mesh.npz'))
    return [{k: d[f'{k}{i}'] for k in ('pos', 'nrm', 'uv', 'ao', 'bi', 'bw', 'part', 'tris')} for i in range(int(d['levels']))]


def grey_page(size=16):
    return np.array([[150, 150, 146, 0]], np.uint8), np.zeros((size, size), np.uint8)


def borrows(mod, clips):
    """The moves that play another move's clip, as the creature declares them: every move of the game is keyed or named, and none is both."""
    table = dict(getattr(mod, 'BORROWS', {}))
    path = os.path.join(HERE, 'build', 'game.json')
    moves = json.load(open(path)).get(mod.ID, {}).get('moves', {}) if os.path.exists(path) else {}
    for move in moves:
        if move not in clips and move not in table:
            raise SystemExit(f'{mod.ID}: the move {move} has no clip and is not in BORROWS: it would play another blow\'s clip unsaid')
    for move, clip in table.items():
        if move in clips or clip not in clips:
            raise SystemExit(f'{mod.ID}: BORROWS {move} -> {clip}: {"it has its own clip now" if move in clips else "there is no such clip"}')
    return table


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('creature')
    ap.add_argument('--grey', action='store_true', help='the block-out: no texture')
    ap.add_argument('--redo', default='', help='stages to make again: mesh,paint,clips (or all)')
    ap.add_argument('--sheet', help='write a quick four-view sheet of the mesh here')
    ap.add_argument('--module', action='store_true', help='also write the bytes as a module, to measure it (build/<id>/model.ts)')
    ap.add_argument('--out', default=OUT)
    ap.add_argument('--alt', default='', help='another way to do a stage, to compare: mesh=..,unwrap=..,pack=..,weights=.. (mesh_alt.py); unnamed stages are done as WAYS says')
    ap.add_argument('--work', help='the folder under build/ its stages are kept in (the creature\'s id): a comparison keeps its own')
    ap.add_argument('--only', default='', help='these clips alone (a,b): solved afresh and measured by the self-hit pass, the others\' results kept; nothing written (hitonly.py)')
    ap.add_argument('--stop', action='store_true', help='stop before the self-hit pass if the capsules (capcheck.py) find a deep fault')
    a = ap.parse_args()
    mod = importlib.import_module(a.creature)
    work = os.path.join(HERE, 'build', a.work or a.creature)
    os.makedirs(work, exist_ok=True)
    redo = set(a.redo.split(',')) if a.redo else set()
    if 'all' in redo:
        redo = {'mesh', 'paint', 'clips'}
    if mod.PLAN == 'form' and (a.only or a.stop):  # formhit.py measures a form, whole; a full form build writes its model
        raise SystemExit(f'{a.creature} is a form: --only and --stop are for skinned bodies (formbuild.py measures and writes a form whole)')
    if mod.PLAN == 'form':  # the bodiless: no mesh, its layers (formbuild.py)
        import formbuild
        a.redo_set = redo
        return formbuild.build(mod, a, work, a.out, borrows, log)
    sk, clay = mod.skeleton(), mod.clay()

    if 'mesh' in redo or not os.path.exists(os.path.join(work, 'mesh.npz')):
        log('mesh')
        alt = dict(part.split('=', 1) for part in a.alt.split(',') if part)
        if set(alt) - {'mesh', 'unwrap', 'pack', 'weights'}:
            raise SystemExit(f'--alt knows mesh, unwrap, pack and weights, not {sorted(alt)}')
        lods = build_mesh(mod, work, alt)
        redo.add('paint')
    else:
        lods = load_mesh(work)
    if a.only:  # a few clips measured, nothing made (hitonly.py)
        import hitonly
        return hitonly.run(mod, sk, lods, work, [n for n in a.only.split(',') if n], a.stop, log)

    if a.sheet:
        l0 = lods[0]
        span, centre = getattr(mod, 'VIEW', (2.2, (0.0, 0.95, 0.0)))  # a small body (a swarm's rat) is drawn nearer
        preview.sheet(l0['pos'], l0['tris'], l0['nrm'], size=360, tint=l0['ao'][:, None], span=span, centre=centre).save(a.sheet)

    blob = s7m.Blob()
    shift = np.asarray(getattr(mod, 'SHIFT', (0.0, 0.0, 0.0)), float)  # the whole body moved on its capsule as it is written (its mesh, bones,
    # anchors and capsules): a body built off its middle, brought where a blade from its front can meet it (docs/CREATURE_MODELS.md §8)
    assert not (shift.any() and (getattr(mod, 'MORPHS', None) or hasattr(mod, 'DRAPE'))), 'SHIFT moves no morph or drape: not with them'
    written = [dict(l, pos=l['pos'] + shift) for l in lods]
    lo = np.min([l['pos'].min(0) for l in written], 0) - 0.002
    hi = np.max([l['pos'].max(0) for l in written], 0) + 0.002
    box = [round(float(v), 5) for v in (*lo, *hi)]
    meta = {
        'id': mod.ID, 'plan': mod.PLAN, 'height': mod.HEIGHT, 'radius': mod.RADIUS, 'box': box,
        'bones': [{'name': n, 'parent': sk.parent[i], 'at': [round(float(v), 5) for v in sk.head[i] + shift]} for i, n in enumerate(sk.names)],
        'anchors': [{'name': n, 'bone': sk.index(b), 'at': [round(float(v), 5) for v in np.add(at, shift)] if shift.any() else list(at)} for n, (b, at) in mod.ANCHORS.items()],
        'chains': [{**c, 'bones': [sk.index(b) for b in c['bones']]} for c in getattr(mod, 'CHAINS', [])],
    }
    if hasattr(mod, 'DRAPE'):  # a long garment hung as cloth (drape.py; render/models/modelDrape.ts), or a list of them (two robed men in one body)
        worn = mod.DRAPE if isinstance(mod.DRAPE, list) else [mod.DRAPE]
        meta['drapes'] = [{**d, 'columns': [[sk.index(b) for b in c] for c in d['columns']], 'legs': [sk.index(b) for b in d['legs']]} for d in worn]
    if mod.PLAN == 'swarm':  # how many fill the swarm's capsule, how they scatter, each one's place and phase (render/models/modelSwarm.ts)
        meta['members'] = mod.MEMBERS
    if hasattr(mod, 'CADENCE'):  # the most gait cycles a second it is played at (render/models/modelPlayer.ts): past it a small body's feet glide
        meta['cadence'] = mod.CADENCE
    if hasattr(mod, 'SETTLE'):  # seconds each bone takes to go over as it sets off or stops (render/models/modelPlayer.ts): a coil unwinding
        meta['settle'] = [round(float(mod.SETTLE.get(b, 0.0)), 3) for b in sk.names]
    if hasattr(mod, 'RUN'):  # the speeds over which its walk becomes its run, if not a man's (MODEL_PLAY.run)
        meta['run'] = list(mod.RUN)
    if hasattr(mod, 'TURN_STEPS'):  # the bones that shuffle round as its turn loop's while a blow turns it on the spot (render/models/modelPlayer.ts)
        meta['steps'] = [sk.index(b) for b in mod.TURN_STEPS]
    if hasattr(mod, 'TRACK'):  # a body held at its post's yaw: the bones that come round to its facing, each its share, within its arc (render/models/modelTrack.ts)
        meta['track'] = {'arc': mod.ARC, 'bones': [[sk.index(b), share, clip] for b, share, clip in mod.TRACK]}
    if hasattr(mod, 'globes'):  # a body of globes: each bone's three swells are its size, its light and what stands in it (src/render/shaders/globes.ts)
        meta['globes'] = mod.globes(sk)
    if hasattr(mod, 'whirl'):  # what stands in a hollow of it (src/render/shaders/whirl.ts)
        meta['whirl'] = mod.whirl(sk)
    if hasattr(mod, 'BEYOND'):  # an opening on somewhere else that one of its bones carries, and what each part is to it (render/models/modelBeyond.ts)
        meta['beyond'] = mod.BEYOND
        assert set(mod.BEYOND['parts']) | {mod.BEYOND['into']} <= set(mod.PARTS), 'BEYOND names parts it has not'
    if hasattr(mod, 'GLEAM'):  # a light it carries in a thing of its own: the bone that tells of it, the part lit from within, how big (render/models/modelGleam.ts)
        meta['gleam'] = mod.GLEAM
        assert mod.GLEAM['light'] in sk.names and mod.GLEAM['light'] in mod.SCALES and mod.GLEAM['part'] in mod.PARTS, 'GLEAM names what it has not'
    if hasattr(mod, 'ADRIFT'):  # what goes its own way about it, in a loop of its own on a clock of its own (render/models/modelAdrift.ts)
        meta['adrift'] = mod.ADRIFT
    if hasattr(mod, 'unseen'):  # a body never seen whole: the parts not drawn but when a clip shows them, and each clip's showings (render/models/modelShows.ts)
        meta['unseen'] = mod.unseen()
    caps = capsules(mod, sk, clay)
    import formveil  # veils over the body (a form's ribbons beside its mesh): their capsules, their page, their meta (formveil.py)
    veiled = formveil.has(mod)
    if veiled:
        caps = formveil.capsules(mod, sk, caps)
    meta['sever'] = dict(getattr(mod, 'SEVER', {}))
    assert len(mod.PARTS) <= 64 and set(meta['sever']) <= set(mod.PARTS), 'at most 64 parts (SKIN_PARTS.most; twenty until 2026-12-12), and only a part is severed'
    if shift.any():
        caps = {b: [*(round(float(v), 4) for v in np.add(c[:3], shift)), *(round(float(v), 4) for v in np.add(c[3:6], shift)), c[6]] for b, c in caps.items()}
    meta['parts'] = [{'name': n, 'bones': [sk.index(b) for b in bones], 'capsules': [[sk.index(b), *caps[b]] for b in bones if b in caps]} for n, bones in mod.PARTS.items()]
    meta['lods'] = [s7m.mesh_block(blob, l, box) for l in written]
    if getattr(mod, 'MORPHS', None):  # a soft body's surface (morphs.py): sparse offsets for each level, weighted by its clips
        import morphs
        meta['morphs'] = morphs.block(blob, mod, sk, lods)
        lods[0]['morphs'] = morphs.dense(mod, sk, lods[0])
        lods[0]['hides'] = morphs.hides(mod)
        if getattr(mod, 'HIDES', None):  # parts a morph puts away: struck nowhere while it does (hurt_bake.mjs)
            assert all(set(parts) <= set(mod.PARTS) and into in mod.PARTS for parts, into in mod.HIDES.values()), 'HIDES names parts it has not'
            meta['hides'] = {m: {'parts': list(parts), 'into': into} for m, (parts, into) in mod.HIDES.items()}
    if getattr(mod, 'STAGES', None):  # the clips played only in a later phase of its fight, or across a change (src/data/modelStages.ts)
        meta['stages'] = {name: list(ends) for name, ends in mod.STAGES.items()}

    if a.grey:
        palette, texels = grey_page()
        meta['pages'] = [s7m.page_block(blob, 'grey', palette, texels)]
        meta['skins'] = {'base': [0]}
    else:
        import paint
        pages = paint.pages(mod, sk, lods, work, redo='paint' in redo)
        meta['pages'] = [s7m.page_block(blob, name, pal, tex) for name, pal, tex in pages]
        turn = getattr(mod, 'TURN', None)  # a page a morph turns the skin to ({page, morph, from, reach}): painted as a skin is, but no variant's (modelMorphs.ts morphTurn)
        meta['skins'] = {name: [i] for i, (name, _, _) in enumerate(pages) if not turn or name != turn['page']}
        if turn:
            assert turn['morph'] in mod.MORPHS, 'TURN names a morph it has not'
            meta['turn'] = {**turn, 'page': [name for name, _, _ in pages].index(turn['page'])}
        own = getattr(mod, 'OWN_MATTER', False)  # its page's own colour (paint.matter): what the game tones it from, not its sprite's, and what its wounds throw
        if own:  # (or a colour it names: two bodies that share a cloth are toned alike, high_priest_cloth.MATTER)
            meta['matter'] = paint.matter(lods[0], *pages[0][1:]) if own is True else [round(float(v), 3) for v in own]
        if getattr(mod, 'LINED', False):  # garments with nobody to be seen in them: their insides are drawn too (shaders/skin.ts SKIN_LINED)
            meta['lined'] = True

    if veiled:
        ribs, _ = formveil.block(mod, sk, blob, meta, a.grey, work, log)
    import keykit
    clips = keykit.bake(mod, sk, work, redo='clips' in redo)
    meta['borrows'] = borrows(mod, [c['name'] for c in clips])
    import seams  # the test's seams first, in seconds: a fault stops the build before the self-hit pass
    path = os.path.join(HERE, 'build', 'game.json')
    bad = seams.faults(clips, json.load(open(path)).get(mod.ID, {}).get('moves', {}) if os.path.exists(path) else {}, sk.names, getattr(mod, 'STAGES', None), getattr(mod, 'ADRIFT', None))
    if bad:
        print('\n'.join('  FAIL ' + line for line in bad), flush=True)
        raise SystemExit(f'{mod.ID}: the clips do not hold together (above; tests/creatureModels.test.ts would refuse them): nothing written')
    import foley
    import weigh  # a great body's blows on the frames its mass needs (weigh.py), and its sounds and landings marked on them (foley.py): what follows measures the poses, which are the same
    meta['clips'] = [keykit.clip_block(blob, sk, c) for c in foley.marked(mod.ID, meta, blob, weigh.laid_out(mod.ID, meta, blob, clips))]
    import capcheck  # the self-hit pass foreseen by the capsules, in seconds: advisory (it never writes the record), but `--stop` heeds it
    cloth = tuple(getattr(mod, 'CLOTH', ()))
    _, deep = capcheck.check(mod, sk, capsules(mod, sk, clay), lods[0], [(c['name'], c['rot'], c['pos']) for c in clips], cloth, log=log)
    if a.stop and deep:
        raise SystemExit(f'{mod.ID}: the capsules find deep faults in {", ".join(deep)} (above; capcheck.py): the self-hit pass is not run and nothing is written (--stop)')
    import selfhit  # nothing passes through its own body (§12): every frame of every clip measured, the bytes' digest kept beside it, a clip at a time
    soft = tuple(getattr(mod, 'SOFT_PARTS', ()))  # (the chains of one soft part give each other as cloth gives)
    hit = selfhit.measure_kept(work, sk, selfhit.firm(mod, lods[0]), list(mod.PARTS), [(c['name'], c['rot'], c['pos'], *selfhit.more_of(c)) for c in clips], cloth=cloth, soft=soft, own=selfhit.own_measure(mod))
    import hitsay  # (what it found judged: a touch too brief to see is a note; a death only said)
    loose = set(getattr(mod, 'LOOSE_PARTS', ()))  # parts whose passing into the body cannot be seen in play (a score of thin feelers): said,
    # never a fault (the author, 2026-12-19: "don't get hung up on clipping things that are unnoticeable anyway like the feelers")
    if loose:
        for name, pairs in hit.items():
            seen = [(k, r) for k, r in pairs.items() if set(k) & loose and r[0] > selfhit.limit(k, cloth, soft)]
            if seen:
                k, r = max(seen, key=lambda kr: kr[1][0])
                print(f'  NOTE {name}: {len(seen)} pairs with a loose part pass in, the deepest {k[0]} and {k[1]} {100 * r[0]:.1f} cm on frame {r[1]}', flush=True)
        hit = {n: {k: r for k, r in pairs.items() if not set(k) & loose} for n, pairs in hit.items()}
    meta['selfHit'] = hitsay.record(hit, blob.bytes(), cloth, soft)
    if loose:
        meta['selfHit']['loose'] = sorted(loose)
    if selfhit.own_measure(mod) != 1.0:  # (a colossus measured by its own: its metres to one of the gate's)
        meta['selfHit']['own'] = round(selfhit.own_measure(mod), 4)
    crossed = formveil.hit(mod, sk, ribs, clips, meta, work) if veiled else {}

    data = s7m.pack(meta, blob)
    os.makedirs(a.out, exist_ok=True)
    path = os.path.join(a.out, f'{mod.ID}.s7m')
    open(path, 'wb').write(data)
    log(f'{path}: {len(data)} bytes ({sum(l["tris"].shape[0] for l in lods)} triangles over {len(lods)} levels, {len(sk.names)} bones, {len(clips)} clips)')
    if not a.grey and 'globes' not in meta:  # (a body of globes wears no picture: src/render/shaders/globes.ts)
        log(f'it has only its small page on: python3 -I tools/creatures/wear.py {mod.ID} dresses it in its pictures, and hurt_bake.mjs comes after that')
    if a.module:
        open(os.path.join(work, 'model.ts'), 'w').write(s7m.as_module(data, 'MODEL'))
    json.dump({k: v for k, v in meta.items() if k not in ('lods', 'pages', 'clips')}, open(os.path.join(work, 'meta.json'), 'w'), indent=1)
    for name in filter(hitsay.said, hit):  # (said, its worst frames with it, but no fault)
        lines = hitsay.say(name, hit[name], cloth, soft)
        if len(lines) > 1:
            print('\n'.join('  NOTE ' + line for line in lines), flush=True)
    if meta['selfHit']['faults']:
        for name, pairs in hit.items():
            if hitsay.fails(name, pairs, cloth, soft):
                print('\n'.join('  FAIL ' + line for line in hitsay.say(name, pairs, cloth, soft)), flush=True)
        raise SystemExit(f'{mod.ID}: parts pass into each other (above; check.py --clip <name> --frames <f> draws them red): the file is written to be '
                         'looked at, and tests/modelSelfHit.test.ts refuses it')
    formveil.refuse(mod, crossed)


if __name__ == '__main__':
    main()
