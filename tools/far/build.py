"""
Makes the far land's bodies (docs/HORIZON.md) into `public/far/<id>.s7f`.

  python3 tools/far/build.py [id ...] [--look <dir>] [--dry]

No id: all of them (forms/*.py, each a function under @form). `--look` draws each from four sides into <dir>/<id>.png; `--dry` writes no model.
Needs numpy, scipy, numba, scikit-image, pillow and fast-simplification; and for what was sculpted in Tripo's Studio (sources.json) bpy, node with the
project's packages (`npm ci`), and the sculpts themselves in tools/far/build, exported as GLB with a picture of 2048: docs/TOOLS.md.
"""

from __future__ import annotations

import importlib
import os
import pathlib
import sys
import time

HERE = pathlib.Path(__file__).resolve().parent
sys.path.insert(0, str(HERE))

import look  # noqa: E402
import s7f  # noqa: E402
import stone  # noqa: E402
from registry import FORMS  # noqa: E402

for f in sorted((HERE / 'forms').glob('*.py')):
    importlib.import_module(f'forms.{f.stem}')


def main() -> None:
    args = sys.argv[1:]
    where = args[args.index('--look') + 1] if '--look' in args else None
    dry = '--dry' in args
    names = [a for a in args if not a.startswith('--') and a != where] or list(FORMS)
    out = HERE.parent.parent / 'public' / 'far'
    out.mkdir(parents=True, exist_ok=True)
    for name in names:
        t = time.time()
        stone.step(14.0)  # (each begins with the same, whatever was made before it)
        made = FORMS[name].make()
        mesh, meta = made if isinstance(made, tuple) else (made, {})
        page = meta.pop('page', None)  # the picture it wears, if it was sculpted in the Studio
        if page is not None and not dry and 'wears' not in meta:  # (what wears another's has it from there)
            page.save(out / f'{name}.webp', quality=90, method=6)
        size = 0 if dry else s7f.write(str(out / f'{name}.s7f'), mesh, {'id': name, **meta})
        lo, hi = mesh.pos.min(0), mesh.pos.max(0)
        print(f'{name}: {len(mesh.pos)} verts, {len(mesh.tri)} tris, {" x ".join(f"{v:.0f}" for v in hi - lo)} m, {size / 1e6:.2f} MB, {time.time() - t:.1f} s', flush=True)
        if where:
            os.makedirs(where, exist_ok=True)
            look.views(mesh, os.path.join(where, f'{name}.png'), sides=FORMS[name].sides, page=page)


if __name__ == '__main__':
    main()
