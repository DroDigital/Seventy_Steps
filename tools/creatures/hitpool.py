"""
The self-hit pass across the cores (2026-12-05): a creature's clips are measured each by itself (selfhit.clip_pairs), so they are shared
out to worker processes, the longest first, each a plain Python that never loads Blender: `python -I hitpool.py <file>` reads the body
once, then a clip's number on a line, and answers with that clip's pairs on a line. The numbers are those one process gives (the same
code on the same frames, compared whole against the pass as it was: docs/DECISIONS.md, 2026-12-05). How many workers: the cores, no more than the clips,
and no more than fit in the memory given (SELFHIT_GB, 10 by default, and what the machine has free), a worker counted at WORKER_GB;
SELFHIT_JOBS says it outright (1: no workers, the clips one after another in this process). A worker that fails gives its clips back
and they are measured here; the workers of a build that is stopped stop with it.
"""

from __future__ import annotations

import json
import os
import pickle
import queue
import subprocess
import sys
import tempfile
import threading
import time

HERE = os.path.dirname(os.path.abspath(__file__))
WORKER_GB = 0.8  # a worker's peak, measured at a horror's 14,000 triangles (docs/DECISIONS.md, 2026-12-05), with room


def jobs_for(n):
    """How many workers measure `n` clips."""
    if os.environ.get('SELFHIT_JOBS'):
        return max(1, min(n, int(os.environ['SELFHIT_JOBS'])))
    free = float(os.environ.get('SELFHIT_GB', 10))
    try:
        free = min(free, int(next(line for line in open('/proc/meminfo') if line.startswith('MemAvailable')).split()[1]) / 1048576 - 1.0)
    except (OSError, StopIteration):
        pass
    return max(1, min(n, os.cpu_count() or 1, int(free / WORKER_GB)))


def run(sk, lod, parts, clips, log=None, cloth=(), keep=None, jobs=None, soft=()):
    """selfhit.measure's work: {clip: pairs} in the clips' order, `keep` and `log` told of each clip as it is done."""
    import selfhit
    jobs = jobs_for(len(clips)) if jobs is None else max(1, min(jobs, len(clips)))
    out, lock, todo = {}, threading.Lock(), queue.Queue()

    def done(i, pairs):
        with lock:
            out[clips[i][0]] = pairs
            if keep:
                keep(clips[i][0], pairs)
            if log:
                log(clips[i][0], pairs)
    for i in sorted(range(len(clips)), key=lambda i: -len(clips[i][1])):
        todo.put(i)
    if jobs > 1:
        with tempfile.TemporaryDirectory() as tmp:
            path = os.path.join(tmp, 'body.pkl')
            pickle.dump({'sk': sk, 'lod': lod, 'parts': list(parts), 'clips': clips, 'cloth': tuple(cloth), 'soft': tuple(soft)}, open(path, 'wb'))
            threads = [threading.Thread(target=_feed, args=(path, todo, done)) for _ in range(jobs)]
            for t in threads:
                t.start()
            for t in threads:
                t.join()
    body = None
    while not todo.empty():  # one process, or what a failed worker gave back
        i = todo.get()
        body = body or selfhit.Body(sk, lod, parts)
        done(i, selfhit.clip_pairs(body, sk, clips[i], cloth, soft))
    return {c[0]: out[c[0]] for c in clips}


def _feed(path, todo, done):
    """One worker, fed clips until none is left; if it dies, the clip it had goes back."""
    env = dict(os.environ, OMP_NUM_THREADS='1', OPENBLAS_NUM_THREADS='1', MKL_NUM_THREADS='1')
    try:
        w = subprocess.Popen([sys.executable, '-I', os.path.abspath(__file__), path], stdin=subprocess.PIPE, stdout=subprocess.PIPE, text=True, env=env)
    except OSError:
        return
    while True:
        try:
            i = todo.get_nowait()
        except queue.Empty:
            break
        try:
            w.stdin.write(f'{i}\n')
            w.stdin.flush()
            line = w.stdout.readline()
            got = json.loads(line) if line else None
        except (OSError, ValueError):
            got = None
        if got is None:
            todo.put(i)
            print(f'  (a self-hit worker stopped; its clips are measured here)', file=sys.stderr, flush=True)
            break
        done(i, {tuple(k.split('|')): r for k, r in got.items()})
    try:
        w.stdin.close()
        w.wait(timeout=30)
    except (OSError, subprocess.TimeoutExpired):
        w.kill()


def _end_with(parent):
    """This worker ends when the build it works for does, not at the end of its clip (2026-12-22: those of stopped builds held the cores
    for a quarter of an hour)."""
    while os.getppid() == parent:
        time.sleep(2)
    os._exit(1)


def _work(path):
    """A worker: the body once, then a clip's pairs for each number read."""
    threading.Thread(target=_end_with, args=(os.getppid(),), daemon=True).start()
    sys.path.insert(0, HERE)
    import selfhit
    d = pickle.load(open(path, 'rb'))
    body = selfhit.Body(d['sk'], d['lod'], d['parts'])
    for line in sys.stdin:
        pairs = selfhit.clip_pairs(body, d['sk'], d['clips'][int(line)], d['cloth'], d.get('soft', ()))
        print(json.dumps({'|'.join(k): r for k, r in pairs.items()}), flush=True)


if __name__ == '__main__':
    _work(sys.argv[1])
