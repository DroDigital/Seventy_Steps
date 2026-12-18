"""
The Formless Spawn's blows (its sheet, docs/creature_models/formless_spawn.md, Phase 15b). Each is a shape taken for its purpose and let
go: the right extension thins and flicks across (`nkai_flick`); the left curl draws on the trailing edge and folds over (`nkai_fold`);
the right curl rolls a crest across, and the left extension swells and falls (`nkai_crest`, `nkai_crest_2`); from afar the left curl bells
upward and drops a bead from its lip (`nkai_glob`), or the right curl narrows level and looses a thread (`nkai_thread`). A striking
chain is aimed at the game's hit sphere frame by frame through its window (biped_blow.centre), drawn out of the mass as far as it must go.
"""

from __future__ import annotations

import json
import os
from math import sin, tau

import numpy as np

from biped_blow import centre
from keykit import Clip

HERE = os.path.dirname(os.path.abspath(__file__))
GAME = json.load(open(os.path.join(os.path.dirname(HERE), 'build', 'game.json')))['formless_spawn']
MOVES = GAME['moves']


def reach(mod, sk, name, target, give=0.9, most=0.75):
    """The aim and the draw (`_aim`, `_at`) that carry a chain's end to `target` in the mass's frame: pointed at it, and drawn out of the
    mass, or back into it, by `give` of what the chain's own length falls short or long, never past `most` metres."""
    head = np.asarray(sk.head[sk.index(name)], float)
    length = float(np.linalg.norm(mod.chain_end(name) - head))
    d = np.asarray(target, float) - head
    dist = float(np.linalg.norm(d))
    way = d / dist
    out = float(np.clip((dist - length) * give, -most, most))
    return way, way * out


def rest(mod):
    """The carried pose of every chain a blow keys: pointed as built, not drawn out."""
    out = {}
    for name in mod.ROOTS:
        out[name + '_aim'] = mod.chain_dir(name)
        out[name + '_at'] = np.zeros(3)
    return out


def strike(c, mod, sk, name, move, extra=None, give=0.9):
    """Every frame of the move's window: the chain aimed at where the game's sphere is, drawn out to it."""
    hit = move['hit']
    w0, w1 = hit['window']
    for f in range(w0, w1 + 1):
        way, out = reach(mod, sk, name, centre(hit, f), give)
        keys = {name + '_aim': way, name + '_at': out}
        if extra:
            keys.update(extra(f))
        c.key(f, 'linear', **keys)


def flick(sk, mod):
    """The right extension thins and draws back to its right, lifting, then flicks across the front with a wet slap, and slackens."""
    m = MOVES['nkai_flick']
    hit = m['hit']
    w0, w1 = hit['window']
    c = Clip('nkai_flick', m['frames'])
    r = rest(mod)
    c.key(0, **r, morph_gather=0.0)
    way, out = reach(mod, sk, 'tipR', centre(hit, w0))
    c.key(w0 - 8, 'smooth', **dict(r, tipR_aim=way * 0.6 + np.array([-0.5, 0.25, -0.4]), tipR_at=out * 0.5, morph_gather=0.25))  # drawn back and thinned
    c.key(w0 - 2, 'in', **dict(r, tipR_aim=way + np.array([-0.15, 0.05, -0.1]), tipR_at=out * 0.8))
    strike(c, mod, sk, 'tipR', m)
    c.key(w1 + 8, 'smooth', **dict(r, tipR_aim=mod.chain_dir('tipR') * 0.6 + np.array([0.3, -0.05, 0.4]), tipR_at=np.array([0.0, 0.0, 0.1]), morph_gather=0.0))
    c.key(m['frames'], 'smooth', **r, morph_gather=0.0)
    c.mark(hit0=w0, hit1=w1)
    return c


def fold(sk, mod):
    """The left curl leans out and back, fed from the trailing edge (the mass drawn back under it), then curls over and down on what is
    before it; it lets go and lifts again."""
    m = MOVES['nkai_fold']
    hit = m['hit']
    w0, w1 = hit['window']
    c = Clip('nkai_fold', m['frames'])
    r = rest(mod)
    zero = dict(r, rear_at=np.zeros(3), morph_gather=0.0, lobeL2=(0.0, 0.0, 0.0))
    c.key(0, **zero)
    up = dict(zero, lobeL_aim=np.array([0.45, 0.85, -0.15]), lobeL_at=np.array([0.05, 0.12, -0.05]), rear_at=np.array([0.0, 0.0, 0.12]), morph_gather=0.4,
              lobeL2=(-20.0, 0.0, 0.0))
    c.key(20, 'smooth', **up)  # risen and leant back over the trailing edge
    c.key(w0 - 4, 'smooth', **dict(up, lobeL_aim=np.array([0.5, 0.9, -0.3])))
    strike(c, mod, sk, 'lobeL', m, give=0.85)
    c.key(w1 + 12, 'smooth', **dict(zero, lobeL_aim=np.array([0.5, 0.6, 0.6]), lobeL_at=np.array([0.05, -0.05, 0.15]), lobeL2=(20.0, 0.0, 0.0)))
    c.key(m['frames'], 'smooth', **zero)
    c.mark(hit0=w0, hit1=w1)
    return c


def crest(sk, mod):
    """The right curl rolls a crest across from its right, a liquid rush, and is drawn back in for the far end's fall."""
    m = MOVES['nkai_crest']
    hit = m['hit']
    w0, w1 = hit['window']
    c = Clip('nkai_crest', m['frames'])
    r = rest(mod)
    zero = dict(r, morph_roll=0.0)
    c.key(0, **zero)
    way, out = reach(mod, sk, 'lobeR', centre(hit, w0))
    c.key(w0 - 6, 'smooth', **dict(r, lobeR_aim=way * 0.5 + np.array([-0.4, 0.6, -0.1]), lobeR_at=out * 0.4, morph_roll=0.8))
    strike(c, mod, sk, 'lobeR', m, extra=lambda f: {'morph_roll': 0.8 - 1.6 * (f - w0) / (w1 - w0)})
    c.key(m['frames'], 'smooth', **zero)
    c.mark(hit0=w0, hit1=w1)
    return c


def crest_2(sk, mod):
    """The left extension swells and lifts, then falls back on the place in a wide splat; it slackens and draws in."""
    m = MOVES['nkai_crest_2']
    hit = m['hit']
    w0, w1 = hit['window']
    c = Clip('nkai_crest_2', m['frames'])
    r = rest(mod)
    zero = dict(r, tipL2=(0.0, 0.0, 0.0), morph_gather=0.0)
    c.key(0, **zero)
    way, out = reach(mod, sk, 'tipL', centre(hit, w0))
    c.key(w0 - 5, 'smooth', **dict(zero, tipL_aim=way + np.array([0.0, 0.9, -0.2]), tipL_at=out * 0.6, tipL2=(-14.0, 0.0, 0.0), morph_gather=0.3))  # swollen and lifted
    strike(c, mod, sk, 'tipL', m, extra=lambda f: {'tipL2': (0.0, 0.0, 0.0), 'morph_gather': 0.0})
    c.key(w1 + 12, 'smooth', **dict(zero, tipL_aim=mod.chain_dir('tipL') + np.array([0.0, -0.1, 0.2]), tipL_at=np.array([0.0, -0.02, 0.15])))
    c.key(m['frames'], 'smooth', **zero)
    c.mark(hit0=w0, hit1=w1)
    return c


def glob(sk, mod):
    """The left curl bells upward, the mass gathered under it and a bubbling in it, and a bead leaves its lip high; it sinks back."""
    m = MOVES['nkai_glob']
    at = m['volley']['frame']
    c = Clip('nkai_glob', m['frames'])
    r = rest(mod)
    zero = dict(r, lobeL2=(0.0, 0.0, 0.0), morph_gather=0.0, morph_quiver=0.0)
    c.key(0, **zero)
    bell = dict(zero, lobeL_aim=np.array([0.2, 1.0, 0.05]), lobeL_at=np.array([-0.05, 0.12, 0.0]), lobeL2=(-24.0, 0.0, 0.0), morph_gather=0.6)
    c.key(at - 16, 'smooth', **bell)
    c.key(at - 4, 'smooth', **dict(bell, lobeL2=(-32.0, 0.0, 0.0)))
    c.key(at, 'out', **dict(bell, lobeL_aim=np.array([0.1, 0.9, 0.45]), lobeL2=(16.0, 0.0, 0.0), morph_gather=0.2))  # the lip flung forward: the bead goes
    c.key(at + 20, 'smooth', **dict(zero, lobeL2=(6.0, 0.0, 0.0)))
    c.key(m['frames'], 'smooth', **zero)

    def bubble(f, ch):  # bubbling under the skin before it goes
        ch.add('morph_quiver', 0.8 * sin(tau * f / 7.0) * max(0.0, min(1.0, (f - 10) / 20.0)) * max(0.0, 1.0 - max(0, f - at) / 10.0))
    c.layer(bubble)
    c.mark(loose=at, cry=at - 14)
    return c


def thread(sk, mod):
    """The right curl lowers and narrows in line with its prey, drawn tight from the mass, and a thread tears from its lip, flat."""
    m = MOVES['nkai_thread']
    at = m['volley']['frame']
    c = Clip('nkai_thread', m['frames'])
    r = rest(mod)
    zero = dict(r, lobeR2=(0.0, 0.0, 0.0), morph_gather=0.0)
    c.key(0, **zero)
    level = dict(zero, lobeR_aim=np.array([-0.15, 0.45, 0.88]), lobeR_at=np.array([0.0, -0.05, 0.12]), lobeR2=(28.0, 0.0, 0.0), morph_gather=0.35)
    c.key(at - 14, 'smooth', **level)
    c.key(at - 2, 'smooth', **dict(level, lobeR_at=np.array([0.0, -0.06, 0.02]), lobeR2=(32.0, 0.0, 0.0)))  # drawn tight
    c.key(at, 'out', **dict(level, lobeR_at=np.array([0.0, -0.04, 0.22]), lobeR2=(24.0, 0.0, 0.0)))  # the thread torn off
    c.key(at + 18, 'smooth', **dict(zero, lobeR2=(6.0, 0.0, 0.0)))
    c.key(m['frames'], 'smooth', **zero)
    c.mark(loose=at, cry=at - 12)
    return c


def made(sk, mod):
    return [make(sk, mod) for make in (flick, fold, crest, crest_2, glob, thread)]
