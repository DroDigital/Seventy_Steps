"""
The self-hit pass on a few clips (2026-12-11): `build.py <id> --only a,b` solves the clips named afresh from the creature's module, holds
them to the seams (seams.py), foresees them by the capsules (capcheck.py) and measures them by the self-hit pass itself (selfhit.py, its
numbers as they are), kept per clip in the work folder beside the other clips' results, which stay as they were (clipcache `others`).
Nothing else is made or written: no page, no clips.pkl, no model. A full build afterwards measures again only the clips whose frames have
changed since they were measured, so the clips iterated on here are not measured twice.
"""

from __future__ import annotations

import json
import os

HERE = os.path.dirname(os.path.abspath(__file__))


def run(mod, sk, lods, work, names, stop, log):
    """The clips `names` solved, seamed, foreseen and measured; their verdicts said; SystemExit if any fails the self-hit pass."""
    import capcheck
    import capfit
    import chainapart
    import hitsay
    import keykit
    import seams
    import selfhit
    every = mod.clips(sk) if hasattr(mod, 'clips') else [keykit.Clip('idle', 1, loop=True)]
    by = {c.name: c for c in every}
    if set(names) - set(by):
        raise SystemExit(f'{mod.ID}: no clip {sorted(set(names) - set(by))} (its clips: {", ".join(by)})')
    path = os.path.join(HERE, 'build', 'game.json')
    moves = json.load(open(path)).get(mod.ID, {}).get('moves', {}) if os.path.exists(path) else {}
    near = ({'stagger'} | {n for n, m in moves.items() if m.get('then') in names} | {moves.get(n, {}).get('then') for n in names}) - {None}
    near |= {f'stagger@{k}' for n in names for k in seams.stages(n, getattr(mod, 'STAGES', None)) if k}  # (a later phase's carried pose: its own stagger's)
    todo = [by[n] for n in names] + [by[n] for n in sorted(near - set(names)) if n in by]  # (what their seams are held to: the carried pose, the links of a chain)
    push = chainapart.of(mod, sk)
    clips, said = [], []
    for c in todo:
        rot, pos, notes = keykit.solve_clip(mod, sk, c, push)
        said += sorted(notes) + keykit.qa(mod, sk, c, rot, pos)
        clips.append({'name': c.name, 'loop': c.loop, 'rot': rot, 'pos': pos, 'markers': c.markers})
        if getattr(mod, 'MORPHS', None):
            import morphs
            clips[-1]['morph'] = morphs.weights(mod, c, c.frames + 1)
        if getattr(mod, 'SCALES', None):
            import scales
            clips[-1]['scale'] = scales.of(mod, sk, c, c.frames + 1)
    for line in said:
        log('  WARN ' + line)
    bad = [line for line in seams.faults(clips, moves, sk.names, getattr(mod, 'STAGES', None), getattr(mod, 'ADRIFT', None)) if line.split(' ')[0].rstrip(':') in names]
    if bad:
        log('\n'.join('  FAIL ' + line for line in bad))
        raise SystemExit(f'{mod.ID}: the clips do not hold together (above): nothing measured')
    clips = [c for c in clips if c['name'] in names]
    cloth = tuple(getattr(mod, 'CLOTH', ()))
    tuples = [(c['name'], c['rot'], c['pos'], *selfhit.more_of(c)) for c in clips]
    _, deep = capcheck.check(mod, sk, capfit.capsules(mod, sk, mod.clay()), lods[0], [t[:3] for t in tuples], cloth, log=log)
    if stop and deep:
        raise SystemExit(f'{mod.ID}: the capsules find deep faults in {", ".join(deep)} (above): the self-hit pass is not run (--stop)')
    if getattr(mod, 'MORPHS', None):
        import morphs
        lods[0]['morphs'] = morphs.dense(mod, sk, lods[0])
        lods[0]['hides'] = morphs.hides(mod)
    soft = tuple(getattr(mod, 'SOFT_PARTS', ()))
    hit = selfhit.measure_kept(work, sk, selfhit.firm(mod, lods[0]), list(mod.PARTS), tuples, cloth=cloth, others=True, soft=soft, own=selfhit.own_measure(mod))
    failed = False
    for name, pairs in hit.items():
        lines = hitsay.say(name, pairs, cloth, soft)
        bad = hitsay.fails(name, pairs, cloth, soft)
        failed |= bad
        log('\n'.join((('  FAIL ' if bad else '  NOTE ') if k else '  ') + line for k, line in enumerate(lines)))
    log(f'{mod.ID}: {len(hit)} clips measured alone, the others\' results kept; nothing written (a full build measures only what has changed)')
    if failed:
        raise SystemExit(f'{mod.ID}: parts pass into each other (above)')
