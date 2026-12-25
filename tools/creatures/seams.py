"""
The clips' seams, the rules tests/creatureModels.test.ts holds a model to, measured on the solved clips before the self-hit pass
(2026-12-04: a seam the test found cost a rebuild of an hour; here it costs seconds and the build stops first). No bone turns more than
75 degrees between two frames; a loop closes; a one-shot begins in the carried pose (stagger's first frame), or where the link before it in
its chain (`then` in the game's data) ends; and ends in the carried pose, but for the death and a link that runs on into the next.
A model whose fight has phases of its own look (src/data/modelStages.ts) has a carried pose a phase, its stagger's for that phase
(`stagger@1`); a clip for a phase (`idle@1`) leaves from and returns to that phase's, and a clip played only in a later phase or
across a change of phase names where it begins and ends (the module's `STAGES`, the meta's `stages`: the phase's act from nought to one).
"""

from __future__ import annotations

import numpy as np

POP = np.radians(75)  # the most a bone turns in one frame
SEAM = 0.02  # radians: the most a bone is off where a clip must begin or end


def _turn(a, b):
    return 2 * np.arccos(np.minimum(1.0, np.abs(np.sum(np.asarray(a) * np.asarray(b), axis=-1))))


def base(name):
    """A clip's own name, without the phase it is for (src/data/modelStages.ts)."""
    return name.split('@')[0]


def stages(name, table=None):
    """The phases a clip begins and ends in: as the module's STAGES says (`phase@2`: from the second to the third), else its own (`idle@1`), else nought."""
    k = int(name.split('@')[1]) if '@' in name else 0
    return tuple((table or {}).get(name, (k, k)))


def faults(clips, moves, names, table=None, adrift=None):
    """clips: [{name, loop, rot}] as keykit.bake gives them; moves: the game's moves by id (build/game.json); names: the bones'; `table`:
    the module's STAGES; `adrift`: its ADRIFT, the loop that has some of its bones on a clock of its own (render/models/modelAdrift.ts): those
    are no clip's to bring back, but one that takes them (an arrival) leaves them where that loop begins. Lines, one a fault."""
    by = {c['name']: c for c in clips}
    loose = by.get((adrift or {}).get('clip'))
    away = _turn(np.asarray(loose['rot'])[:1], np.asarray(loose['rot'])).max(0) > 1e-3 if loose else np.zeros(len(names), bool)

    def carried(k):
        c = by.get(f'stagger@{k}' if k else 'stagger') or by.get('stagger')
        return c['rot'][0] if c else None
    first = carried(0)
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
        k0, k1 = stages(name, table)
        own = base(name)
        before = next((n for n, m in moves.items() if m.get('then') == own and n in by), None)
        before = f'{before}@{k0}' if before and k0 and f'{before}@{k0}' in by else before
        before = None if before in (table or {}) and stages(before, table)[1] != k0 else before  # (a link another phase alone plays leads into that phase's clip, not this)
        if 'rises' not in c.get('markers', {}):  # (an arrival drawn as it is keyed from its first frame, laid over no other pose, may begin as a heap: modelPlayer.ts `comesUp`; 2026-12-24)
            _seam(out, f'{name} begins as {before + " ends" if before else "it is carried"}', rot[0], by[before]['rot'][-1] if before else carried(k0), names, away)
        then = moves.get(own, {}).get('then')
        if own != 'death' and not (then and then in by):
            _seam(out, f'{name} ends as it is carried', rot[-1], carried(k1), names, away)
            if loose and (_turn(rot[:1], rot).max(0)[away] > 1e-3).any():
                _seam(out, f'{name} ends as {loose["name"]} begins', rot[-1], np.asarray(loose['rot'])[0], names, ~away)
    return out


def _seam(out, what, a, b, names, but=None):
    t = _turn(a, b)
    if but is not None:
        t = np.where(but, 0.0, t)
    if t.max() >= SEAM:
        j = int(np.argmax(t))
        out.append(f'{what}: {names[j]} is {t[j]:.3f} rad off (under {SEAM})')
