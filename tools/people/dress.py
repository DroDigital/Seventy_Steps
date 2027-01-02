"""
A townsperson given the picture the generator made for them, as it was made (the author, 2026-12-27: "Also improve the player characters' and NPC textures as
well"; docs/FIGURE_MODELS.md):

    python3 -I tools/people/dress.py [<name> ...] [--from <dir>] [--out <dir>]

It takes the body bake.py wrote (public/people, or `--from`) and leaves its shape, its bones and its weights as they are. The generated body is laid into the
same rest pose by the same fit (fit.py), and the shipped mesh is cut along the edges of its unwrap and worn on it, as the creatures are (tools/creatures/
wear.py says how). The picture goes to public/people/textures, untouched but for the four that mend.py mends, and beside it the few triangles that no cutting
brings right, laid out anew (`<name>_laid.jpg`, wear_anew.py); the small page the file keeps is worn till they are in.
"""

from __future__ import annotations

import argparse
import hashlib
import json
import os
import sys
import time
from pathlib import Path

HERE = Path(__file__).resolve().parent
sys.path[:0] = [str(HERE), str(HERE.parent / 'creatures'), str(HERE.parent / 'creatures' / 'creatures')]

import bpy  # noqa: E402,F401
import numpy as np  # noqa: E402

import s7m  # noqa: E402
import wear  # noqa: E402
import wear_bodies  # noqa: E402
import wear_sheet  # noqa: E402
import wear_source  # noqa: E402
from bake import CAST, yoke  # noqa: E402
from fit import Fit  # noqa: E402
from mend import mended  # noqa: E402
from source import BUILD, Source  # noqa: E402

PEOPLE = HERE.parents[1] / 'public' / 'people'
PIXEL = (0.0048, 0.034, 0.072)  # metres a pixel of the game covers where each level is seen from the nearest: a person is talked to from two metres
YOKE = 85  # rounds that fair out the fold at the armhole on the generator's mesh, whose edges are a fifth as long as those of the mesh it was fitted for in four


def picture(name, source):
    """The generated body's texture as it came with it, given the person's name among the pictures the tool can dress a body in."""
    path = BUILD / f'{source}.glb'
    if hashlib.sha256(path.read_bytes()).hexdigest() != CAST[name]['sha256']:
        raise SystemExit(f'{name}: tools/people/build/{source}.glb is not the download sources.json names')
    body = Source(path)
    kept = BUILD / f'{name}.jpg'
    kept.write_bytes(mended(name, body.P, body.T, body.UV, body.tex, body.picture))
    wear_sheet.ELSEWHERE[name] = str(kept)
    return body


def laid(name, rig):
    """The generated body in the rest pose the game's body has: its points, triangles and unwrap."""
    source = CAST[name]['selected']
    body = picture(name, source)
    fit = Fit(rig, body.P, grip=.069 if source != name else .092)
    placed = fit.place(body.P)[0]
    _, first, one = np.unique(np.round(body.P / 1e-6).astype(np.int64), axis=0, return_index=True, return_inverse=True)  # (its unwrap doubles the points along its seams)
    one = one.reshape(-1)
    whole = placed[first]
    yoke(whole, one[body.T], fit, YOKE)
    return whole[one], body.T, body.UV


def dress(name, rig, source=None, out=None):
    began = time.time()
    was = (Path(source or PEOPLE) / f'{name}.s7m').read_bytes()
    meta, blob = s7m.unpack(was)
    if 'sheet' in meta:
        raise SystemExit(f'{name}: they wear their picture already: give the body bake.py wrote (--from)')
    body = wear_bodies.Body([wear_source.Source(name, *laid(name, rig))], meta['height'], reach=0.2)
    meta, blob, _, _, said = wear.fitted(name, meta, blob, body, ['base'], np.zeros(3), pixels=PIXEL)
    meta['sheet']['from'] = 'people'
    now = s7m.pack(meta, blob)
    to = Path(out or PEOPLE)
    to.mkdir(parents=True, exist_ok=True)
    (to / f'{name}.s7m').write_bytes(now)
    print(f'{name}: {said}; {len(was) // 1000} -> {len(now) // 1000} kB; {time.time() - began:.0f} s', flush=True)


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('people', nargs='*')
    ap.add_argument('--from', dest='source')
    ap.add_argument('--out')
    a = ap.parse_args()
    wear_sheet.TEXTURES = str(Path(a.out or PEOPLE) / 'textures')
    os.makedirs(wear_sheet.TEXTURES, exist_ok=True)
    rigs = json.loads((BUILD / 'bind.json').read_text())
    for name in a.people or [n for n in rigs if n in CAST and n != 'investigator']:
        dress(name, rigs[name], a.source, a.out)


if __name__ == '__main__':
    main()
