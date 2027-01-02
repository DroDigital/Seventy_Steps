"""python3 shoot.py <spec> [<spec> ...]: photographs these forms in the running game as they are dressed now in $S/worn (about a minute or two each: the game is drawn in
software), by moon and by lantern, and lays them beside the old game's photographs. A spec is <id>, <id>:eldritch, <id>:boss or <id>::1 (its second phase). It writes
  $S/packs/<spec with - for :>_game.png   moon OLD | moon NEW | lantern OLD | lantern NEW, a row a view: from ahead, a quarter round from behind, from behind
  $S/packs/<spec>_play.png                as the player sees it (moon old | new, lantern old | new)
and keeps each photograph, 640 by 360 as the game shows it, in $S/gal/new and $S/gal/old."""
import glob, os, subprocess, sys
sys.path[:0] = ['/tmp/claude-0/s/094454384426/scratchpad/work']
from gal import S, W, VIEWS
from packs import compose
for spec in sys.argv[1:]:
    k = spec.replace(':', '-')
    for side, port in (('new', 5175), ('old', 5174)):
        have = [f'{S}/gal/{side}/{k}_{l}_{v}.png' for l in ('moon', 'lantern') for v in VIEWS.split(',')]
        if side == 'new':
            for p in have:
                if os.path.exists(p): os.remove(p)
        elif all(os.path.exists(p) for p in have): continue
        env = {**os.environ, **({'MODELS': S + '/worn'} if side == 'new' else {})}
        r = subprocess.run([W + '/slot.sh', 'timeout', '600', 'node', W + '/gallery.mjs', f'{S}/gal/{side}', str(port), 'moon,lantern', 'arena', VIEWS, spec], capture_output=True, text=True, env=env)
        said = [l for l in r.stdout.splitlines() if not l.startswith('done')]
        if said or r.returncode: print(side, spec, 'code', r.returncode, *said[-6:], r.stderr[-400:])
    for f in (f'{S}/packs/{k}_play.png', f'{S}/packs/{k}_game.png'):
        if os.path.exists(f): os.remove(f)
    import time; time.sleep(3.2); compose(spec)
