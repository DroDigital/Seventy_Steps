"""
The shantak (The Dream-Quest of Unknown Kadath: "larger than elephants", with a head "like a horse's", scaly, winged and whirring, the
rime and nitre of the nether pits still clinging to its wings; leering, tittering, screaming): what the game reads of its body. The
sheet is docs/creature_models/shantak.md (Phase 16, built in 16b, 2026-12-21).

Its body was generated whole with Tripo AI from the sheet's prompt (the sheet has the prompt and the task): a scaled bird's trunk on two
thick legs, a long neck, a horse's long head with its ears and its bared yellow teeth, two broad ragged wings and a heavy tail.
shantak_body.py grows it, its wings the most, to some seven metres across, and weights it to its own skeleton (shantak_rig.py);
shantak_solve.py turns a frame's channels into its bones' turns, a wing's beat, its reach and its fold among them. The game draws it
`HOVER` up always (its archetype's hover: it has no `fliesIn`), and aloft it plays its `fly` loop in place of standing and going, so every
clip of the air hangs `HANG` lower than its rest: its feet half a metre off the ground, its breast in a sword's reach, its head over a
man's. The clips of the ground (idle, walk, run, turn) are for a body the game sets down, and stand on it. Its left is +x; it faces +z.
"""

from __future__ import annotations

import numpy as np

import shantak_body as made_by
import shantak_rig as rig_
import tripo
from shantak_rig import J, NECK, SIDES, TAIL, side_of, wing

ID = 'shantak'
PLAN = 'jointed'
HEIGHT, RADIUS = 3.22, 1.15  # data/bodies.ts: the ears' points at 3.22 m
TRIS = (5000, 2500, 1150)  # a standard enemy's budget (docs/CREATURE_MODELS.md, Triangles)
PAGE = 256
OWN_MATTER = True
VIEW = (8.4, (0.0, 1.5, 0.3))
DENSITY = {'head': 1.9, 'jaw': 1.9, 'lipL': 1.9, 'lipR': 1.9, 'earL': 1.6, 'earR': 1.6, 'neck4': 1.4, 'neck3': 1.25,
           **{f'foot{s}': 1.3 for s in SIDES}, **{f'toe{s}{k}': 1.3 for s in SIDES for k in (1, 2, 3, 4)},
           **{f'web{s}{k}{e}': 0.62 for s in SIDES for k in (1, 2, 3, 4) for e in ('', 't')}, 'sailL': 0.62, 'sailR': 0.62}
HOVER = 2.5  # metres the game draws it above its ground (flyer_swoop's hover): check.py holds what strikes there
HANG = np.array([0.0, -1.95, 0.0])  # every clip of the air carries the whole body this far below its rest


def skeleton():
    sk = rig_.skeleton()
    sk.__class__ = made_by.Grown
    return sk


def body():
    return made_by.made().welded()


def clay():
    """No clay: a capsule about what each bone holds of the body (build.py reads them as its parts' capsules)."""
    return tripo.clay(skeleton(), made_by.Cells())


def spare(sk, points, owner):
    """More of the budget where the eye goes: the horse's head, its jaw and teeth, the feet, the wings' fingers; less on the webs."""
    names = np.array(sk.names)[owner]
    face = np.isin(names, ['head', 'jaw', 'lipL', 'lipR', 'earL', 'earR'])
    feet = np.isin(names, [b for s in SIDES for b in ('foot' + s, *[f'toe{s}{k}' for k in (1, 2, 3, 4)])])
    return 0.3 * face + 0.12 * feet


ANCHORS = {
    'mouth': ('head', (0.0, 2.62, 1.58)),  # between the jaws, a hand behind the teeth: what bites, and where the scream leaves
    'teeth': ('head', (0.0, 2.56, 1.66)),  # the upper front teeth
    'chin': ('jaw', J['chin']),
    'brow': ('head', (0.0, 2.96, 1.46)),  # the horse's long forehead: what the tossed head strikes with
    'muzzle': ('head', J['muzzle']),
    'crown': ('head', J['crown']),
    'breast': ('chest', (0.0, 1.72, 1.2)),  # the keel of the breast
    'keel': ('spine', (0.0, 1.38, 1.02)),
    'belly': ('hips', (0.0, 0.98, 0.55)),
    'tailTip': ('tail6', J['tail'][-1]),
    'wingtips': ('webL1t', J['fingers'][0][1]),  # where the two wings' leading tips meet as they snap together (the left's: the right is brought to it)
}
for _s in SIDES:
    ANCHORS.update({
        'wingtip' + _s: (f'web{_s}1t', side_of(J['fingers'][0][1], _s)),
        'wrist' + _s: (f'wing{_s}2', side_of(J['wrist'], _s)),
        'finger' + _s: (f'web{_s}2t', side_of(J['fingers'][1][1], _s)),
        'foot' + _s: ('foot' + _s, side_of(np.array(J['pad']) * [1.0, 0.0, 1.0], _s)),  # the ball of the foot, on its sole
        'toe' + _s: (f'toe{_s}2', side_of(J['toes'][1][1], _s)),
        'eye' + _s: ('head', side_of((0.125, 2.9, 1.46), _s)),
    })

KIND = 'standard'
STRIKES = {  # what delivers each blow (check.py holds it inside the game's hit sphere on every active frame)
    'shantak_bite': ('mouth', 'teeth'),
    'shantak_buffet': ('wristL', 'wristR', 'fingerL', 'fingerR', 'wingtipL', 'wingtipR'),
    'shantak_stoop': ('footL', 'footR'),
    'shantak_skim': ('breast', 'keel'),
    'shantak_toss': ('brow', 'muzzle'),
    'shantak_toss_2': ('brow', 'muzzle'),
    'shantak_toss_3': ('mouth', 'teeth'),
}
LOOSES = {'shantak_nitre': 'wingtips'}  # the three shards leave the wings' tips as they snap together
BORROWS = {'guardBreak': 'stagger', 'parried': 'stagger'}

PARTS = {
    'body': ['hips', 'spine'], 'chest': ['chest'], 'neck': list(NECK), 'head': ['head', 'lipL', 'lipR', 'earL', 'earR'], 'jaws': ['jaw'],
    'wingL': wing('L'), 'wingR': wing('R'),
    'legL': ['thighL', 'shinL', 'shankL'], 'legR': ['thighR', 'shinR', 'shankR'],
    'footL': ['footL', 'toeL1', 'toeL2', 'toeL3', 'toeL4'], 'footR': ['footR', 'toeR1', 'toeR2', 'toeR3', 'toeR4'],
    'tail': list(TAIL),
}
SOFT_PARTS = ('wingL', 'wingR')  # a wing's web lies on itself between two fingers as it is folded, and gives there
SEVER = {'neck': 'kill', 'head': 'kill', 'wingL': 'kill', 'wingR': 'kill'}  # the sheet's: the neck and the wings (gore.ts: dark)
CHAINS = []  # (its tail and its webs are keyed in every clip: a spring would carry them through its legs as it beats)
FOLLOW = [  # follow-through (motion.py): the head late up the long neck behind the trunk's turns, the tail's sway running down it
    (('hips_rot', 'spine', 'chest', *NECK, 'head'), 2, 0.22),
    (tuple(TAIL), 2, 0.4),
]
FOLLOW_SKIP = ('walk', 'run', 'turn')


def solve(sk, ch):
    import shantak_solve
    return shantak_solve.solve(sk, ch)


def base(sk, mod=None, hang=True):
    """The carried pose: hanging in the air on its wings, the trunk half laid forward, the neck drawn up in a bow, the head turned down on
    what is before it, the legs let down half drawn up, the toes curled."""
    import shantak_kit
    return shantak_kit.aloft()


def clips(sk):
    import sys

    import shantak_clips
    return shantak_clips.clips(sk, sys.modules[__name__])
