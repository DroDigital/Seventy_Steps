"""prof.py <id> <level> [passes]: where one level's fitting spends its time"""
import cProfile, importlib, pstats, sys, time
sys.path[:0] = ['/tmp/claude-0/s/094454384426/scratchpad/work/repo/tools/creatures', '/tmp/claude-0/s/094454384426/scratchpad/work/repo/tools/creatures/creatures']
import numpy as np, s7m, wear, wear_bodies
from wear_fit import Worn, seen_as
name, k = sys.argv[1], int(sys.argv[2])
S = '/tmp/claude-0/s/094454384426/scratchpad/'
t = time.time()
mod = importlib.import_module(name); sk = mod.skeleton()
meta, blob = s7m.unpack(open(S + f'bare/{name}.s7m', 'rb').read())
shift = np.asarray(getattr(mod, 'SHIFT', (0.0, 0.0, 0.0)), float)
print('module', round(time.time() - t, 1)); t = time.time()
body = wear_bodies.of(name, mod, sk)
print('laid', round(time.time() - t, 1), len(body.laid.sources), 'sources'); t = time.time()
tex = {s.sheet: seen_as(wear.original(s.sheet)) for s in body.laid.sources}
print('textures', round(time.time() - t, 1)); t = time.time()
lod = wear.level(meta, blob, k, shift)
p = cProfile.Profile(); p.enable()
w = Worn(lod, body.laid, [tex[s.sheet] for s in body.laid.sources], 0.0, int(sys.argv[3]) if len(sys.argv) > 3 else 1)
p.disable()
print('worn', round(time.time() - t, 1), len(lod['tris']), '->', len(w.tri), 'off', round(w.off, 4), 'code', (w.source < 0).mean())
print('sources', np.bincount(w.source + 1, minlength=len(body.laid.sources) + 1))
pstats.Stats(p).sort_stats('cumulative').print_stats(28)
