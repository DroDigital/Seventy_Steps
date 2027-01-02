"""python3 -I credits_creatures.py <checkout> [--write]: the dated part on the pictures in public/creatures/models/CREDITS.md, from the models that lie in <checkout> and the mends."""
import os, re, sys, textwrap
S = '/tmp/claude-0/s/094454384426/scratchpad'
root = sys.argv[1]
sys.argv = [sys.argv[0], root, root + '/public/creatures/models']
src = open(S + '/work/doc_sections.py').read().split("if __name__ == '__main__':")[0]
exec(compile(src, 'doc_sections', 'exec'))
write = '--write' in os.environ.get('ARGS', '')
MODELS = root + '/public/creatures/models/'
HEAD = '## Their pictures (2026-12-28)'
wrap = lambda t, first='', rest='': '\n'.join(textwrap.wrap(t, 128, initial_indent=first, subsequent_indent=rest, break_long_words=False, break_on_hyphens=False))

worn = {}
for f in sorted(os.listdir(MODELS)):
    if f.endswith('.s7m'):
        m, _ = s7m.unpack(open(MODELS + f, 'rb').read())
        for p in m.get('sheet', {}).get('pieces', ()): worn.setdefault(p['texture'], []).append(f[:-4])
base = lambda n: re.sub(r'_\d+$', '', n)
plain = sorted({base(n) for n in worn if not base(n).endswith(('_laid', '_painted'))})
laid = sorted({base(n)[:-5] for n in worn if base(n).endswith('_laid')})
painted = sorted({base(n)[:-8] for n in worn if base(n).endswith('_painted')})
mended = mends()
used = {n: mended[n] for n in sorted(mended) if n in plain or any(n in ANEW.get(w, ()) for w in laid)}
import ast, glob
COPIES = {}
for f in glob.glob(R + '/tools/creatures/mends/*.py'):
    for node in ast.parse(open(f, encoding='utf-8').read()).body:
        if isinstance(node, ast.Assign) and getattr(node.targets[0], 'id', '') == 'COPIES': COPIES.update(eval(compile(ast.Expression(node.value), f, "eval"), {}))
twice = {c: o for c, o in COPIES.items() if o in used}  # (a piece dyed another colour for some of its places: it is only in the laid picture)
skins = [n for n in plain if re.search(r'_(eldritch|woken|white|gazing)$', n) and n not in mended and not os.path.isdir(R + '/tools/creatures/build/' + n)]
lines = [HEAD, '',
    wrap("Since that day a creature with a body made by Tripo AI wears the very picture the generator made with it (2048 px a side), on its own unwrap, not baked and not painted over: `public/creatures/textures/<body>.jpg` is the "
         "downloaded file's picture, byte for byte, or, where nobody could see all of it, the same made smaller (`<body>_<side>.jpg`). Which picture belongs to which model stands in the model's own file and in its sheet "
         "(docs/creature_models). The tasks they come from are the ones given with the bodies above. \"Repainted\", where an entry says it, is what was done to the page it wore before. Not the generator's to the byte are:"),
    '',
    wrap(f"**mended, on the generator's own picture** ({len([n for n in used if n not in COPIES])} of the 219, and {len([n for n in used if n in COPIES])} pictures that are one of them taken once more in another colour), only where it went against the tale or where the pieces of one body did not agree, by a script that turns a hue, balances a light or lays the picture's own matter over a place, "
         "never by a brush (`tools/creatures/mends/`, each with the words it answers to): " + ', '.join(f'`{n}`' for n in used) + ';', '- ', '  '),
    wrap("**sampled a second time from the originals' own colours**, for pieces that are laid on a body many times over (`<id>_laid.jpg`): " + ', '.join(f'`{n}`' for n in laid) + ';', '- ', '  '),
    wrap("**painted by this repository** for the bodies built in code, in matter cut from the pictures of other creatures here (`<id>_painted.jpg`, `tools/creatures/wear_swatch.py`): " + ', '.join(f'`{n}`' for n in painted) + ';', '- ', '  ')]
if twice: lines.append(wrap("**taken once more in another colour**, for another part of the same cloth, skin or metal: " + ', '.join(f'`{c}` (of `{o}`)' for c, o in sorted(twice.items())) + ';', '- ', '  '))
if skins: lines.append(wrap("**a second skin** made from the first (`<body>_<skin>.jpg`): " + ', '.join(f'`{n}`' for n in skins) + ';', '- ', '  '))
lines.append(wrap("**what no generator made of a body** (a knife, a rope, a flute, an eye set in): painted by the creature's own painter, in small patches inside its model file, in the colours of what it joins.", '- ', '  '))
text = '\n'.join(lines) + '\n'
print(text)
print('pictures', len(plain), 'mended', len(used), 'laid', len(laid), 'painted', len(painted), 'second skins', skins)
print('mends not worn:', [n for n in mended if n not in used and n not in twice])
if write:
    path = MODELS + 'CREDITS.md'; s = open(path).read()
    if '\n' + HEAD in s:
        a = s.index('\n' + HEAD); b = s.find('\n## ', a + 5); s = s[:a].rstrip() + '\n\n' + text + (s[b:] if b > 0 else '')
    else: s = s.rstrip() + '\n\n' + text
    open(path, 'w').write(s)
