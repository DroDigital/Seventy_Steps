"""
What the self-hit gate's measure (selfhit.py) is judged and said as: the faults, what build.py records in the model's meta, and the lines
check.py and build.py print for a clip.

A pair past its limit on no more than BRIEF frames (1/30 s) and no deeper than BRIEF_DEPTH times its limit is a note, not a fault: unseen
in play (2026-12-06, the author: "minor self-hits, which are virtually imperceptible during gameplay, should not be classified as failed
checks"). It reads what is measured, so it changes no measure and no digest (tests/modelSelfHit.test.ts holds the record to it).
"""

from __future__ import annotations

import hashlib

from selfhit import CLOTH_DEPTH, DEPTH, VERSION, limit

BRIEF = 2
BRIEF_DEPTH = 2.0


def brief(k, r, cloth=()):
    """Whether pair `k`'s touch past its limit (`r`: the deepest, its frame, the frames past) is too short and shallow to be seen in play."""
    return r[2] <= BRIEF and r[0] <= BRIEF_DEPTH * limit(k, cloth)


def faults(result, cloth=()):
    """Every pair past its limit, but for a brief touch: [clip, part, part, the deepest, its frame, the frames past]."""
    return [[n, *k, round(r[0], 4), r[1], r[2]] for n, pairs in result.items() for k, r in sorted(pairs.items()) if r[0] > limit(k, cloth) and not brief(k, r, cloth)]


def record(result, blob_bytes, cloth=()):
    """What build.py writes in the meta: the gate's version and depth, the deepest of all (skin on skin), the faults, and the digest of the
    bytes measured; with cloth, its parts, its depth and the deepest any part pressed it."""
    worst = lambda soft: max((r[0] for pairs in result.values() for k, r in pairs.items() if (limit(k, cloth) == CLOTH_DEPTH) == soft), default=0.0)
    out = {'version': VERSION, 'depth': DEPTH, 'worst': round(worst(False), 4), 'faults': faults(result, cloth),
           'digest': hashlib.sha256(blob_bytes).hexdigest()[:16]}
    if cloth:
        out['cloth'] = {'parts': sorted(cloth), 'depth': CLOTH_DEPTH, 'worst': round(worst(True), 4)}
    return out


def say(name, pairs, cloth=()):
    """One line for a clip (a brief touch past a limit noted in it), then one for each pair of parts that pass into each other past their
    limit for longer."""
    bad = sorted(((k, r) for k, r in pairs.items() if r[0] > limit(k, cloth) and not brief(k, r, cloth)), key=lambda kr: -kr[1][0])
    seen = [f'the {a} and the {b} {r[0] * 100:.1f} cm on {r[2]} frames' for (a, b), r in sorted(pairs.items()) if r[0] > limit((a, b), cloth) and brief((a, b), r, cloth)]
    deepest = max((r[0] for k, r in pairs.items() if limit(k, cloth) == DEPTH), default=0.0)
    pressed = max((r[0] for k, r in pairs.items() if limit(k, cloth) != DEPTH), default=0.0)
    soft = f'; cloth pressed {pressed * 100:.1f} cm, {CLOTH_DEPTH * 100:.1f} allowed' if cloth else ''
    head = f'{name}: ' + (f'{len(bad)} pairs of parts pass into each other' if bad else f'clear (the deepest touch {deepest * 100:.1f} cm, {DEPTH * 100:.1f} allowed{soft})')
    head += f'; brief, unseen in play: {", ".join(seen)}' if seen else ''
    return [head] + [f'  the {a} and the {b}: {r[0] * 100:.1f} cm deep on frame {r[1]}, {r[2]} frames past {limit((a, b), cloth) * 100:.1f} cm' for (a, b), r in bad]
