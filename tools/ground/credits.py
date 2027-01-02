"""Writes public/ground/CREDITS.md: which photographs each ground of the open land is made of, read out of the recipes themselves (docs/GROUNDS.md).
It fetches nothing. Run it after any change to tools/ground/recipes.py (tests/groundScans.test.ts says when it was forgotten):

    python3 -I tools/ground/credits.py
"""
import ast
import os

HERE = os.path.dirname(os.path.abspath(__file__))
OUT = os.path.join(HERE, '..', '..', 'public', 'ground', 'CREDITS.md')

HEAD = """# The open land's grounds

Every picture in this folder is one of the game's own grounds (docs/GROUNDS.md), made by `tools/ground/bake.py` out of photographed ground: several photographs
laid over one another by their heights, brought to the realm's own colours, and some of them cut into paving or set with things drawn in code. All the photographs are
from two libraries, both dedicated to the public domain under Creative Commons 0 (CC0 1.0 Universal): no notice is required, and each is named here all the same.
The libraries' own files are fetched by the tool and never committed. This list is written by `tools/ground/credits.py`.

- [Poly Haven](https://polyhaven.com/license): CC0 1.0
- [ambientCG](https://docs.ambientcg.com/license/): CC0 1.0

| Photograph | Library | In the grounds |
|---|---|---|
"""


def photographs():
    """Each ground's photographs, those of the helpers it calls with its own."""
    with open(os.path.join(HERE, 'recipes.py'), encoding='utf-8') as f:
        tree = ast.parse(f.read())
    made = {n.name: n for n in tree.body if isinstance(n, ast.FunctionDef)}

    def of(name):
        out = []
        for c in ast.walk(made[name]):
            if not isinstance(c, ast.Call) or not isinstance(c.func, ast.Name):
                continue
            if c.func.id == 'scan':
                out.append(c.args[0].value)
            elif c.func.id in made:
                out += of(c.func.id)
        return out

    table = next(n for n in tree.body if isinstance(n, ast.Assign) and n.targets[0].id == 'GROUNDS')
    return {n.id: of(n.id) for n in ast.walk(table.value) if isinstance(n, ast.Name) and n.id in made}


def main():
    used = {}
    for ground, names in photographs().items():
        for name in names:
            used.setdefault(name, []).append(ground)
    rows = []
    for name in sorted(used, key=lambda n: (n[0].isupper(), n.lower())):
        site, link = ('ambientCG', f'https://ambientcg.com/view?id={name}') if name[0].isupper() else ('Poly Haven', f'https://polyhaven.com/a/{name}')
        rows.append(f'| [{name}]({link}) | {site} | {", ".join(dict.fromkeys(used[name]))} |\n')
    with open(OUT, 'w', encoding='utf-8') as f:
        f.write(HEAD + ''.join(rows))
    print(f'{len(rows)} photographs in {len(set(g for gs in used.values() for g in gs))} grounds')


main()
