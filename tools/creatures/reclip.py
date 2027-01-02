"""
Clips added to, or made again in, a model that is already shipped (2026-12-23), where its body cannot be built (a Tripo body is on
the author's account and not in the repository) or need not be:

    python3 -I tools/creatures/reclip.py <id> --clips arrive [--dry] [--no-hit] [--sheet out.png [--frames 0,40,80] [--views q34,front] [--span 4]]
    python3 -I tools/creatures/reclip.py <id> --prove idle,phase        solves clips it has already and says how far they lie from it

The creature's module gives its skeleton and its clips as it does to build.py; its mesh, weights, morphs, pages and every other clip are
the shipped file's own bytes. The named clips are solved (keykit.solve_clip), held to the seams (seams.py) and to the self-hit pass
(selfhit.py) on the shipped skin, key-reduced and written after the others, or in the place of the clip they replace; the self-hit
record keeps what the other clips were found to do and takes the new clips' own. A body that is not here is stood in for by the shipped
skin (stand_ins.py); --prove says how near a module then comes to the clips it made. The bodiless (`PLAN = 'form'`) are made by build.py.
"""

from __future__ import annotations

import argparse
import hashlib
import importlib
import json
import os
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path[:0] = [HERE, os.path.join(HERE, 'creatures')]

import numpy as np  # noqa: E402

import capfit  # noqa: E402
import keykit  # noqa: E402
import s7m  # noqa: E402
import stand_ins  # noqa: E402
from rig import IDENT, qinv, qmul, slerp  # noqa: E402

SAME = 2e-3  # metres (or a share of a great body's height, 1e-3 of it): how far a bone may stand from where the shipped model has it


def path_of(mod):
    return os.path.join(capfit.MODELS, f'{mod.ID}.s7m')


def load(name):
    """The module, its skeleton, and the shipped model it is held to: (mod, sk, meta, blob, lod)."""
    path = os.path.join(capfit.MODELS, f'{name}.s7m')
    meta, blob = s7m.unpack(open(path, 'rb').read())
    lod = s7m.lod(meta, blob, 0)
    stand_ins.lay(name, meta, lod)
    mod = importlib.import_module(name)
    sk = mod.skeleton()
    shift = np.asarray(getattr(mod, 'SHIFT', (0.0, 0.0, 0.0)), float)
    lod['pos'] = lod['pos'] - shift  # (written moved on its capsule: build.py `SHIFT`)
    theirs = [b['name'] for b in meta['bones']]
    if theirs != list(sk.names):
        raise SystemExit(f'{name}: the module\'s bones are not the shipped model\'s')
    settle(mod, sk, [np.asarray(b['at'], float) - shift for b in meta['bones']], [b['parent'] for b in meta['bones']])
    if meta.get('morphs'):
        lod['morphs'] = dense(meta, blob, 0)
        import morphs
        lod['hides'] = morphs.hides(mod)
    return mod, sk, meta, blob, lod


def settle(mod, sk, heads, parents):
    """The module's bones laid where the shipped model has them: a rig that reads some of its joints off its body (a tentacle's root on
    the mass, an eye in it) read them off the stand-in. Prove such a module (--prove) before a clip of it is written."""
    was = [np.array(h, float) for h in sk.head]
    off = max(float(np.linalg.norm(a - b)) for a, b in zip(was, heads))
    if off <= max(SAME, 1e-3 * mod.HEIGHT) and parents == list(sk.parent):
        return
    print(f'{mod.ID}: its joints settled where the shipped model has them (up to {off * 100:.0f} cm)')
    kids = {i: sk.children(i) for i in range(len(was))}
    for i, name in enumerate(sk.names):
        if name in sk.tail:
            at = next((k for k in kids[i] if np.linalg.norm(sk.tail[name] - was[k]) < 1e-6), None)
            sk.tail[name] = heads[at].copy() if at is not None else sk.tail[name] + heads[i] - was[i]
    sk.head, sk.parent = [h.copy() for h in heads], list(parents)
    mod.skeleton = lambda: sk


def dense(meta, blob, level):
    """The shipped morphs' offsets at every point of a level (V, 3) each, as morphs.dense gives a build's."""
    b, n, out = bytes(blob), meta['lods'][level]['verts'], []
    for m in meta['morphs']:
        row = m['lods'][level]
        k, d = row['n'], np.zeros((n, 3))
        if k:
            at = np.frombuffer(b, '<u2', k, row['idx']).astype(int)
            d[at] = np.frombuffer(b, '<i2', k * 3, row['d']).reshape(k, 3) / 32767.0 * row['scale']
        out.append(d)
    return out


def tracks(meta, blob, sk, clip):
    """A shipped clip's frames, read back: (rot (F+1, B, 4), pos (F+1, B, 3), morph (F+1, M), scale (F+1, B, 3) or None)."""
    b, n = bytes(blob), clip['frames'] + 1
    rot = np.tile(IDENT, (n, len(sk.names), 1))
    pos = np.zeros((n, len(sk.names), 3))
    morph = np.zeros((n, len(meta.get('morphs', []))))
    scale = None
    for t in clip['tracks']:
        k = t['keys']
        times = np.frombuffer(b, '<u2', k, t['times']).astype(int)
        wide = {'rot': 4, 'morph': 1}.get(t['kind'], 3)
        v = np.frombuffer(b, '<i2', k * wide, t['values']).reshape(k, wide) / 32767.0 * t.get('scale', 1.0)
        for i in range(k - 1 or 1):
            a, c = times[i], times[min(i + 1, k - 1)]
            for f in range(a, c + 1):
                u = 0.0 if c == a else (f - a) / (c - a)
                j = min(i + 1, k - 1)
                if t['kind'] == 'rot':
                    rot[f, t['bone']] = slerp(v[i], v[j], u)
                elif t['kind'] == 'pos':
                    pos[f, t['bone']] = v[i] + (v[j] - v[i]) * u
                elif t['kind'] == 'morph':
                    morph[f, t['bone']] = (v[i] + (v[j] - v[i]) * u)[0]
                else:
                    if scale is None:
                        scale = np.ones((n, len(sk.names), 3))
                    scale[f, t['bone']] = v[i] + (v[j] - v[i]) * u
    return rot, pos, morph, scale


def solved(mod, sk, clips):
    """The clips as keykit.bake gives them, solved across the cores."""
    import solvepool
    out = []
    for c, (rot, pos, notes) in zip(clips, solvepool.solve(mod, sk, clips)):
        for line in sorted(notes) + keykit.qa(mod, sk, c, rot, pos):
            print('  WARN', line, flush=True)
        row = {'name': c.name, 'frames': c.frames, 'loop': c.loop, 'stride': c.stride, 'markers': c.markers, 'rot': rot, 'pos': pos}
        if getattr(mod, 'MORPHS', None):
            import morphs
            row['morph'] = morphs.weights(mod, c, c.frames + 1)
        if getattr(mod, 'SCALES', None):
            import scales
            row['scale'] = scales.of(mod, sk, c, c.frames + 1)
        out.append(row)
    return out


def moved(sk, a, b, near=0):
    """How far apart two clips stand, the furthest bone's joint of every frame (metres), and which. `near`: each frame of the first against the
    nearest within so many frames of the second (a clip laid out by its weight, whose pace a hair's breadth in its poses moves by a frame or two)."""
    def joints(c):
        return np.array([sk.world({n: c[0][f, i] for i, n in enumerate(sk.names)}, {n: c[1][f, i] for i, n in enumerate(sk.names)})[1] for f in range(len(c[0]))])
    pa, pb = joints(a), joints(b)
    far, who = 0.0, ''
    for f, at in enumerate(pa):
        d = np.linalg.norm(pb[max(0, f - near):f + near + 1] - at, axis=2)
        d = d[d.max(axis=1).argmin()]
        if d.max() > far:
            far, who = float(d.max()), sk.names[int(d.argmax())]
    return far, who


SEAT = (18, 0.6)  # over so many frames a clip is brought onto the pose it leaves from and returns to; and the most it may be off, radians


def ends(meta, blob, sk, have, moves, name):
    """The two poses a clip lies between, each (rot, pos): the carried one (its phase's stagger's first frame), or, for a link of a string of blows
    (2026-12-25), where the shipped clip it replaces met the link before it or the one after."""
    base, at, stage = name.partition('@')
    r = tracks(meta, blob, sk, have.get(f'stagger{at}{stage}') or have['stagger'])
    carried = (r[0][0], r[1][0])
    was = tracks(meta, blob, sk, have[name]) if name in have else None
    led = was is not None and any(m.get('then') == base for m in moves.values())
    leads = was is not None and moves.get(base, {}).get('then') is not None
    return (was[0][0], was[1][0]) if led else carried, (was[0][-1], was[1][-1]) if leads else carried


def seated(c, between):
    """A solved clip's two ends laid on the poses it lies between in the shipped model (`ends`), where the stand-in put the solver a
    little beside them (a pod's root, a strip's top): what each end is off by, let go over SEAT frames."""
    if c['loop']:
        return c
    n = c['frames']
    rot, pos = np.array(c['rot']), np.array(c['pos'])
    for end, on, (at, by_pos) in ((0, 1.0, between[0]), (n, -1.0, between[1])):
        if end and c['name'].split('@')[0] == 'death':  # (a death ends where it lies, in every phase)
            continue
        by = np.array([qmul(at[j], qinv(rot[end][j])) for j in range(rot.shape[1])])
        off = 2 * np.arccos(np.minimum(1.0, np.abs(by[:, 3])))
        rises = 'rises' in c['markers'] and end == 0  # (one that comes up out of the ground begins under it)
        step = np.zeros((rot.shape[1], 3)) if rises else by_pos - pos[end]
        if off.max() > SEAT[1]:
            raise SystemExit(f'{c["name"]}: frame {end} is {off.max():.2f} rad off the pose it lies on: key it there')
        for k in range(min(SEAT[0], n // 2)):
            f, w = end + int(on) * k, 0.5 + 0.5 * np.cos(np.pi * k / SEAT[0])
            for j in np.nonzero(off > 1e-6)[0]:
                rot[f][j] = qmul(slerp(IDENT, by[j], w), rot[f][j])
            pos[f] += w * step
    return {**c, 'rot': rot, 'pos': pos}


def named(mod, sk, names):
    by = {c.name: c for c in mod.clips(sk)}
    if set(names) - set(by):
        raise SystemExit(f'{mod.ID}: no clip {sorted(set(names) - set(by))} (its clips: {", ".join(by)})')
    return [by[n] for n in names]


WIDE = {'rot': 4, 'pos': 3, 'scale': 3, 'morph': 1}  # how many values a track's key has


def carried_over(meta, blob, gone):
    """The shipped bytes with the clips `gone` taken out of them, and the others' rows as they then lie: the clips are what a model ends
    with, and every byte from the first on is accounted for before any is moved."""
    spans = [(t[k], 2 * t['keys'] * (1 if k == 'times' else WIDE[t['kind']])) for c in meta['clips'] for t in c['tracks'] for k in ('times', 'values')]
    first, at = min(s for s, _ in spans), min(s for s, _ in spans)
    for start, size in sorted(spans):
        if not 0 <= start - at < 4:
            raise SystemExit(f'{meta["id"]}: something other than its clips lies at {at}: not rewritten')
        at = start + size
    if len(blob) - at >= 4:
        raise SystemExit(f'{meta["id"]}: something lies after its clips: not rewritten')
    out = s7m.Blob()
    out.add(np.frombuffer(bytes(blob[:first]), np.uint8))

    def moved_to(t):
        ends = {k: t[k] + 2 * t['keys'] * (1 if k == 'times' else WIDE[t['kind']]) for k in ('times', 'values')}
        return {**t, **{k: out.add(np.frombuffer(bytes(blob[t[k]:ends[k]]), np.uint8)) for k in ('times', 'values')}}
    return out, [c if c['name'] in gone else {**c, 'tracks': [moved_to(t) for t in c['tracks']]} for c in meta['clips']]


def write(mod, sk, meta, blob, fresh, hit, path):
    """The model with `fresh` clips in it: the shipped bytes as they are, but for the clips these replace, and the new tracks after them."""
    import foley
    import weigh
    meta = {**meta}
    if hasattr(mod, 'unseen'):  # (what the other clips show lies on their own frames already)
        own = {c['name'] for c in fresh}
        meta['unseen'] = {k: ({n: r for n, r in v.items() if n in own} | {n: r for n, r in meta['unseen'].get(k, {}).items() if n not in own}) if k in ('shows', 'lapses') else v
                          for k, v in mod.unseen().items()}
    fresh = foley.marked(mod.ID, meta, blob, weigh.laid_out(mod.ID, meta, blob, fresh))  # (on the frames its mass needs, its sounds and landings marked)
    out, kept = carried_over(meta, blob, {c['name'] for c in fresh})
    rows = {c['name']: keykit.clip_block(out, sk, c) for c in fresh}
    meta = {**meta, 'clips': [rows.pop(c['name'], c) for c in kept] + [rows[c['name']] for c in fresh if c['name'] in rows]}
    if getattr(mod, 'STAGES', None):
        meta['stages'] = {name: list(ends) for name, ends in mod.STAGES.items()}
    if hasattr(mod, 'ADRIFT'):
        meta['adrift'] = mod.ADRIFT
    rec = dict(meta['selfHit'])
    names = {c['name'] for c in fresh}
    import hitsay
    cloth, soft = tuple(getattr(mod, 'CLOTH', ())), tuple(getattr(mod, 'SOFT_PARTS', ()))
    mine = hitsay.record(hit, b'', cloth, soft)
    rec['worst'] = max(rec['worst'], mine['worst'])
    rec['depth'] = max(rec['depth'], mine['depth'])  # (a model built under a stricter limit, with a clip measured at today's, is measured at today's)
    rec['faults'] = [f for f in rec['faults'] if f[0] not in names] + mine['faults']
    for k in ('cloth', 'soft'):
        if k in rec and k in mine:
            rec[k] = {**rec[k], 'worst': max(rec[k]['worst'], mine[k]['worst'])}
    told = [f for f in rec.get('advisory', []) if f[0] not in names] + mine.get('advisory', [])
    rec.pop('advisory', None)
    if told:
        rec['advisory'] = told
    rec['digest'] = hashlib.sha256(out.bytes()).hexdigest()[:16]
    meta['selfHit'] = rec
    data = s7m.pack(meta, out)
    open(path, 'wb').write(data)
    print(f'{path}: {len(data)} bytes, {len(meta["clips"])} clips')


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('creature')
    ap.add_argument('--clips', default='')
    ap.add_argument('--prove', default='', help='clips it has already, solved again and measured against the shipped ones; nothing written')
    ap.add_argument('--dry', action='store_true', help='solve, seam and measure; write nothing')
    ap.add_argument('--sheet', help='pictures of the first clip named, to this file (with --dry: and stop)')
    ap.add_argument('--frames', default='', help="the frames pictured: '0,20,40'; twelve evenly by default")
    ap.add_argument('--views', default='q34')
    ap.add_argument('--span', type=float, help='metres across a picture (the module\'s VIEW by default)')
    ap.add_argument('--no-hit', action='store_true', help='with --dry: leave the self-hit pass for later')
    a = ap.parse_args()
    mod, sk, meta, blob, lod = load(a.creature)
    have = {c['name']: c for c in meta['clips']}
    if a.prove:
        import weigh  # (the shipped ones lie on the frames their mass needs: so are these laid)
        for c in weigh.laid_out(mod.ID, {**meta}, blob, solved(mod, sk, named(mod, sk, a.prove.split(',')))):
            if c['name'] not in have or have[c['name']]['frames'] != c['frames']:
                print(f'  {c["name"]}: not in the shipped model, or of another length')
                continue
            was = tracks(meta, blob, sk, have[c['name']])
            far, who = moved(sk, (c['rot'], c['pos']), was, 8 if 'when' in c else 0)
            line = f'  {c["name"]}: the furthest joint ({who}) {far * 100:.2f} cm from the shipped clip'
            if 'morph' in c:
                line += f'; a morph by {np.abs(c["morph"] - was[2]).max():.3f}'
            print(line, flush=True)
        return
    names = [n for n in a.clips.split(',') if n]
    fresh = solved(mod, sk, named(mod, sk, names))
    game = os.path.join(HERE, 'build', 'game.json')
    moves = json.load(open(game)).get(mod.ID, {}).get('moves', {}) if os.path.exists(game) else {}
    if 'stagger' in have:
        fresh = [seated(c, ends(meta, blob, sk, have, moves, c['name'])) for c in fresh]
    import seams
    near = []
    strung = []  # the links either side of one of a string, in its own phase
    for n in names:
        base, at, stage = n.partition('@')
        either = [k for k, m in moves.items() if m.get('then') == base] + [t for t in [moves.get(base, {}).get('then')] if t]
        strung += [f'stagger{at}{stage}'] + either + [k + at + stage for k in either]
    for n in dict.fromkeys(('stagger', 'idle', *strung)):
        if n in have and n not in names:
            r = tracks(meta, blob, sk, have[n])
            near.append({'name': n, 'loop': have[n]['loop'], 'rot': r[0], 'pos': r[1], **({'morph': r[2]} if r[2].shape[1] else {}), **({'scale': r[3]} if r[3] is not None else {})})
    bad = [line for line in seams.faults(near + fresh, moves, sk.names, getattr(mod, 'STAGES', None), getattr(mod, 'ADRIFT', None)) if line.split(' ')[0].rstrip(':') in names]
    if a.sheet:
        n = fresh[0]['frames']
        frames = [int(f) for f in a.frames.split(',')] if a.frames else [round(n * k / 11) for k in range(12)]
        view = getattr(mod, 'VIEW', (2.6, (0.0, 0.85, 0.15)))
        import clip_sheet
        clip_sheet.save(mod, sk, lod, fresh[0], frames, a.views.split(','), a.sheet, view=(a.span or view[0], view[1]))
    if bad:
        raise SystemExit('\n'.join('  FAIL ' + line for line in bad))
    if a.no_hit:
        return
    import hitsay
    import selfhit
    cloth, soft = tuple(getattr(mod, 'CLOTH', ())), tuple(getattr(mod, 'SOFT_PARTS', ()))
    loose = set(getattr(mod, 'LOOSE_PARTS', ()))
    work = os.path.join(HERE, 'build', f'{mod.ID}_reclip')
    os.makedirs(work, exist_ok=True)
    hit = selfhit.measure_kept(work, sk, selfhit.firm(mod, lod), list(mod.PARTS), [(c['name'], c['rot'], c['pos'], *selfhit.more_of(c)) for c in fresh],
                               cloth=cloth, soft=soft, own=selfhit.own_measure(mod), others=True)
    hit = {n: {k: r for k, r in pairs.items() if not set(k) & loose} for n, pairs in hit.items()}
    failed = False
    for n, pairs in hit.items():
        print('\n'.join('  ' + line for line in hitsay.say(n, pairs, cloth, soft)), flush=True)
        failed |= hitsay.fails(n, pairs, cloth, soft)
    if a.dry:
        return
    if failed:
        raise SystemExit(f'{mod.ID}: parts pass into each other (above): nothing written')
    write(mod, sk, meta, blob, fresh, hit, path_of(mod))


if __name__ == '__main__':
    main()
