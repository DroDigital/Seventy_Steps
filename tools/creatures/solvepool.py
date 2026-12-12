"""
A creature's clips solved across the cores (2026-12-11, for capcheck.py and build.py --only): each clip by keykit.solve_clip in a worker
forked from this process (so its module, its skeleton and its chains' pusher are made once a worker), the results in the clips' order,
the same numbers one process gives. SOLVE_JOBS says how many workers (1: here, one after another); by default the cores, no more than the
clips. Where a fork is not to be had, one after another here.
"""

from __future__ import annotations

import multiprocessing
import os

_MOD = _SK = _PUSH = _CLIPS = None


def _start(mod, sk, clips):
    global _MOD, _SK, _PUSH, _CLIPS
    import chainapart
    _MOD, _SK, _PUSH, _CLIPS = mod, sk, chainapart.of(mod, sk), clips


def _solve(i):
    """Clip `i` (a clip keys lambdas, which do not pickle: a worker has the clips as they were forked)."""
    import keykit
    return keykit.solve_clip(_MOD, _SK, _CLIPS[i], _PUSH)


def solve(mod, sk, clips, jobs=None):
    """[(rot, pos, notes)] for each of `clips` (keykit.Clip), in their order."""
    jobs = int(os.environ.get('SOLVE_JOBS', 0)) or jobs or os.cpu_count() or 1
    jobs = max(1, min(jobs, len(clips)))
    if jobs > 1 and 'fork' in multiprocessing.get_all_start_methods():
        order = sorted(range(len(clips)), key=lambda i: -clips[i].frames)  # (the longest first)
        with multiprocessing.get_context('fork').Pool(jobs, _start, (mod, sk, clips)) as pool:
            got = dict(zip(order, pool.map(_solve, order, chunksize=1)))
        return [got[i] for i in range(len(clips))]
    _start(mod, sk, clips)
    return [_solve(i) for i in range(len(clips))]
