"""python3 gal2.py <new|old>: the merged game's photographs (new: 5177 with the dressed models; old: 5176, today's main) into gal2/<side>, four forms at a time: first those to be judged
(judge2.txt: ahead, aslant behind, behind, at play), then the rest (ahead and at play; of the old game only those of sample2.txt). A form waits while its name is in wait2.txt (still being dressed)."""
import json, os, subprocess, sys, time
S = '/tmp/claude-0/s/094454384426/scratchpad'; W = S + '/work'
side = sys.argv[1]; port = {'new': 5177, 'old': 5176}[side]
read = lambda n: open(f'{W}/{n}').read().split() if os.path.exists(f'{W}/{n}') else []
s = json.load(open(W + '/specs.json')); ALL = [tuple(x) for x in s['tripo'] + s['code'] + [l.split() for l in open(W + '/specs_more.txt')]]
tries = {}
def last(spec, view='play'): return f'{S}/gal2/{side}/{spec.replace(":", "-")}_lantern_{view}.png'
def stale(spec, asset, view):
    f, m = last(spec, view), f'{S}/worn/{asset}.s7m'
    return not os.path.exists(f) or (side == 'new' and os.path.exists(m) and os.path.getmtime(f) < os.path.getmtime(m))
def due():
    judge, sample, wait = read('judge2.txt'), read('sample2.txt'), (read('wait2.txt') + read('q7.txt') + read('held7.txt')) if side == 'new' else []
    first = [s for s, a in ALL if s in judge and a not in wait and (stale(s, a, 'play') or stale(s, a, 'back'))]
    rest = [s for s, a in ALL if s not in judge and a not in wait and (side == 'new' or s in sample) and stale(s, a, 'play')]
    key = lambda s: judge.index(s) if s in judge else 0
    return sorted([s for s in first if tries.get(s, 0) < 3], key=key), [s for s in rest if tries.get(s, 0) < 3]
while not os.path.exists(W + '/gal.stop'):
    first, rest = due(); some = (first or rest)[:4]
    if not some:
        if not (read('wait2.txt') + read('q7.txt') + read('held7.txt')) or side == 'old': break
        time.sleep(30); continue
    for x in some: tries[x] = tries.get(x, 0) + 1
    env = {**os.environ, **({'MODELS': S + '/worn'} if side == 'new' else {})}
    with open(W + f'/logs/gal2_{side}.log', 'a') as f:
        f.write(f'{time.strftime("%H:%M:%S")} {side} {" ".join(some)}\n'); f.flush()
        subprocess.run([W + '/slot3.sh', 'timeout', '1200', 'node', W + '/gallery.mjs', f'{S}/gal2/{side}', str(port), 'moon,lantern', 'arena', 'front,q34b,back,play' if first else 'front,play', *some], stdout=f, stderr=subprocess.STDOUT, env=env)
print(side, 'done; in vain:', [s for s, n in tries.items() if n >= 3])
