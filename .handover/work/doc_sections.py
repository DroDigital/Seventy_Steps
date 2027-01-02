"""python3 -I doc_sections.py <checkout> <models dir> [--write] [id …]: the dated section on the unbaked pictures for each creature's own document, from the model's file and its mends."""
import ast, os, re, sys, textwrap
R = '/home/user/Seventy_Steps'; S = '/tmp/claude-0/s/094454384426/scratchpad'
sys.path[:0] = [R + '/tools/creatures']
import numpy as np, s7m
from PIL import Image
root, models = sys.argv[1], sys.argv[2]
write, ids = '--write' in sys.argv, [a for a in sys.argv[3:] if not a.startswith('--')]
DOCS = root + '/docs/creature_models/'
sys.path[:0] = [R + '/tools/creatures/creatures']
src = open(R + '/tools/creatures/wear_bodies.py').read(); ANEW = eval(src[src.index('ANEW = {') + 7: src.index('\n}\n', src.index('ANEW = {')) + 2])
LAID = re.compile(r'_laid(_|$)')
BUILT_ANEW = {'gnoph_keh': 'the body built anew for it on 2026-12-29', 'curwen_pit_thing': 'its third limb built anew for it on 2026-12-29', 'elder_thing': 'the body built anew for it on 2026-12-28'}
SKIN = {'eldritch': 'its eldritch skin', 'base': 'the idol of stone', 'white': 'his white hair', 'gazing': 'the face that presses through his cloth'}
HEAD = "## The generator's own pictures, worn unbaked (2026-12-28)"
BUILT = ('being_from_beyond', 'brown_jenkin', 'child_of_yig', 'formless_spawn', 'haunter_of_the_dark', 'rat_swarm', 'shunned_house_entity', 'the_unnamable')
FORM = {'deep_one_eldritch': 'its eldritch form', 'flying_polyp_boss': 'the great form', 'high_priest_eldritch': 'its eldritch form', 'nyarlathotep_eldritch': 'its eldritch form', 'serpent_man_eldritch': 'its eldritch form',
        'shoggoth_boss': 'the great form', 'whisperer_eldritch': 'its eldritch form', 'zkauba_eldritch': 'his own body'}


def grain(meta, blob, size):
    l = meta['lods'][0]; b = bytes(blob)
    lod = s7m.lod(meta, blob, 0); P = np.asarray(lod['pos'], float); t = np.frombuffer(b, s7m.named(l['verts']), l['tris'] * 3, l['idx']).reshape(-1, 3).astype(int)
    uv = np.frombuffer(b, '<u2', l['verts'] * 2, l['uv']).reshape(-1, 2) / 65535.0 * size
    a, c = P[t], uv[t]
    solid = np.linalg.norm(np.cross(a[:, 1] - a[:, 0], a[:, 2] - a[:, 0]), axis=1)
    d, e = c[:, 1] - c[:, 0], c[:, 2] - c[:, 0]
    flat = np.abs(d[:, 0] * e[:, 1] - d[:, 1] * e[:, 0])
    ok = solid > 1e-10
    return float(np.sqrt(flat[ok].sum() / solid[ok].sum())), t, c, solid  # as the dressing tool measures it (wear.py `grain_of`)


def mends():
    out = {}
    for f in sorted(os.listdir(R + '/tools/creatures/mends')):
        if f.endswith('.py') and f != '__init__.py':
            tree = ast.parse(open(f'{R}/tools/creatures/mends/{f}').read())
            says = {n.name: ' '.join((ast.get_docstring(n) or '').split()) for n in tree.body if isinstance(n, ast.FunctionDef)}
            for n in tree.body:
                if isinstance(n, ast.Assign) and getattr(n.targets[0], 'id', '') == 'MENDED' and isinstance(n.value, ast.Dict):
                    for k, v in zip(n.value.keys, n.value.values):
                        fn = v.id if isinstance(v, ast.Name) else (v.func.id if isinstance(v, ast.Call) else '')
                        out[k.value] = (f, says.get(fn, ''))
    return out


def section(id_):
    now = open(f'{models}/{id_}.s7m', 'rb').read(); was = open(f'{S}/bare/{id_}.s7m', 'rb').read()
    m, b = s7m.unpack(now); o, ob = s7m.unpack(was)
    if 'sheet' not in m: return None
    sh = m['sheet']; W, H = sh['size']
    page = o['pages'][0]; size0 = np.array([page.get('w', page.get('size', 1024)), page.get('h', page.get('size', 1024))] if isinstance(page, dict) else [1024, 1024], float)
    g1, t, c, solid = grain(m, b, np.array([W, H], float)); g0, *_ = grain(o, ob, size0)
    mid = c.mean(1); y = H - mid[:, 1]; code = np.zeros(len(t), bool)
    for q in sh['patches']:
        (px, py), (pw, ph) = q['at'], q['size']; code |= (mid[:, 0] >= px) & (mid[:, 0] < px + pw) & (y >= py) & (y < py + ph)
    share = 100 * float(solid[code].sum() / solid.sum())
    laid = np.zeros(len(t), bool)
    for q in sh['pieces']:
        if LAID.search(q['texture']) and not q.get('skins'):
            (px, py), (pw, ph) = q['at'], q['size']; laid |= (mid[:, 0] >= px) & (mid[:, 0] < px + pw) & (y >= py) & (y < py + ph)
    laid &= ~code  # (patches lie in that picture's empty places)
    anew = 100 * float(solid[laid].sum() / solid.sum())
    tex = root + '/public/creatures/textures/'
    if not os.path.isdir(tex): tex = R + '/public/creatures/textures/'
    sides = {p['texture']: Image.open(tex + p['texture'] + '.jpg').size for p in sh['pieces']}
    tri = lambda q: ' / '.join(f"{l['tris']:,}" for l in q['lods'])
    return dict(id=id_, sheet=(W, H), pieces=sides, tris=(tri(o), tri(m)), grain=(round(g0), round(g1)), kb=(len(was) // 1000, len(now) // 1000), code=share, laid=anew, patches=len(sh['patches']), skins={p['texture']: p['skins'] for p in sh['pieces'] if p.get('skins')})


def words(d, mended):
    id_, lines = d['id'], []
    who = f"`{id_}` ({FORM[id_]})" if id_ in FORM else 'It'
    names = [n for n in d['pieces'] if not LAID.search(n) and not n.endswith('_painted') and n not in d['skins']]
    others = {}
    for n, skins in d['skins'].items():
        for k in skins: others.setdefault(k, []).append(n)
    odd = [n for n in names if d['pieces'][n][0] != 2048]
    sizes = ', '.join(f"`{n}`" + (f" ({d['pieces'][n][0]} px)" if n in odd else '') for n in names) + (', 2048 px a side' if not odd else '; 2048 px a side where nothing else is said' if len(odd) < len(names) else '')
    if f'{id_}_painted' in d['pieces']:
        lines.append(f"{who} has a body built in code, so there is no generator's picture of it. Its painter lays matter cut from the pictures of other creatures over it (`tools/creatures/wear_swatch.py`), {f"at {d['grain'][1]} texels to the metre where there were {d['grain'][0]}" if d['grain'][1] > 1.1 * d['grain'][0] else 'as fine as its page was and in full colour, where that had a palette'}: `{id_}_painted.jpg`, {d['pieces'][id_ + '_painted'][0]} px a side.")
    else:
        lines.append(f"{who} wears the picture{'s' if len(names) > 1 else ''} Tripo AI made with {'its pieces' if len(names) > 1 else 'its body'}, on {'their' if len(names) > 1 else 'its'} own unwrap and in full colour ({sizes}), on one sheet of {d['sheet'][0]} × {d['sheet'][1]}: {d['grain'][1]} texels to the metre where the baked page had {d['grain'][0]}.")
        for k, ns in others.items():
            lines.append(f"For {SKIN[k]} it wears {' and '.join(f'`{n}`' for n in ns)} over them." if len(names) > 1 or len(ns) > 1 else f"For {SKIN[k]} it wears `{ns[0]}` in its place.")
        if f'{id_}_laid' in d['pieces']:
            few = 'the few triangles that no cut could put right' if d['laid'] < 15 else 'the triangles that no cut could put right'
            lines.append(f"{'The pieces laid on it many times, and ' + few if ANEW.get(id_) else few[0].upper() + few[1:]}, {max(d['laid'], 0.1):.{0 if d['laid'] >= 1 else 1}f} % of its surface, wear a picture sampled anew from the original{'s' if len(names) > 1 or ANEW.get(id_) else ''}' own colours (`{id_}_laid.jpg`).".replace("original' own", "original's own"))
        lines.append(f"Cut along the {"pictures'" if len(names) > 1 else "picture's"} islands, its three levels have {d['tris'][1]} triangles (they had {d['tris'][0]}); {'shape and clips are those of ' + BUILT_ANEW[id_] if id_ in BUILT_ANEW else 'shape, bones, clips and hurt shapes are as they were'}. The file is {d['kb'][1]:,} kB (was {d['kb'][0]:,}).")
        if d['code'] >= 0.5:
            how = 'keeps the page its painter had made for it, at its old grain' if id_ == 'cthulhu' else 'is painted by its painter, at the new grain and in the colours of what it joins'
            lines.append(f"What no generator made of it, {d['code']:.0f} % of its surface, {how}.")
    base = lambda n: re.sub(r'_\d+$', '', n)
    told, files = [], []
    for n in [*names, *d['skins'], *(ANEW.get(id_, ()) if f'{id_}_laid' in d['pieces'] else ())]:
        f, say = mended.get(n, mended.get(base(n), (None, '')))
        if f:
            files.append(f)
            if say and say not in told: told.append(say)
    if files:
        f = ', '.join(f'`tools/creatures/mends/{x}`' for x in dict.fromkeys(files))
        lines.append(f"Put right on the generator's own picture, at its full size and no further than this ({f})" + (': ' if told else '.') + ' '.join(t if t.endswith(('.', ')', '”')) else t + '.' for t in told))
    return ' '.join(lines)


if __name__ == '__main__':
    mended = mends()
    ids = ids or sorted(f[:-4] for f in os.listdir(models) if f.endswith('.s7m'))
    by = {}
    for i in ids:
        d = section(i)
        if d is None: print('no sheet:', i); continue
        base = i if os.path.exists(DOCS + i + '.md') else re.sub(r'_(eldritch|boss)$', '', i)
        by.setdefault(base, []).append(words(d, mended))
    for base, parts in by.items():
        path = DOCS + base + '.md'
        if not os.path.exists(path): print('no document:', base); continue
        body = HEAD + '\n\n' + '\n\n'.join('\n'.join(textwrap.wrap(p, 158, break_long_words=False, break_on_hyphens=False)) for p in parts) + "\n\nHow it is done, and what a change to the body needs: [CREATURE_MODELS.md](../CREATURE_MODELS.md), \"The generator's own picture, worn as it was made\". Page sizes, texel counts\nand colours \"repainted\" told above this are the baked page's.\n"
        if write:
            s = open(path).read()
            before, _, old = s.partition('\n' + HEAD)
            by_hand = old.partition(body[body.index('How it is done, and'):].strip())[2].strip()  # what was written under it by hand stays
            s = before.rstrip() + '\n\n' + body.rstrip() + '\n' + ('\n' + by_hand + '\n' if by_hand else '')
            s = re.sub(r'^(## Its page, tried anew and taken back \(2026-12-24)\)$', r'\1; overtaken by what follows)', s, flags=re.M)
            open(path, 'w').write(s)
        else:
            print('=' * 20, base); print(body)
