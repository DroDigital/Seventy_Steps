"""
All 9 §9 boss blow clips for Colossus Beneath the Pyramids (`colossus_pyramids`), matching exact frame
counts and hit/wave/marks windows in `tools/creatures/build/game.json`.
"""

from __future__ import annotations

from math import pi, sin

from keykit import Clip

import colossus_pyramids_clips as cc

MOVES = cc.MOVES
REST = cc.REST
HL = cc.HL_REST
HR = cc.HR_REST


def _clip(name: str, mark_hit: bool = True):
    m = MOVES[name]
    c = Clip(name, m['frames'], base=REST)
    if mark_hit and 'hit' in m:
        h0, h1 = m['hit']['window']
        c.mark(hit0=h0, hit1=h1)
    c.key(0, **REST)
    # Let the rear foot follow the reaching hand, then recover behind it.
    side = 'R' if name in ('colossus_paw', 'colossus_sands', 'colossus_columns', 'colossus_heave') else 'L'
    sign = 1 if side == 'L' else -1
    strike = m['hit']['window'][0] if mark_hit else (m.get('wave') or m['marks'])['frame']
    brace = 22 if name == 'colossus_hammer' else strike - 4
    release = max(strike + 6, m.get('hit', {}).get('window', [0, 0])[1])

    def step(f, ch):
        # Finish stepping before the blow. Leave the heel down through the hit window.
        t = min(1., f / brace, (c.frames - f) / (c.frames - release))
        reach = .5 - .5 * sin(pi * (.5 - t))
        lift = sin(pi * t) ** 2
        ch.add('foot' + side, (.13 * sign * reach, .32 * lift, .72 * reach))
        ch.add('foot' + side + '_rot', (-10 * lift, sign * 6 * reach, 0))
        ch.add('hips', (sign * (.15 * reach - .23 * lift), -.08 * lift, .17 * reach))
        ch.add('spine', (0, sign * 3 * reach, sign * 2 * lift))
        ch.add('hand' + side, (0, .35 * lift, .18 * lift))
        # The wrists stop on contact. The ribcage sinks after them and the head follows.
        def settle(delay, width):
            u = (f - strike - delay) / width
            return sin(pi * u) ** 2 if 0 < u < 1 else 0.

        load = settle(0, 11)
        lag = settle(3, 15)
        ch.add('hips', (.045 * sign * load, -.11 * load, .055 * load))
        ch.add('chest', (1.45 * load, 0, sign * load))
        ch.add('head', (2.1 * lag - load, -1.5 * sign * lag, 0))
    c.layer(step)
    return c, m


def colossus_paw():
    """Crushing slam of the right 5-headed hippo-sized forepaw (`pawR`, `[43, 48]`)."""
    c, m = _clip('colossus_paw')
    n = m['frames']
    h0, h1 = m['hit']['window']
    c.key(24, 'smooth', hips=(0.0, -0.05, -0.15), chest=(-7.0, 10.0, -4.0), neck=(4.0, -8.0, 0.0),
          clavR=(-12.0, 0.0, -6.0),
          handR=(HR[0] - 0.35, HR[1] + 2.45, HR[2] - 0.20), handR_rot=(-26.0, 0.0, 0.0),
          paw_snapR=0.85, paw_fanR=0.9, t_extR=0.85)
    c.key(h0, 'smooth', hips=(0.0, -0.22, 0.20), chest=(8.0, -10.0, 4.0), head=(6.0, 8.0, 0.0), jaw=(20.0, 0.0, 0.0),
          clavR=(8.0, 0.0, 0.0),
          morph_heave=0.45, paw_snapR=1.0, paw_fanR=1.0, t_extR=1.15)
    c.key(h0, 'in',
          handR=(HR[0] + 0.23, HR[1] - 0.08, HR[2] + 1.05), handR_rot=(0.0, 0.0, 0.0))
    c.key(h1 + 8, 'smooth', hips=(0.0, -0.12, 0.10), chest=(5.0, -5.0, 0.0),
          handR=(HR[0] + 0.17, HR[1] - 0.05, HR[2] + 0.70), t_extR=0.65)
    c.key(n, 'smooth', **REST)
    return c.layer(cc.alive(n, 0.6, ends=n)).layer(cc.apply_swells(n, ends=n))


def colossus_grasp():
    """Unblockable grab sweeping `pawL` cleanly above & across `[41, 47]` (`arc [+30, -30]`) with `pawR` drawn clear."""
    c, m = _clip('colossus_grasp')
    n = m['frames']
    h0, h1 = m['hit']['window']
    c.key(24, 'smooth', hips=(0.0, -0.05, -0.25), chest=(-5.0, -12.0, 4.0), head=(4.0, 10.0, 0.0),
          clavL=(-10.0, -6.0, 6.0), clavR=(4.0, 12.0, -6.0),
          handL=(HL[0] + 0.35, HL[1] + 2.15, HL[2] - 0.35), handL_rot=(-18.0, 12.0, 0.0),
          handR=(HR[0] - 0.90, HR[1] + 0.25, HR[2] - 1.35),
          paw_snapL=1.0, paw_fanL=1.0, t_extL=0.90)
    c.key(h0, 'smooth', hips=(0.0, -0.15, 0.35), hips_rot=(0.0, -14.0, 0.0), chest=(7.0, 8.0, -4.0), jaw=(18.0, 0.0, 0.0),
          clavL=(6.0, 16.0, 0.0), clavR=(4.0, 14.0, -6.0),
          handL=(-0.54, HL[1] + 0.55, HL[2] + 1.83), handL_rot=(5.0, -8.0, 0.0),
          handR=(HR[0] - 1.05, HR[1] + 0.25, HR[2] - 1.50),
          paw_snapL=1.0, paw_fanL=-0.2, t_extL=1.22)
    c.key(h1, 'smooth', hips=(0.0, -0.43, 0.35), hips_rot=(0.0, 14.0, 0.0), chest=(7.0, 12.0, -4.0), jaw=(14.0, 0.0, 0.0),
          clavL=(6.0, 4.0, 0.0), clavR=(2.0, 8.0, -4.0),
          handL=(HL[0] - 0.55, HL[1] + 0.25, HL[2] + 1.45), handL_rot=(8.0, 10.0, 0.0),
          handR=(HR[0] - 0.80, HR[1] + 0.24, HR[2] - 1.00),
          paw_snapL=1.0, paw_fanL=0.8, t_extL=1.15)
    c.key(h1 + 12, 'smooth', chest=(4.0, 6.0, 0.0),
          handL=(HL[0] - 0.45, HL[1] + 0.10, HL[2] + 0.80),
          handR=(HR[0] - 0.35, HR[1] + 0.05, HR[2] - 0.40),
          paw_snapL=0.5, t_extL=0.65)
    c.key(n, 'smooth', **REST)
    return c.layer(cc.alive(n, 0.6, ends=n)).layer(cc.apply_swells(n, ends=n))


def colossus_lumber():
    """Slow heavy forward charge slamming both twin 5-headed forepaws across `[50, 72]`."""
    c, m = _clip('colossus_lumber')
    n = m['frames']
    h0, h1 = m['hit']['window']
    c.key(26, 'smooth', hips=(0.0, 0.05, -0.35), spine=(-4.0, 0.0, 0.0), chest=(-5.0, 0.0, 0.0),
          head=(6.0, 0.0, 0.0), jaw=(24.0, 0.0, 0.0),
          handL=(HL[0], HL[1] + 1.35, HL[2] + 0.20), handR=(HR[0], HR[1] + 1.35, HR[2] + 0.20),
          t_extL=0.80, t_extR=0.80, paw_snapL=0.8, paw_snapR=0.8)
    c.key(h0, 'smooth', hips=(0.0, -0.25, 0.45), spine=(5.0, 0.0, 0.0), chest=(7.0, 0.0, 0.0),
          head=(4.0, 0.0, 0.0), jaw=(28.0, 0.0, 0.0),
          handL=(HL[0] - 0.10, HL[1] + 0.20, HL[2] + 1.15), handR=(HR[0] + 0.10, HR[1] + 0.20, HR[2] + 1.15),
          t_extL=1.15, t_extR=1.15, paw_snapL=1.0, paw_snapR=1.0, morph_heave=0.45)
    c.key(h0 + 7, 'smooth', handR=(HR[0] + .16, HR[1] - .07, HR[2] + .98))
    c.key(h0 + 12, 'smooth', handL=(HL[0] - .13, HL[1] - .07, HL[2] + .92))
    c.key(h1, 'smooth', hips=(0.0, -0.15, 0.30), chest=(5.0, 0.0, 0.0),
          handL=(HL[0] - 0.10, HL[1], HL[2] + 0.70), handR=(HR[0] + 0.10, HR[1], HR[2] + 0.70),
          t_extL=0.85, t_extR=0.85)
    c.key(n, 'smooth', **REST)
    return c.layer(cc.alive(n, 0.65, ends=n)).layer(cc.apply_swells(n, ends=n))


def colossus_sands():
    """Sends a sand-quake wave out from the right 5-headed forepaw at frame `36`."""
    c, m = _clip('colossus_sands', mark_hit=False)
    n = m['frames']
    wf = m['wave']['frame']
    c.key(20, 'smooth', chest=(-6.0, 6.0, 0.0), clavR=(-14.0, 0.0, -4.0),
          handR=(HR[0] - 0.70, HR[1] + 2.25, HR[2] + 0.36), handR_rot=(-22.0, 0.0, 0.0),
          t_extR=0.90, paw_snapR=0.85)
    c.key(wf, 'smooth', hips=(0.0, -0.25, 0.15), chest=(9.0, -4.0, 0.0), jaw=(22.0, 0.0, 0.0),
          clavR=(8.0, 0.0, 0.0),
          morph_heave=0.75, t_extR=1.18, paw_snapR=1.0)
    c.key(wf, 'in',
          handR=(HR[0] + 0.25, HR[1] - 0.08, HR[2] + 0.85), handR_rot=(0.0, 0.0, 0.0))
    c.key(wf + 14, 'smooth', morph_heave=0.35, t_extR=0.55)
    c.key(n, 'smooth', **REST)
    return c.layer(cc.alive(n, 0.65, ends=n)).layer(cc.apply_swells(n, ends=n))


def colossus_hammer():
    """Holds both twin 5-headed paws high for a very long wait (`28..52`), then crashes down at `[66, 71]`."""
    c, m = _clip('colossus_hammer')
    n = m['frames']
    h0, h1 = m['hit']['window']
    hold_pose = dict(
        hips=(0.0, 0.15, -0.20), spine=(-5.0, 0.0, 0.0), chest=(-8.0, 0.0, 0.0), head=(-10.0, 0.0, 0.0), jaw=(26.0, 0.0, 0.0),
        clavL=(-18.0, 0.0, 6.0), clavR=(-18.0, 0.0, -6.0),
        handL=(HL[0] - 0.10, HL[1] + 2.85, HL[2] - 0.20), handR=(HR[0] + 0.10, HR[1] + 2.85, HR[2] - 0.20),
        handL_rot=(-32.0, 0.0, 0.0), handR_rot=(-32.0, 0.0, 0.0),
        morph_heave=0.60, t_extL=1.0, t_extR=1.0, paw_snapL=1.0, paw_snapR=1.0, paw_fanL=1.0, paw_fanR=1.0,
    )
    c.key(28, 'smooth', **hold_pose)
    # Keep the long warning alive. Shift back, draw up the wrists, then drop them.
    c.key(42, 'smooth', hips=(.09, -.04, -.27), chest=(-6, 3, 2), head=(-8, -4, -1),
          handL=(HL[0] + .04, HL[1] + 2.71, HL[2] - .27),
          handR=(HR[0] + .12, HR[1] + 2.95, HR[2] - .17))
    c.key(52, 'smooth', **hold_pose)
    c.key(h0, 'smooth', hips=(0.0, -0.35, 0.35), spine=(8.0, 0.0, 0.0), chest=(11.0, 0.0, 0.0), head=(10.0, 0.0, 0.0), jaw=(14.0, 0.0, 0.0),
          clavL=(10.0, 0.0, 0.0), clavR=(10.0, 0.0, 0.0),
          morph_heave=0.90, t_extL=1.22, t_extR=1.22, paw_snapL=1.0, paw_snapR=1.0)
    c.key(h0, 'in',
          handL=(HL[0] - 0.10, HL[1] - 0.08, HL[2] + 1.05), handR=(HR[0] + 0.10, HL[1] - 0.08, HR[2] + 1.05),
          handL_rot=(0.0, 0.0, 0.0), handR_rot=(0.0, 0.0, 0.0))
    c.key(h1 + 12, 'smooth', hips=(0.0, -0.15, 0.15), chest=(5.0, 0.0, 0.0),
          handL=(HL[0] - 0.10, HL[1] - 0.05, HL[2] + 0.65), handR=(HR[0] + 0.10, HR[1] - 0.05, HR[2] + 0.65),
          morph_heave=0.40, t_extL=0.70, t_extR=0.70)
    c.key(n, 'smooth', **REST)
    return c.layer(cc.alive(n, 0.6, ends=n)).layer(cc.apply_swells(n, ends=n))


def colossus_jaws():
    """Lunging archaic Sphinx bite craning neck & jaw between widened forepaws (`Y~3.4 m`) into `[41, 46]`."""
    c, m = _clip('colossus_jaws')
    n = m['frames']
    h0, h1 = m['hit']['window']
    c.key(24, 'smooth', hips=(0.0, -0.10, -0.25), chest=(-6.0, 0.0, 0.0), neck=(-14.0, 0.0, 0.0),
          head=(-18.0, 0.0, 0.0), jaw=(44.0, 0.0, 0.0),
          handL=(HL[0] + 0.85, HL[1], HL[2] - 0.35), handR=(HR[0] - 0.85, HR[1], HR[2] - 0.35))
    # The shoulders launch first. Leave the throat open into the downswing.
    c.key(30, 'smooth', jaw=(48, 0, 0))
    c.key(h0, 'smooth', hips=(0.0, -1.05, 1.35), hips_rot=(10.0, 0.0, 0.0), spine=(11.0, 0.0, 0.0), chest=(13.0, 0.0, 0.0),
          neck=(20.0, 0.0, 0.0), head=(11.0, 0.0, 0.0), jaw=(4.0, 0.0, 0.0),
          handL=(HL[0] + 1.45, HL[1], HL[2] - 0.75), handR=(HR[0] - 1.45, HR[1], HR[2] - 0.75),
          t_extL=0.55, t_extR=0.55)
    c.key(h1, 'smooth', hips=(0.0, -1.00, 1.35), hips_rot=(10.0, 0.0, 0.0), spine=(11.0, 0.0, 0.0), chest=(13.0, 0.0, 0.0),
          neck=(20.0, 0.0, 0.0), head=(11.0, 0.0, 0.0), jaw=(2.0, 0.0, 0.0),
          handL=(HL[0] + 1.45, HL[1], HL[2] - 0.75), handR=(HR[0] - 1.45, HR[1], HR[2] - 0.75))
    c.key(n, 'smooth', **REST)
    return c.layer(cc.alive(n, 0.6, ends=n)).layer(cc.apply_swells(n, ends=n))


def colossus_heave():
    """The subterranean Colossus heaves the temple floor up all about its mass (`[46, 52]`)."""
    c, m = _clip('colossus_heave')
    n = m['frames']
    h0, h1 = m['hit']['window']
    c.key(26, 'smooth', hips=(0.0, -0.45, 0.0), chest=(8.0, 0.0, 0.0), head=(-6.0, 0.0, 0.0),
          handL=(HL[0] + 0.25, HL[1] - 0.10, HL[2]), handR=(HR[0] - 0.25, HR[1] - 0.10, HR[2]),
          morph_heave=-0.25, t_extL=0.65, t_extR=0.65, paw_snapL=0.7, paw_snapR=0.7)
    c.key(h0, 'smooth', hips=(0.0, 0.08, 0.0), spine=(-4.0, 0.0, 0.0), chest=(-8.0, 0.0, 0.0),
          head=(-12.0, 0.0, 0.0), jaw=(30.0, 0.0, 0.0),
          handL=(HL[0], HL[1] + 0.90, HL[2] + 0.35), handR=(HR[0], HR[1] + 0.90, HR[2] + 0.35),
          morph_heave=1.0, t_extL=1.15, t_extR=1.15, paw_snapL=1.0, paw_snapR=1.0, paw_fanL=1.0, paw_fanR=1.0)
    c.key(h1 + 10, 'smooth', hips=(0.0, 0.04, 0.0), chest=(-4.0, 0.0, 0.0), morph_heave=0.45, t_extL=0.60, t_extR=0.60)
    c.key(n, 'smooth', **REST)
    return c.layer(cc.alive(n, 0.7, ends=n)).layer(cc.apply_swells(n, ends=n))


def colossus_dunes():
    """Fives spokes of bursting sand (`marks` at frame `30`) slammed from the left 5-headed paw (`palmL`)."""
    c, m = _clip('colossus_dunes', mark_hit=False)
    n = m['frames']
    mf = m['marks']['frame']
    c.key(16, 'smooth', chest=(-6.0, -8.0, 0.0), clavL=(-12.0, 0.0, 4.0),
          handL=(HL[0], HL[1] + 1.85, HL[2]), handL_rot=(-18.0, 0.0, 0.0),
          paw_snapL=0.85, paw_fanL=1.0, t_extL=0.95)
    c.key(mf, 'smooth', hips=(0.0, -0.20, 0.15), chest=(7.0, 4.0, 0.0), clavL=(6.0, 0.0, 0.0),
          morph_heave=0.60, paw_snapL=1.0, paw_fanL=1.0, t_extL=1.22, t_extR=0.75)
    c.key(mf, 'in',
          handL=(HL[0] - 0.10, HL[1] - 0.08, HL[2] + 0.80), handL_rot=(0.0, 0.0, 0.0))
    c.key(mf + 14, 'smooth', morph_heave=0.25, t_extL=0.60)
    c.key(n, 'smooth', **REST)
    return c.layer(cc.alive(n, 0.65, ends=n)).layer(cc.apply_swells(n, ends=n))


def colossus_columns():
    """Bellows vertically toward the temple roof (`marks` at frame `46`, `from: mouth`) bringing cave-in stones."""
    c, m = _clip('colossus_columns', mark_hit=False)
    n = m['frames']
    mf = m['marks']['frame']
    c.key(24, 'smooth', hips=(0.0, -0.10, 0.0), chest=(-5.0, 0.0, 0.0), neck=(-10.0, 0.0, 0.0),
          head=(-14.0, 0.0, 0.0), jaw=(28.0, 0.0, 0.0), morph_heave=0.40,
          handL=(HL[0], HL[1] + 0.90, HL[2]), handR=(HR[0], HR[1] + 0.90, HR[2]))
    c.key(mf, 'smooth', hips=(0.0, 0.06, 0.0), spine=(-4.0, 0.0, 0.0), chest=(-10.0, 0.0, 0.0),
          neck=(-18.0, 0.0, 0.0), head=(-24.0, 0.0, 0.0), jaw=(44.0, 0.0, 0.0),
          clavL=(-12.0, 0.0, 0.0), clavR=(-12.0, 0.0, 0.0),
          handL=(HL[0], HL[1] + 1.85, HL[2] - 0.15), handR=(HR[0], HR[1] + 1.85, HR[2] - 0.15),
          morph_heave=0.90, morph_breathe=0.80, t_extL=0.85, t_extR=0.85, paw_snapL=0.9, paw_snapR=0.9)
    c.key(mf + 16, 'smooth', chest=(-4.0, 0.0, 0.0), head=(-8.0, 0.0, 0.0), jaw=(16.0, 0.0, 0.0),
          handL=(HL[0], HL[1] + 0.65, HL[2]), handR=(HR[0], HR[1] + 0.65, HR[2]), morph_heave=0.35)
    c.key(n, 'smooth', **REST)
    return c.layer(cc.alive(n, 0.7, ends=n)).layer(cc.apply_swells(n, ends=n))


def clips():
    return [
        colossus_paw(),
        colossus_grasp(),
        colossus_lumber(),
        colossus_sands(),
        colossus_hammer(),
        colossus_jaws(),
        colossus_heave(),
        colossus_dunes(),
        colossus_columns(),
    ]
