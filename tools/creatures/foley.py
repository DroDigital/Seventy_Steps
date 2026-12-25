"""
Where a great body's clips are heard, and where its weight comes down (2026-12-24; docs/BOSS_WEIGHT.md, "How they are heard"). Two kinds
of marker are laid on a clip as the game plays it, by build.py, reclip.py and, on the shipped files, by this:

  - `land<k>_<bone>`: a mass comes down here. Found, not written: a frame on which what was sinking is stopped at the ground, the bone it
    comes down on, and how hard, `k` in tenths of the speed a body of its size falls at (1..9: `landings`). render/landings.ts answers it
    with the thump, the shake, the dust and what the ground throws up, in that place.
  - `snd_<name>`: a sound of the body's own (src/data/creatureFoley.ts), as TABLE below says for the clips whose module marks none; and
    `snd_flap` at each stroke of the wings of a winged creature that is no great body (wingbeats.py), which has no landings marked.

    python3 -I tools/creatures/foley.py [ids] [--write]     what each great or winged body's clips mark; --write: into the shipped files (their bytes
                                                            are not touched, only the clips' markers, so nothing need be measured again)
"""

from __future__ import annotations

import argparse
import os
import re
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path[:0] = [HERE, os.path.join(HERE, 'creatures')]

import numpy as np  # noqa: E402

import capfit  # noqa: E402
import s7m  # noqa: E402
import weigh  # noqa: E402
import wingbeats  # noqa: E402
from foley_table import TABLE  # noqa: E402

SPAN = 4  # frames either side of a landing its speed is read over
LEAST = 0.08  # of the speed a body its size falls at (√(g·height)), all its mass counted: what comes down softer is no landing
APART = 10  # frames between two landings of a clip
TOUCH = 0.05  # of its height: what stops with its skin higher over the ground than this has not come down on it
OFF = 0.05  # of its height: how far off the ground what lands has been, within the quarter of a second before...
HEAVY = 0.35  # ...but for a mass that heaves on the ground it lies on, falling as hard as this
STRUCK = 4  # the least a landing counts for that is the blow itself: it was driven
NEAR = 5  # frames: a landing this near the blow's strike is the strike
FLOOR = {'shantak': -2.5}  # metres: where the ground is in a body's clips that the game holds aloft (its sheet, `HANG`)
CAUGHT = 0.25  # of √(g·height): the whole of a body, stopped from this, is felt in the ground though nothing of it left the ground...
SOFT = 0.6  # ...at this share of what a fall as hard would be: its limbs give
HIDDEN = 60  # frames of an arrival before anything of it is out of the ground
HEAD = re.compile(r'(head|beak|jaw|maw|eye|neck|muzzle|tongue)', re.I)  # what no body comes down on where it has feet, a belly or arms to come down on
LIGHT = re.compile(r'(web|sail|feeler|lash|st\d|mw\d|up_)')  # what is skin, hair or a whip's end: it beats the air, or lies along the ground
WEIGHTLESS = {'hastur', 'umr_at_tawil', 'yog_sothoth', 'colour_out_of_space', 'azathoth', 'flying_polyp_boss', 'flying_polyp', 'yithian', 'yithian_archivist'}  # cloth with nothing in it, light, what hangs in the air, and a cone that glides on its base
LAND = re.compile(r'^land([1-9])_(.+)$')


def reaches(body):
    """How far under its middle each part of a body's bulk may reach: the radius its skin lies within, metres in the game."""
    pos, bi, bw = (np.asarray(body.lod[k]) for k in ('pos', 'bi', 'bw'))
    bi, own = bi.reshape(-1, 4), np.asarray(bw, float).reshape(-1, 4).argmax(1)
    of = bi[np.arange(len(bi)), own]
    out = np.zeros(len(body.bulk))
    for i in np.unique(of):
        out[i] = np.percentile(np.linalg.norm(np.asarray(pos, float)[of == i] - body.centre[i], axis=1), 60)
    return out[body.bulk > 0] * body.scale


def landings(body, name, points, move):
    """[(frame, bone, k)]: where a clip's mass comes down on the ground, and how hard."""
    if body.name in WEIGHTLESS:
        return []
    bulk = body.bulk[body.bulk > 0]
    bones = [b['name'] for b, m in zip(body.meta['bones'], body.bulk) if m > 0]
    solid = np.array([not LIGHT.match(b) for b in bones])
    y = points[:, :, 1]
    clear = y - reaches(body)[None] - FLOOR.get(body.name, 0.0)  # how far each part is off the ground
    if body.name not in FLOOR:
        clear -= max(0.0, float(np.percentile(clear[0][solid], 1)))  # (a rig whose ground is not quite at nought)
    sink = np.maximum(0.0, -np.diff(y, axis=0)) * 60  # how fast each part goes down, m/s
    n = len(sink)
    if n < 3 * SPAN:
        return []
    lost = np.zeros((n, len(bulk)))
    for f in range(2, n - 2):
        before = sink[max(0, f - SPAN):f].max(axis=0)
        after = sink[f:f + SPAN].mean(axis=0)
        still = y[f] <= y[max(0, f - 1):f + SPAN + 1].min(axis=0) + 0.03 * body.height  # (it has got to where it stays)
        lost[f] = np.where(still & solid, np.maximum(0.0, before - after), 0.0) * bulk
    hard = lost.sum(axis=1) / body.root
    at = weigh.strike(move) if move else None
    out = []
    for f in np.argsort(-hard):
        if hard[f] < LEAST:
            break
        if f < (HIDDEN if name.startswith('arrive') else 4):
            continue
        if any(abs(f - g) < APART for g, *_ in out):
            continue
        part = lost[f] > 0.03 * lost[f].sum()
        foot = int(np.where(part, clear[f], np.inf).argmin())
        fell = clear[max(0, f - 16):f + 1, foot].max() - clear[f, foot]
        if clear[f, foot] > TOUCH * body.height or (fell < OFF * body.height and hard[f] < HEAVY):
            continue
        out.append((int(f), bones[foot], int(np.clip(round(hard[f] * 10), 1, 9))))
    if move or name.split('@')[0] == 'death':
        out += borne(body, bones, solid, points, clear, out)
    if at and out:
        i = min(range(len(out)), key=lambda i: abs(out[i][0] - at[0]))
        if -NEAR <= out[i][0] - at[0] <= max(NEAR, at[1] - at[0] if at[2] == 'hit' else 0):
            out[i] = (at[0], out[i][1], max(out[i][2], STRUCK if at[2] in ('hit', 'wave', 'marks') else 1))
    if name.split('@')[0] == 'death':  # (what is drawn down into the ground as it dies does not come down on it)
        middle = y @ bulk
        out = [l for l in out if middle[min(l[0] + 20, len(middle) - 1)] > FLOOR.get(body.name, 0.0)]
    return sorted(out)


def borne(body, bones, solid, points, clear, found):
    """The landings of a blow that no part comes down in: the whole of the body, let down a tenth of its height or more, is caught by limbs that
    were on the ground all the while (a skirt of tentacles, a tail, bent legs), and the ground has its weight all the same, but softer."""
    middle = points[:, :, 1] @ body.bulk[body.bulk > 0]
    sink = -np.diff(middle) * 60 / body.root
    out, top, f = [], 0, 0
    while f + 6 < len(sink):
        if sink[f] < 0:
            top = f + 1
        if sink[f] >= CAUGHT and sink[f + 6] <= sink[f] * 0.3 and middle[top] - middle[f + 6] >= weigh.FALL * body.height:
            g = f + 3
            under = np.where(solid & np.array([not HEAD.match(b) for b in bones]), clear[g], np.inf)
            if under.min() <= TOUCH * body.height and not any(abs(g - k) < APART for k, *_ in found + out):
                on = np.nonzero(under <= TOUCH * body.height)[0]  # (what bears it: of what is on the ground, the nearest to under its middle)
                amid = body.bulk[body.bulk > 0] @ points[g][:, [0, 2]]
                out.append((int(g), bones[int(on[np.linalg.norm(points[g][on][:, [0, 2]] - amid, axis=1).argmin()])], int(np.clip(round(sink[f] * SOFT * 10), 1, 9))))
            f += 6
        f += 1
    return out


def beats(body, points, loop):
    """The frames a wing begins to be driven down: the middle of its skins turns from rising to falling, and falls far enough to be a stroke."""
    names = [b['name'] for b, m in zip(body.meta['bones'], body.bulk) if m > 0]
    wing = [i for i, n in enumerate(names) if re.search(r'(web|sail).*[2-9]', n)]
    root = points[:, names.index('hips'), 1] if 'hips' in names else 0
    y = points[:, wing, 1].mean(axis=1) - root
    n = len(y) - 1
    out, f = [], 0
    while f < n:
        if y[f + 1] < y[f]:
            g = f
            while g < n and y[g + 1] <= y[g] + 1e-4:
                g += 1
            if y[f] - y[g] > 0.12 * body.height:
                out.append(min(f + 2, n - 1))
            f = g
        else:
            f += 1
    return out


def foot_at(body, points, f):
    """The bone that has come down furthest onto the ground by frame `f` in the quarter of a second before it."""
    names = [b['name'] for b, m in zip(body.meta['bones'], body.bulk) if m > 0]
    clear = points[:, :, 1] - reaches(body)[None] - FLOOR.get(body.name, 0.0)
    fell = clear[max(0, f - 16):f + 1].max(axis=0) - clear[f]
    solid = np.array([not LIGHT.match(b) and not HEAD.match(b) for b in names])
    return names[int(np.where(solid, np.minimum(fell, 0.4 * body.height) - np.maximum(clear[f], 0), -np.inf).argmax())]


def when(word, clip, at):
    """A TABLE time as a frame of the clip."""
    n = clip['frames']
    if isinstance(word, float):
        f = round(word * n)
    elif isinstance(word, int):
        f = word
    else:
        base, by = re.match(r'(strike|end)([+-]\d+)?$', word).groups()
        if at is None:
            raise SystemExit(f'{clip["name"]}: {word}: it does not strike')
        f = (at[0] if base == 'strike' else at[1] - 1) + int(by or 0)
    return int(np.clip(f, 1, n - 2))


def heard(body):
    """Whether this marks a body's clips: a great one's, and a winged one's of any size."""
    return body.height >= weigh.W['great'] or body.name in wingbeats.WINGS


def marks(body, c):
    """The markers a clip is to carry besides its module's own: its landings and its sounds."""
    base = c['name'].split('@')[0]
    move = body.played.get(base)
    at = weigh.strike(move) if move else None
    own = {k for k in c['markers'] if k.startswith('snd_')} - set(c.get('laid', ()))
    if body.name in wingbeats.WINGS:
        flaps = [] if own else wingbeats.flaps(body, c, at)
        return {'snd_flap': flaps} if flaps else {}
    points = body.points(c)
    out = {}
    if not c['loop']:
        for f, bone, k in landings(body, c['name'], points, move):
            out.setdefault(f'land{k}_{bone}', []).append(f)
    rows = TABLE.get(body.name, {})
    for name, times in rows.get(c['name'], rows.get(base, {})).items():
        if name == 'beats':
            for f in beats(body, points, c['loop']):
                out.setdefault(f'snd_{times[0]}', []).append(f)
        elif name.startswith('land'):
            for f in (when(t, c, at) for t in times):
                if not any(abs(g - f) < APART for k, v in out.items() if k.startswith('land') for g in v):
                    out.setdefault(f'{name}_{foot_at(body, points, f)}', []).append(f)
        elif f'snd_{name}' not in own:
            out[f'snd_{name}'] = sorted({when(t, c, at) for t in times})
    return out


def marked(name, meta, blob, clips):
    """The clips with their landings and their sounds marked on them (clips as keykit.bake gives them, laid out on the game's frames)."""
    import json
    if not os.path.exists(weigh.GAME) or name not in json.load(open(weigh.GAME)):
        return clips
    data = bytes(blob.bytes() if hasattr(blob, 'bytes') else blob)
    body = weigh.Body(name, meta, data, s7m.lod(meta, data, 0))
    if not heard(body):
        return clips
    out, meta['foley'] = [], {**meta.get('foley', {})}
    for c in clips:
        fresh = marks(body, c)
        meta['foley'][c['name']] = sorted(k for k in fresh if k.startswith('snd_'))
        out.append({**c, 'markers': {**c['markers'], **fresh}})
    meta['foley'] = {k: v for k, v in meta['foley'].items() if v}
    return out


def lay(name):
    """The same, on a shipped file: its clips' markers alone are written again, its bytes are as they were."""
    meta, blob = weigh.shipped_at(name)
    if not meta['lods']:
        return None
    body = weigh.Body(name, meta, blob, s7m.lod(meta, blob, 0))
    if not heard(body):
        return None
    laid = meta.get('foley', {})  # (what this laid before, to be laid anew)
    meta['foley'] = {}
    for clip in meta['clips']:
        clip['markers'] = {k: v for k, v in clip['markers'].items() if not LAND.match(k) and k not in laid.get(clip['name'], ())}
        fresh = marks(body, weigh.shipped(body, clip, weigh.Names(meta)))
        clip['markers'] = {**clip['markers'], **fresh}
        if any(k.startswith('snd_') for k in fresh):
            meta['foley'][clip['name']] = sorted(k for k in fresh if k.startswith('snd_'))
    if not meta['foley']:
        del meta['foley']
    out = s7m.Blob()
    out.add(np.frombuffer(bytes(blob), np.uint8))
    path = os.path.join(capfit.MODELS, f'{name}.s7m')
    data = s7m.pack(meta, out)
    if s7m.unpack(data)[1][:len(blob)] != blob:
        raise SystemExit(f'{name}: its bytes would not be as they were: not written')
    if data != open(path, 'rb').read():
        open(path, 'wb').write(data)
    return name


def told(name):
    """What a shipped body's clips mark, line by line."""
    if not weigh.shipped_at(name)[0]['lods']:  # (a form drawn of ribbons and light, with no body to come down)
        return []
    body = weigh.Body(name)
    if not body.great and body.name not in wingbeats.WINGS:
        return []
    out = [f'{name} ({body.height:.1f} m)']
    for clip in body.meta['clips']:
        c = weigh.shipped(body, clip, weigh.Names(body.meta))
        move = body.played.get(clip['name'].split('@')[0])
        at = weigh.strike(move) if move else None
        fresh = marks(body, {**c, 'laid': body.meta.get('foley', {}).get(clip['name'], ())})
        own = {k: v for k, v in clip['markers'].items() if k.startswith('snd_') and k not in fresh and k not in body.meta.get('foley', {}).get(clip['name'], ())}
        lands = ' '.join(f'{k}{v}' for k, v in fresh.items())
        kept = ' '.join(f'{k}{v}' for k, v in own.items())
        strikes = f'strikes {at[0]}-{at[1]} {at[2]}' if at else ''
        out.append(f'  {clip["name"]:24s} {"loop" if clip["loop"] else "":4s} {clip["frames"]:4d} {strikes:24s} {lands}   (its own: {kept})')
    return out


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('ids', nargs='*')
    ap.add_argument('--write', action='store_true')
    a = ap.parse_args()
    ids = a.ids or sorted(f[:-4] for f in os.listdir(capfit.MODELS) if f.endswith('.s7m'))
    from concurrent.futures import ProcessPoolExecutor
    with ProcessPoolExecutor(os.cpu_count()) as pool:  # (a creature a core)
        for lines in pool.map(lay if a.write else told, ids):
            if lines:
                print(lines if a.write else '\n'.join(lines))


if __name__ == '__main__':
    main()
