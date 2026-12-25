"""
What the self-hit gate's measure (selfhit.py) is judged and said as: the faults, what build.py records in the model's meta, and the lines
check.py and build.py print for a clip.

A pair past its limit on no more than BRIEF frames (1/10 s) and no deeper than BRIEF_DEPTH times its limit is a note, not a fault: unseen
in play (2026-12-06, the author: "minor self-hits, which are virtually imperceptible during gameplay, should not be classified as failed
checks"). A graze is a note too, however long it lasts: a pair never deeper than GRAZE_DEPTH times its limit (2026-12-21, the
author: "a graze or brief touch should never count as a hit"). A clip named in ADVISORY (every creature's `death`: the author,
2026-12-12; and its `phase`, the change of phase: the author, 2026-12-20, "when phase change the self-hit is not a problem"), a later
stage's own of either (`phase@2`, `death@2`) and the move a second body opens its phase with (OPENS), the same change on its other side
(2026-12-22), is measured and said, its worst frames with it, but nothing in it is a fault: the record keeps it apart (`advisory`).
It reads what is measured, so it changes no measure and no digest (tests/modelSelfHit.test.ts holds the record to it, and OPENS to the
game's own data).
"""

from __future__ import annotations

import hashlib

from selfhit import CLOTH_DEPTH, DEPTH, SOFT_DEPTH, VERSION, limit

BRIEF = 6  # frames (1/10 s): a touch no longer than this, and shallow, is a note (2026-12-12; it was 2)
BRIEF_DEPTH = 3.0  # times its limit (7.5 cm skin on skin): deeper is a real passing-through, however brief (2.0 until 2026-12-21: the man of Leng's
# hand, spear and torch touch 5 to 7 cm on 1 to 5 frames; the author: "a graze or brief touch should never count as a hit"; capcheck's DEEP)
GRAZE_DEPTH = 1.6  # times its limit: a pair never deeper than this (4 cm skin on skin), however long, only grazes (2026-12-21)
ADVISORY = ('death', 'phase')  # clips whose self-hit pass is said, never a fault (a death: 2026-12-12; a change of phase: 2026-12-20)
OPENS = ('priest_slip', 'whisperer_unfold', 'zkauba_unmask', 'nyar_unmask')  # and the moves a second body opens its phase with (a phase's `opening`, src/data/entities)


def said(name):
    """Whether what is found in clip `name` is only said: a death's or a change of phase's, whichever stage of the fight it is for
    (src/data/modelStages.ts `@`)."""
    return name.split('@')[0] in ADVISORY + OPENS


def brief(k, r, cloth=(), soft=()):
    """Whether pair `k`'s touch past its limit (`r`: the deepest, its frame, the frames past) is too short and shallow to be seen in play,
    or only a graze (never past GRAZE_DEPTH times its limit, however long)."""
    d = limit(k, cloth, soft)
    return r[0] <= GRAZE_DEPTH * d or (r[2] <= BRIEF and r[0] <= BRIEF_DEPTH * d)


def past(pairs, cloth=(), soft=()):
    """The pairs of a clip past their limit for longer than a brief touch: [((part, part), r)], the deepest first."""
    return sorted(((k, r) for k, r in pairs.items() if r[0] > limit(k, cloth, soft) and not brief(k, r, cloth, soft)), key=lambda kr: -kr[1][0])


def faults(result, cloth=(), soft=(), advisory=False):
    """Every pair past its limit, but for a brief touch: [clip, part, part, the deepest, its frame, the frames past]; of the clips that
    hold the gate, or (`advisory`) of those only said."""
    return [[n, *k, round(r[0], 4), r[1], r[2]] for n, pairs in result.items() if said(n) == advisory
            for k, r in sorted(pairs.items()) if r[0] > limit(k, cloth, soft) and not brief(k, r, cloth, soft)]


def fails(name, pairs, cloth=(), soft=()):
    """Whether clip `name` fails the gate."""
    return not said(name) and bool(past(pairs, cloth, soft))


def record(result, blob_bytes, cloth=(), soft=()):
    """What build.py writes in the meta: the gate's version and depth, the deepest of all (skin on skin), the faults, and the digest of the
    bytes measured; with cloth, its parts, its depth and the deepest any part pressed it; with soft parts, theirs; with a clip only said
    (ADVISORY) past its limits, what it found. The deepest of each is of the clips that hold the gate."""
    held = {n: pairs for n, pairs in result.items() if not said(n)}
    worst = lambda d: max((r[0] for pairs in held.values() for k, r in pairs.items() if limit(k, cloth, soft) == d
                           and (d != CLOTH_DEPTH or k[0] in cloth or k[1] in cloth)), default=0.0)
    out = {'version': VERSION, 'depth': DEPTH, 'worst': round(worst(DEPTH), 4), 'faults': faults(result, cloth, soft),
           'digest': hashlib.sha256(blob_bytes).hexdigest()[:16]}
    if cloth:
        out['cloth'] = {'parts': sorted(cloth), 'depth': CLOTH_DEPTH, 'worst': round(worst(CLOTH_DEPTH), 4)}
    if soft:
        out['soft'] = {'parts': sorted(soft), 'depth': SOFT_DEPTH,
                       'worst': round(max((r[0] for pairs in held.values() for k, r in pairs.items() if k[0] == k[1] and k[0] in soft), default=0.0), 4)}
    told = faults(result, cloth, soft, advisory=True)
    if told:
        out['advisory'] = told
    return out


def say(name, pairs, cloth=(), soft=()):
    """One line for a clip (a brief touch past a limit noted in it), then one for each pair of parts that pass into each other past their
    limit for longer (in a clip only said, ADVISORY, marked so)."""
    bad = past(pairs, cloth, soft)
    seen = [f'the {a} and the {b} {r[0] * 100:.1f} cm on {r[2]} frames' for (a, b), r in sorted(pairs.items()) if r[0] > limit((a, b), cloth, soft) and brief((a, b), r, cloth, soft)]
    deepest = max((r[0] for k, r in pairs.items() if limit(k, cloth, soft) == DEPTH), default=0.0)
    pressed = max((r[0] for k, r in pairs.items() if limit(k, cloth, soft) != DEPTH), default=0.0)
    soft_ = f'; cloth or soft pressed {pressed * 100:.1f} cm, {max(CLOTH_DEPTH, SOFT_DEPTH) * 100:.1f} allowed' if cloth or soft else ''
    note = ' (advisory: said, not a fault)' if said(name) else ''
    head = f'{name}: ' + (f'{len(bad)} pairs of parts pass into each other{note}' if bad else f'clear (the deepest touch {deepest * 100:.1f} cm, {DEPTH * 100:.1f} allowed{soft_})')
    head += f'; brief, unseen in play: {", ".join(seen)}' if seen else ''
    return [head] + [f'  the {a} and the {b}: {r[0] * 100:.1f} cm deep on frame {r[1]}, {r[2]} frames past {limit((a, b), cloth, soft) * 100:.1f} cm' for (a, b), r in bad]
