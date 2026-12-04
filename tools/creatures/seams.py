"""
The clips' seams, the rules tests/creatureModels.test.ts holds a model to, measured on the solved clips before the self-hit pass
(2026-12-04: a seam the test found cost a rebuild of an hour; here it costs seconds and the build stops first). No bone turns more than
75 degrees between two frames; a loop closes; a one-shot begins in the carried pose (stagger's first frame), or where the link before it in
its chain (`then` in the game's data) ends; and ends in the carried pose, but for the death and a link that runs on into the next.
"""

from __future__ import annotations

import numpy as np

POP = np.radians(75)  # the most a bone turns in one frame
SEAM = 0.02  # radians: the most a bone is off where a clip must begin or end


def _turn(a, b):
    return 2 * np.arccos(np.minimum(1.0, np.abs(np.sum(np.asarray(a) * np.asarray(b), axis=-1))))


def faults(clips, moves, names):
    """clips: [{name, loop, rot}] as keykit.bake gives them; moves: the game's moves by id (build/game.json); names: the bones'. Lines, one a fault."""
    by = {c['name']: c for c in clips}
    first = by['stagger']['rot'][0] if 'stagger' in by else None
    out = []
    for c in clips:
        rot, name = np.asarray(c['rot']), c['name']
        steps = _turn(rot[:-1], rot[1:]) if len(rot) > 1 else np.zeros((0, len(names)))
        if steps.size and steps.max() >= POP:
            f, j = np.unravel_index(int(np.argmax(steps)), steps.shape)
            out.append(f'{name}: {names[j]} turns {np.degrees(steps[f, j]):.0f} degrees between frames {f} and {f + 1} (under 75)')
        if c.get('loop'):
            _seam(out, f'{name} closes', rot[0], rot[-1], names)
            continue
        if first is None:
            continue
        before = next((n for n, m in moves.items() if m.get('then') == name and n in by), None)
        _seam(out, f'{name} begins as {before + " ends" if before else "it is carried"}', rot[0], by[before]['rot'][-1] if before else first, names)
        then = moves.get(name, {}).get('then')
        if name != 'death' and not (then and then in by):
            _seam(out, f'{name} ends as it is carried', rot[-1], first, names)
    return out


def _seam(out, what, a, b, names):
    t = _turn(a, b)
    if t.max() >= SEAM:
        j = int(np.argmax(t))
        out.append(f'{what}: {names[j]} is {t[j]:.3f} rad off (under {SEAM})')
