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


WORKER_GB = 3.0  # a worker's room: a fork of a build holding its clay grows past a gigabyte (2026-12-19: four on 15 GB lost two)


def _jobs(n, jobs):
    """How many workers solve `n` clips: SOLVE_JOBS, else the cores, no more than the free memory holds."""
    if os.environ.get('SOLVE_JOBS'):
        return max(1, min(n, int(os.environ['SOLVE_JOBS'])))
    free = 8.0
    try:
        free = int(next(line for line in open('/proc/meminfo') if line.startswith('MemAvailable')).split()[1]) / 1048576 - 1.0
    except (OSError, StopIteration):
        pass
    return max(1, min(n, jobs or os.cpu_count() or 1, int(free / WORKER_GB)))


def solve(mod, sk, clips, jobs=None):
    """[(rot, pos, notes)] for each of `clips` (keykit.Clip), in their order. A worker that dies (the memory) cannot stall the build:
    the clips it did not give back are solved here, one after another."""
    from concurrent.futures import ProcessPoolExecutor
    from concurrent.futures.process import BrokenProcessPool
    jobs = _jobs(len(clips), jobs)
    got = {}
    if jobs > 1 and 'fork' in multiprocessing.get_all_start_methods():
        order = sorted(range(len(clips)), key=lambda i: -clips[i].frames)  # (the longest first)
        try:
            with ProcessPoolExecutor(jobs, multiprocessing.get_context('fork'), _start, (mod, sk, clips)) as pool:
                futures = {i: pool.submit(_solve, i) for i in order}
                for i, fut in futures.items():
                    try:
                        got[i] = fut.result()
                    except BrokenProcessPool:
                        break
        except BrokenProcessPool:
            pass
        if len(got) < len(clips):
            print(f'  solving: a worker was lost, {len(clips) - len(got)} clips solved here')
    _start(mod, sk, clips)
    for i in range(len(clips)):
        if i not in got:
            got[i] = _solve(i)
    return [got[i] for i in range(len(clips))]
