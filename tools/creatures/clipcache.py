"""
A measure of a creature's clips kept per clip (2026-12-04): each clip's result is kept in the creature's work folder under a digest of
what every clip shares (the body, the measure's own numbers) and that clip's own frames, so a build that changes one clip measures that
one again and nothing else. selfhit.py and formhit.py keep theirs this way: before, one digest over every clip made a one-clip change
measure all of them again, about an hour a creature.
"""

from __future__ import annotations

import json
import os


def kept(path, base, clips, name_of, bytes_of, run, each=False, others=False):
    """`run(clips)` -> {name: {(a, b): row}} for the clips whose digest (`base`, a hashlib object over what all share, then the clip's
    `bytes_of(clip)`) is not kept in `path`; the rest read from it. Returns every clip's result in the clips' order. With `each`,
    `run(clips, keep)` calls `keep(name, pairs)` as each clip is done and the file is written then (2026-12-05), so a run that is
    stopped has lost only the clips it was in the middle of. With `others` (2026-12-11: build.py --only), the clips kept that are not
    among `clips` stay in the file as they were, so a later build finds them, and measures again only those whose frames have changed."""
    old = json.load(open(path)) if os.path.exists(path) else {}
    rest = dict(old.get('clips', {})) if others and old.get('version') == 2 else {}
    if 'key' in old:  # the first form, one digest over every clip in order: still good if nothing has changed since, and read as such
        whole = base.copy()
        for c in clips:
            whole.update(bytes_of(c))
        old = {n: {'key': None, 'pairs': p} for n, p in old['result'].items()} if old['key'] == whole.hexdigest() else {}
        trust = True
    else:
        old, trust = old.get('clips', {}) if old.get('version') == 2 else {}, False
    keys, todo, out = {}, [], {}
    for c in clips:
        h = base.copy()
        h.update(bytes_of(c))
        name = name_of(c)
        keys[name] = h.hexdigest()
        if name in old and (trust or old[name]['key'] == keys[name]):
            out[name] = {tuple(k.split('|')): r for k, r in old[name]['pairs'].items()}
        else:
            todo.append(c)
    def write():
        mine = {n: {'key': keys[n], 'pairs': {'|'.join(k): r for k, r in out[n].items()}} for n in keys if n in out}
        json.dump({'version': 2, 'clips': {**{n: v for n, v in rest.items() if n not in keys}, **mine}}, open(path + '.part', 'w'))
        os.replace(path + '.part', path)  # whole or not at all: a run killed while writing leaves the file it had

    def keep(name, pairs):
        out[name] = pairs
        write()
    if todo:
        out.update(run(todo, keep) if each else run(todo))
    write()
    return {name_of(c): out[name_of(c)] for c in clips}
