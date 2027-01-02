"""python3 gal.py: photographs every form in the old game and in the new, eight at a time, under the lock the agents take for a browser too. A form is
photographed in the new game once its model has been dressed since `since.txt` was written (an old picture of a newer model is made again)."""
import json, os, re, subprocess, time
S = '/tmp/claude-0/s/094454384426/scratchpad'; W = S + '/work'
VIEWS = 'front,q34b,back,play'
def left(): return int(re.search(r'MemAvailable:\s+(\d+)', open('/proc/meminfo').read()).group(1)) / 1e6
def specs():
    s = json.load(open(W + '/specs.json')); more = [l.split() for l in open(W + '/specs_more.txt')] if os.path.exists(W + '/specs_more.txt') else []
    return [tuple(x) for x in s['tripo'] + s['code'] + more]
def last(side, spec): return f'{S}/gal/{side}/{spec.replace(":", "-")}_lantern_play.png'
def due():
    since = os.path.getmtime(W + '/since.txt'); new, old = [], []
    light = os.path.getmtime(W + '/light.txt') if os.path.exists(W + '/light.txt') else 0
    skip = open(W + '/gal_skip.txt').read().split() if os.path.exists(W + '/gal_skip.txt') else []
    for spec, asset in specs():
        m = f'{S}/worn/{asset}.s7m'
        if asset not in skip and os.path.exists(m) and os.path.getmtime(m) > since and (not os.path.exists(last('new', spec)) or os.path.getmtime(last('new', spec)) < max(os.path.getmtime(m), light)): new.append(spec)
        if not os.path.exists(last('old', spec)): old.append(spec)
    return new, sorted(old, key=lambda s: s not in new)
if __name__ == "__main__":  # python3 gal.py <new|old> [spec ...]: that side alone (these forms, whatever their age), until nothing is due
    import sys
    side, only = sys.argv[1], sys.argv[2:]
    port, tries = {'new': int(os.environ.get('PORT', 5175)), 'old': 5174}[side], {}
    while not os.path.exists(W + '/gal.stop'):
        some = [s for s in (only or due()[side == 'old']) if tries.get(s, 0) < (1 if only else 3)][:4]
        if not some: break
        while left() < 5.0: time.sleep(4)
        for s in some: tries[s] = tries.get(s, 0) + 1
        env = {**os.environ, **({'MODELS': S + '/worn'} if side == 'new' else {})}
        with open(W + f'/logs/gal_{side}.log', 'a') as f:
            f.write(f'{time.strftime("%H:%M:%S")} {side} {" ".join(some)}\n'); f.flush()
            subprocess.run([W + '/slot.sh', 'timeout', '900', 'node', W + '/gallery.mjs', f'{S}/gal/{side}', str(port), 'moon,lantern', 'arena', VIEWS, *some], stdout=f, stderr=subprocess.STDOUT, env=env)
    print(side, 'nothing more is due; tried in vain:', [s for s in tries if s in due()[side == 'old']])
