"""
Checks a baked creature against the brief (docs/CREATURE_MODELS.md §6, §8, §12) and shows its clips without the game:

    python3 -I tools/creatures/check.py ghoul                                   budgets, the page's stretch, every clip's warnings, the markers against the game's frames
    python3 -I tools/creatures/check.py ghoul --clip walk --frames 0,9,18,27 --views left,front --out walk.png     a clip's frames, the textured body posed
                                                                                (red: what lies inside another part, selfhit.py)

It reads the stages build.py kept (tools/creatures/build/<id>/) and the game's numbers (export_data.mjs). The pictures are for
keying only: a look is judged in the running game (tools/creature_shots.mjs). A form (`PLAN = 'form'`, the bodiless) is held to
formcheck.py's budgets and swung crossings in place of a mesh's; its clips as any model's.
"""

from __future__ import annotations

import argparse
import importlib
import json
import os
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path[:0] = [HERE, os.path.join(HERE, 'creatures')]

import numpy as np  # noqa: E402
from PIL import Image  # noqa: E402

import hitsay  # noqa: E402
import keykit  # noqa: E402
import mesh_ops  # noqa: E402
import preview  # noqa: E402
import selfhit  # noqa: E402

LIMITS = {'standard': {'tris': 2500, 'bones': 128}, 'horror': {'tris': 8000, 'bones': 256}}  # the fewest triangles, and the most bones a vertex's 8-bit index names (2026-12-12); no ceiling on triangles or the page since 2026-12-19 (docs/DECISIONS.md, "No ceilings on quality")


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('creature')
    ap.add_argument('--clip')
    ap.add_argument('--frames', default='0')
    ap.add_argument('--views', default='left,front')
    ap.add_argument('--out')
    ap.add_argument('--skin', default='base')
    ap.add_argument('--size', type=int, default=300)
    ap.add_argument('--look', help="a clip's pictures: the point they are centred on and how many metres across (x,y,z,span; else the creature's VIEW, else 0,0.85,0.15,2.6)")
    ap.add_argument('--work', help='the folder under build/ to read (the creature\'s id): a comparison\'s own (build.py --work)')
    a = ap.parse_args()
    mod = importlib.import_module(a.creature)
    work = os.path.join(HERE, 'build', a.work or a.creature)
    sk = mod.skeleton()
    form = getattr(mod, 'PLAN', '') == 'form'
    soft = bool(getattr(mod, 'MORPHS', None))  # a soft body's morphs are laid on before the bones pose it (morphs.py)
    if form:
        import formcheck
    else:
        d = np.load(os.path.join(work, 'mesh.npz'))
        lod = {k: d[f'{k}0'] for k in ('pos', 'nrm', 'uv', 'ao', 'bi', 'bw', 'tris', 'part')}
        if soft:
            import morphs
            lod['morphs'] = morphs.dense(mod, sk, lod)
            lod['hides'] = morphs.hides(mod)
    weigh = (lambda c: morphs.weights(mod, c, c.frames + 1)) if soft else (lambda c: None)

    if a.clip and form:
        clip = next(c for c in mod.clips(sk) if c.name == a.clip)
        formcheck.picture(mod, sk, clip, [int(f) for f in a.frames.split(',')], a.views.split(','), a.size, a.out or f'{a.clip}.png')
        return
    if a.clip:
        clip = next(c for c in mod.clips(sk) + ([mod.poses(sk)] if hasattr(mod, 'poses') else []) if c.name == a.clip)  # (or the rig at its extremes)
        rot, pos, notes = keykit.solve_clip(mod, sk, clip)
        for line in sorted(notes) + keykit.qa(mod, sk, clip, rot, pos):
            print('WARN', line)
        page = os.path.join(work, f'page_{a.skin}.png')
        tex = np.array(Image.open(page).convert('RGB')) if os.path.exists(page) else np.full((4, 4, 3), 168, np.uint8)  # (a block-out: grey)
        frames = [int(f) for f in a.frames.split(',')]
        views = a.views.split(',')
        sheet = Image.new('RGB', (a.size * len(frames), a.size * len(views)))
        w = weigh(clip)
        import scales
        sc = scales.of(mod, sk, clip, clip.frames + 1)  # (its bones' own swells: None for a creature that names none)
        # The weld and the open rims depend on the rest mesh alone, even for a morphing skin.
        own = selfhit.own_measure(mod)  # (a colossus is measured brought down to a man)
        small_sk, small, _ = selfhit.brought_down(sk, lod, [], own)
        body = selfhit.Body(small_sk, small, list(mod.PARTS))
        for i, f in enumerate(frames):
            mats = sk.skin_matrices({n: rot[f, j] for j, n in enumerate(sk.names)}, {n: pos[f, j] for j, n in enumerate(sk.names)}, None if sc is None else sc[f])
            rest = lod['pos'] + sum(w[f, m] * o for m, o in enumerate(lod['morphs'])) if soft else lod['pos']
            posed = sk.skin(rest, lod['bi'], lod['bw'], mats)
            nrm = mesh_ops.normals(posed, lod['tris'])
            shade = preview.lambert(nrm) * lod['ao'][:, None]
            deep = own * selfhit.inside(small_sk, small, list(mod.PARTS), rot[f], pos[f] / own, None if w is None else w[f], None if sc is None else sc[f], body=body)
            for j, v in enumerate(views):
                if a.look:
                    x, y, z, span = (float(n) for n in a.look.split(','))
                    centre = (x, y, z)
                else:
                    span, centre = getattr(mod, 'VIEW', (2.6, (0.0, 0.85, 0.15)))  # a small body (a swarm's rat) is drawn nearer
                img = preview.raster(posed, lod['tris'], v, a.size, span, centre, shade, tex, lod['uv'])[0]
                sheet.paste(preview.dots(img, deep, v, a.size, span, centre), (i * a.size, j * a.size))
        sheet.save(a.out or f'{a.clip}.png')
        return

    kind = getattr(mod, 'KIND', 'standard')
    lim = LIMITS[kind]
    bad = 0

    def say(ok, text):
        nonlocal bad
        bad += 0 if ok else 1
        print(('ok   ' if ok else 'FAIL ') + text)
    if form:
        ribs = formcheck.budgets(mod, sk, say)
    else:
        tris = [len(d[f'tris{i}']) for i in range(int(d['levels']))]
        members = getattr(mod, 'MEMBERS', {}).get('count', 1)  # a swarm's budget is its members together, each one of the same small model
        whole = [t * members for t in tris]
        say(lim['tris'] <= whole[0], f'triangles {whole}' + (f' ({members} of {tris})' if members > 1 else '') + f' (a {kind} enemy: at least {lim["tris"]}, two lighter levels)')
        say(len(tris) == 3 and tris[1] < tris[0] and tris[2] < tris[1], 'three levels of detail, each lighter')
        say(len(sk.names) <= lim['bones'], f'{len(sk.names)} bones (at most {lim["bones"]})')
        print(f'     a {mod.PAGE} px page')
        per = (lod['bw'] > 0).sum(1)
        say(per.max() <= 4 and abs(lod['bw'].sum(1) - 1).max() < 1e-6, f'at most {per.max()} weights a vertex, each vertex summing to one')
        top = float(lod['pos'][:, 1].max())
        over = getattr(mod, 'OVER', 0.0)  # what its frames paint above its capsule (data: its entity's `model.over`)
        say(top <= mod.HEIGHT + over + 0.02, f'{top:.2f} m tall in its {mod.HEIGHT:.2f} m capsule' + (f' and the {over:.2f} m its frames paint above it' if over else ''))
        low = float(lod['pos'][:, 1].min())
        say(low > -0.02, f'its lowest point {low * 100:.1f} cm from the ground at rest')
        if os.path.exists(os.path.join(work, 'page.json')):
            st = json.load(open(os.path.join(work, 'page.json')))
            # (no cap on the density's spread since 2026-12-19, the author: a part given fewer texels, a broad wing, may lie far under a face)
            print(f"note   texel density {st['least']:.2f} to {st['most']:.2f} of the median ({st['texels_per_metre']:.0f} to the metre)")
            say(st['worst_pull'] < 2.0, f"a triangle's worst pull {st['worst_pull']:.2f} (under 2)")
    game = json.load(open(os.path.join(HERE, 'build', 'game.json'))).get(a.creature) if os.path.exists(os.path.join(HERE, 'build', 'game.json')) else None
    import scales
    has_scales = bool(getattr(mod, 'SCALES', None))
    posed, loops, marks = [], {}, {}
    for clip in mod.clips(sk):
        rot, pos, notes = keykit.solve_clip(mod, sk, clip)
        row = {'rot': rot}
        if soft:
            row['morph'] = weigh(clip)
        if has_scales:
            row['scale'] = scales.of(mod, sk, clip, clip.frames + 1)
        posed.append((clip.name, rot, pos, *selfhit.more_of(row)))
        loops[clip.name], marks[clip.name] = clip.loop, clip.markers
        said = sorted(notes) + keykit.qa(mod, sk, clip, rot, pos)
        say(not said, f'clip {clip.name}: {clip.frames} frames' + (''.join(f'\n       {s}' for s in said)))
        move = game and game['moves'].get(clip.name.split('@')[0])  # (a clip for a later phase of the fight is its move's too: src/data/modelStages.ts)
        if move:
            say(clip.frames == move['frames'], f'  {clip.name} is the move\'s {move["frames"]} frames')
            if 'hit' in move:
                say(clip.markers.get('hit0') == [move['hit']['window'][0]] and clip.markers.get('hit1') == [move['hit']['window'][1]], f'  its strike markers are the hit window {move["hit"]["window"]}')
                anchors = getattr(mod, 'STRIKES', {}).get(clip.name, getattr(mod, 'STRIKES', {}).get(clip.name.split('@')[0]))
                if anchors == ():
                    print('  note   nothing of its body strikes (STRIKES: a wind): it is held to no sphere')
                else:
                    say(bool(anchors), f'  it names what strikes (STRIKES): a blow\'s clip is held to the game\'s hit sphere')
                if anchors:  # what strikes is where the game wounds, on every active frame: the hit sphere goes round its arc as combat.ts hitCentre carries it
                    from rig import qrot
                    hit = move['hit']
                    worst, span = -9.0, hit['window'][1] - hit['window'][0]
                    lead = np.array([getattr(mod, 'MEMBERS', {}).get('lead', [0.0, 0.0])[0], 0.0, getattr(mod, 'MEMBERS', {}).get('lead', [0.0, 0.0])[1]])  # a swarm's first to bite, from its place
                    lead = lead + np.asarray(getattr(mod, 'SHIFT', (0.0, 0.0, 0.0)), float)  # (a body written moved on its capsule: build.py SHIFT)
                    for f in range(hit['window'][0], hit['window'][1] + 1):
                        wq, wp = sk.world({n: rot[f, j] for j, n in enumerate(sk.names)}, {n: pos[f, j] for j, n in enumerate(sk.names)})
                        arc = np.radians(hit['arc'][0] + (hit['arc'][1] - hit['arc'][0]) * (f - hit['window'][0]) / span)
                        centre = np.array([-np.sin(arc) * hit['reach'], hit['height'] - getattr(mod, 'HOVER', 0.0), np.cos(arc) * hit['reach']])  # (its right is -x: yaw 0 faces +z, right = (-cos, sin); a body drawn `HOVER` up strikes that much lower in its own frame)
                        near = 9.0
                        for anchor in anchors:
                            bone, at = mod.ANCHORS[anchor]
                            b = sk.index(bone)
                            near = min(near, float(np.linalg.norm(lead + wp[b] + qrot(wq[b], np.asarray(at) - sk.head[b]) - centre) - hit['radius']))
                        worst = max(worst, near)
                    say(worst <= 0.15, f'  its {" or ".join(anchors)} is within the hit sphere on every active frame (at its worst {worst * 100:+.0f} cm from the sphere\'s surface; 15 cm allowed)')
    import seams  # the seams the test holds (build.py stops on them before the self-hit pass)
    torn = seams.faults([{'name': n, 'rot': r, 'loop': loops[n], 'markers': marks[n]} for n, r, *_ in posed], (game or {}).get('moves', {}), sk.names, getattr(mod, 'STAGES', None), getattr(mod, 'ADRIFT', None))
    say(not torn, 'the clips hold together: no snap, loops closed, each from and to the carried pose or its chain' + ''.join(f'\n       {b}' for b in torn))
    if form:  # no ribbon through another, swung (formcheck.py); the self-hit gate measures a skin, which a form has not
        formcheck.crossings(work, mod, sk, ribs, say)
    elif hasattr(mod, 'ribbons'):  # a body's veils over it (formveil.py): held as a form's are
        import formcheck as veilcheck
        veilcheck.crossings(work, mod, sk, mod.ribbons(sk), say)
    cloth, soft = tuple(getattr(mod, 'CLOTH', ())), tuple(getattr(mod, 'SOFT_PARTS', ()))
    for name, pairs in ([] if form else selfhit.measure_kept(work, sk, selfhit.firm(mod, lod), list(mod.PARTS), posed, cloth=cloth, soft=soft, own=selfhit.own_measure(mod)).items()):  # nothing passes through its own body (§12)
        loose = set(getattr(mod, 'LOOSE_PARTS', ()))  # (2026-12-20: said and left out, as build.py does; before, this called them faults)
        unseen = [k for k, r in pairs.items() if set(k) & loose and r[0] > selfhit.limit(k, cloth, soft)]
        if unseen:
            print(f'  NOTE {name}: {len(unseen)} pairs with a loose part pass in (LOOSE_PARTS: unseen in play, not a fault)')
        pairs = {k: r for k, r in pairs.items() if not set(k) & loose}
        lines = hitsay.say(name, pairs, cloth, soft)
        if hitsay.said(name):  # (a death, a change of phase: its worst frames said, no fault)
            print('  NOTE nothing inside, advisory: ' + '\n       '.join(lines))
            continue
        say(not hitsay.fails(name, pairs, cloth, soft), 'nothing inside: ' + '\n       '.join(lines))
    for name, anchor in getattr(mod, 'LOOSES', {}).items():  # a thing thrown leaves the hand where the simulation looses its bolt (systems/projectiles.ts launch), on that frame
        move = game and game['moves'].get(name)
        clip = next((c for c in mod.clips(sk) if c.name == name), None)
        if not move or not clip or 'volley' not in move:
            say(False, f'{name} looses from {anchor}, but it is no move with a volley and a clip')
            continue
        from rig import qrot
        rot, pos, _ = keykit.solve_clip(mod, sk, clip)
        f = move['volley']['frame']
        wq, wp = sk.world({n: rot[f, j] for j, n in enumerate(sk.names)}, {n: pos[f, j] for j, n in enumerate(sk.names)})
        bone, at = mod.ANCHORS[anchor]
        b = sk.index(bone)
        v = move['volley']
        leaves = (np.add(v.get('at', [0.0, 0.0, 0.0]), v.get('reach', [0.0, 0.0, 0.0])) if 'at' in v or 'reach' in v  # (its own place on the body: 2026-12-14)
                  else [0.0, game.get('aim') or game['height'] * 0.6, game['radius'] + 0.3])
        leaves = np.asarray(leaves, float) - [0.0, getattr(mod, 'HOVER', 0.0), 0.0]  # (the bolt leaves in the ground's frame; a body drawn `HOVER` up looses it that much lower in its own: 2026-12-21, the night-gaunt)
        off = wp[b] + qrot(wq[b], np.asarray(at) - sk.head[b]) + np.asarray(getattr(mod, 'SHIFT', (0.0, 0.0, 0.0)), float) - leaves  # (build.py SHIFT)
        gap = float(np.linalg.norm(off))
        say(clip.markers.get('loose') == [f] and gap <= 0.15, f'{name}: its {anchor} is {gap * 100:.0f} cm from where the bolt leaves on frame {f} (15 cm allowed; off by {np.round(off, 2).tolist()}), and the clip marks it')
    if game:
        keyed = [c.name for c in mod.clips(sk)]
        table = getattr(mod, 'BORROWS', {})
        loose = [m for m in game['moves'] if m not in keyed and m not in table]
        say(not loose, 'every move of the game is keyed or declared borrowed' + (f': {", ".join(loose)} is neither' if loose else ''))
        for move, clip in table.items():
            print(f'note   {move} plays the clip of {clip} (borrowed: not its own yet)')
    print('clean' if not bad else f'{bad} to mend')
    sys.exit(1 if bad else 0)


if __name__ == '__main__':
    main()
