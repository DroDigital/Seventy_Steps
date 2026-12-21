"""
The Elder Shoggoth's change of phase (`phase`, 2026-12-21, the boss rework programme; docs/creature_models/shoggoth.md, Phase).

At the Mountains of Madness: "a shapeless congeries of protoplasmic bubbles, faintly self-luminous, and with myriads of temporary eyes
forming and unforming as pustules of greenish light", piping "Tekeli-li! Tekeli-li!". The mass gathers into itself and sags, shuddering;
on the break it pipes and rears; eyes erupt across its crest in two waves; three new mouths tear open one after another, each with a
spurt of its black ichor; and it settles, its new eyes and mouths kept (shoggoth_boss_clips: its second phase's clips).
"""

from __future__ import annotations

from math import pi, sin, tau

import numpy as np

from keykit import Clip
import shoggoth_boss_body as bd
import shoggoth_kit as sk_kit

FRAMES = 150
BREAK = 40  # the cry: "Tekeli-li!"
SWAP = 112  # the second phase's clips take over under the act
TEARS = (62, 74, 86)  # each new mouth's tear
WAVES = ((48, 76), (66, 96))  # the eyes' two waves across the crest: the front's left to right, then the back's right to left


def _eruptions():
    """Each new eye's frame of erupting: the front of the crest in one wave from its left, the back in the next from its right."""
    new = [(k, bd.EYE_SPECS[k]['surface']) for k in bd.NEW_EYES]
    front = sorted([kv for kv in new if kv[1][2] >= 0.0], key=lambda kv: kv[1][0])
    back = sorted([kv for kv in new if kv[1][2] < 0.0], key=lambda kv: -kv[1][0])
    out = {}
    for row, (f0, f1) in zip((front, back), WAVES):
        for i, (k, _) in enumerate(row):
            out[k] = f0 + (f1 - f0) * i / max(1, len(row) - 1)
    return out


def eyes(boost: float = 0.24):
    """The eyes' swell over the change: the old ones flare with the piping and settle; each new one sunk under the skin until its
    wave reaches it, then pushed out past its size and settling into its life."""
    at = _eruptions()

    def eye_fn(k, esp, f, ch):
        fade = sin(pi * f / FRAMES) ** 2
        pus = float(np.clip(np.asarray(ch.get('morph_pustules', 0.0)).ravel()[0], 0.0, 1.5))
        live = 0.72 + (boost + 0.5 * pus + 0.2 * sin(tau * f / FRAMES + esp['phase'] * tau)) * fade
        if k not in at:
            return live
        t0 = at[k]
        if f <= t0:
            return 0.045
        if f <= t0 + 7:  # (out of the skin, past its size)
            return 0.045 + (1.38 - 0.045) * sk_kit.smooth01((f - t0) / 7.0)
        u = sk_kit.smooth01((f - t0 - 7) / 14.0)
        return 1.38 * (1.0 - u) + live * u
    return eye_fn


def _shudder(f, ch):
    """A shudder through the mass, building from the gathering to the break and dying away through the rearing: the core first, the
    chest, the crown and the crests a little after it."""
    build = sk_kit.smooth01((f - 4) / (BREAK - 4)) * sk_kit.smooth01((76 - f) / (76 - BREAK))
    for j, part in enumerate(('core', 'chest', 'crown', 'crestL', 'crestR')):
        t = (f - 2 * j) * 0.9
        a = build * (2.2 + 0.6 * j)
        ch.add(part, (a * sin(t), 0.7 * a * sin(1.21 * t + j), 0.8 * a * sin(0.77 * t + 2 * j)))
    ch.add('morph_quiver', 0.5 * build * sin(1.7 * f))
    ch.add('morph_quiver2', 0.5 * build * sin(1.3 * f + 0.8))


def _wrenched(f, ch):
    """Each tear wrenches the mass a little away from it, and the jelly takes it up."""
    for t0, sp in zip(TEARS, bd.tear_specs()):
        if t0 <= f < t0 + 20:
            k = sin(pi * (f - t0) / 20.0) * np.exp(-(f - t0) / 9.0)
            n = sp['normal']
            ch.add('core', (5.0 * k * n[2], 0.0, -5.0 * k * n[0]))
            ch.add('chest', (4.0 * k * n[2], 2.0 * k, -4.0 * k * n[0]))


def phase(b0, b1, key_exts, soft, swells, churn):
    """The change, from the first phase's carried pose `b0` to the second's `b1` (shoggoth_boss_clips: its pods' reach keyed by
    `key_exts`, the jelly by `soft`, the eyes' and pods' swells by `swells`, the mass's churn by `churn`)."""
    c = Clip('phase', FRAMES, base=b0)
    c.key(0, **b0)
    # gathered into itself and sagging, the pods drawn in
    c.key(4, ease='linear', core=b0['core'], chest=b0['chest'], crown=b0['crown'], core_at=b0['core_at'], morph_spread=b0['morph_spread'])
    c.key(30, ease='smooth', core=(7.0, 0.0, 0.0), chest=(9.0, 0.0, 0.0), crown=(6.0, 0.0, 0.0), core_at=(0.0, -0.34, -0.06),
          morph_spread=[0.42], morph_sag_z=[-0.18])
    c.key(BREAK - 2, ease='linear', core=(8.0, 0.0, 0.0), chest=(10.0, 0.0, 0.0), core_at=(0.0, -0.38, -0.06), morph_spread=[0.46])
    key_exts(c, 0, 0.05)
    key_exts(c, 22, 0.02, loose=True)
    key_exts(c, 66, 0.03, loose=True)
    # the break: it pipes, the maw and the old mouths open
    for name, f0, f1, v in (('morph_maw', 34, 46, 0.9), ('morph_mouths', 36, 50, 0.85)):
        c.key(f0, ease='linear', **{name: b0[name]})
        c.key(f1, ease='out', **{name: [v]})
        c.key(f1 + 46, ease='smooth', **{name: [v * 0.8]})
        c.key(f1 + 74, ease='smooth', **{name: b1[name]})
    c.key(36, ease='linear', mawLipU=(0.0, 0.0, 0.0), mawLipD=(0.0, 0.0, 0.0), mawLipL=(0.0, 0.0, 0.0), mawLipR=(0.0, 0.0, 0.0))
    c.key(48, ease='out', mawLipU=(-30.0, 0.0, 0.0), mawLipD=(30.0, 0.0, 0.0), mawLipL=(0.0, -24.0, 0.0), mawLipR=(0.0, 24.0, 0.0))
    c.key(96, ease='smooth', mawLipU=(-22.0, 0.0, 0.0), mawLipD=(22.0, 0.0, 0.0), mawLipL=(0.0, -18.0, 0.0), mawLipR=(0.0, 18.0, 0.0))
    c.key(122, ease='smooth', mawLipU=(0.0, 0.0, 0.0), mawLipD=(0.0, 0.0, 0.0), mawLipL=(0.0, 0.0, 0.0), mawLipR=(0.0, 0.0, 0.0))
    # it rears, each part on its own beat: the rear's swell, the core, the chest, the crown
    c.key(BREAK, ease='linear', morph_rear=b0['morph_rear'])
    c.key(74, ease='smooth', morph_rear=[1.06])
    c.key(100, ease='smooth', morph_rear=[0.94])
    c.key(138, ease='smooth', morph_rear=b1['morph_rear'])
    c.key(70, ease='smooth', core=(-18.0, 0.0, 0.0), core_at=(0.0, 0.58, -0.16), morph_spread=[0.0], morph_sag_z=[0.08])
    c.key(76, ease='smooth', chest=(-14.0, 0.0, 0.0))
    c.key(84, ease='smooth', crown=(-11.0, 0.0, 0.0))
    c.key(102, ease='smooth', core=(-14.0, 3.0, 0.0), core_at=(0.0, 0.5, -0.12), chest=(-12.0, -4.0, 0.0), crown=(-9.0, 4.0, 0.0))
    # and comes down, sagging once and settling into its second carriage
    c.key(124, ease='smooth', core=(5.0, 0.0, 0.0), chest=(4.0, 0.0, 0.0), crown=(2.0, 0.0, 0.0), core_at=(0.0, -0.16, 0.08),
          morph_spread=[0.22], morph_sag_z=[0.0])
    c.key(FRAMES, ease='smooth', **b1)
    # the pods thrash out as it rears, and come back
    key_exts(c, 88, 0.85, loose=True)
    key_exts(c, 108, 0.45, loose=True)
    key_exts(c, 134, 0.08, loose=True)
    key_exts(c, FRAMES, 0.05)
    # the pustules swell under the eyes as they erupt, and fall back
    c.key(46, ease='linear', morph_pustules=b0['morph_pustules'])
    c.key(84, ease='smooth', morph_pustules=[0.95])
    c.key(140, ease='smooth', morph_pustules=b1['morph_pustules'])
    # each new mouth tears open past its gape and settles open
    for i, t0 in enumerate(TEARS):
        name = f'morph_tear{i}'
        c.key(t0, ease='linear', **{name: b0[name]})
        c.key(t0 + 9, ease='out', **{name: [1.1]})
        c.key(t0 + 26, ease='smooth', **{name: [0.58]})
        c.key(FRAMES, ease='smooth', **{name: b1[name]})
    c.layer(_shudder).layer(_wrenched)
    # heard and bled: its gathering, the piping on the break, the eyes' eruption, each tear with its black ichor, its settling
    gore = {}
    for t0, sp in zip(TEARS, bd.tear_specs()):
        gore.setdefault('gore_' + sp['bone'], []).extend([t0 + 2, t0 + 7])
    c.mark(cry=BREAK, swap=SWAP, snd_gather=2, snd_tekeli=BREAK, snd_erupt=[WAVES[0][0], WAVES[1][0]], snd_tear=list(TEARS),
           snd_settle=118, **gore)
    return swells(soft(c.layer(churn(FRAMES, 0.6, FRAMES)), 1, 0.7), eyes())
