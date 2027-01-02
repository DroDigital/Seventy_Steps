"""python3 shoot2.py [--near] <spec> [<spec> ...]: photographs these forms in the merged game (port 5177) as they are dressed now in $S/worn, by moon and by lantern, and lays them beside today's main
(port 5176): $S/packs2/<spec with - for :>.png: old left of new, first row moon ahead and lantern ahead, second row both at the distance of play. Single photographs (front, q34b aslant behind, back, play),
640 by 360 as the game shows them: $S/gal2/new and $S/gal2/old. A spec is <id>, <id>:eldritch, <id>:boss or <id>::1 (its second phase). One to four minutes a form while the machine is busy: give several at once."""
import os, subprocess, sys
S = '/tmp/claude-0/s/094454384426/scratchpad'; W = S + '/work'; VIEWS = 'front,q34b,back,play'
specs = [a for a in sys.argv[1:] if not a.startswith('-')]
os.makedirs(S + '/packs2', exist_ok=True)
file = lambda side, s, l, v: f'{S}/gal2/{side}/{s.replace(":", "-")}_{l}_{v}.png'
all_of = lambda side, s: [file(side, s, l, v) for l in ('moon', 'lantern') for v in VIEWS.split(',')]
for side, port in (('new', 5177), ('old', 5176)):
    some = [s for s in specs if side == 'new' or not all(os.path.exists(p) for p in all_of(side, s))]
    if not some: continue
    if side == 'new':
        for s in some:
            for p in all_of(side, s):
                if os.path.exists(p): os.remove(p)
    env = {**os.environ, **({'MODELS': S + '/worn'} if side == 'new' else {})}
    for k in range(0, len(some), 4):
        r = subprocess.run([W + '/slot.sh', 'timeout', '1200', 'node', W + '/gallery.mjs', f'{S}/gal2/{side}', str(port), 'moon,lantern', 'arena', VIEWS, *some[k:k + 4]], capture_output=True, text=True, env=env)
        said = [l for l in r.stdout.splitlines() if not l.startswith('done')]
        if said or r.returncode: print(side, some[k:k + 4], 'code', r.returncode, *said[-6:], r.stderr[-400:])
for s in specs: subprocess.run(['python3', W + '/pair.py', f'{S}/packs2/{s.replace(":", "-")}.png', S + '/gal2/old', S + '/gal2/new', s])
