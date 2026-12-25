"""
Fetches the free sources a creature is built from (docs/CREATURE_MODELS.md §5) into a work folder that is never committed:

    python3 -I tools/creatures/fetch.py [--work tools/creatures/build/sources] [--only Leather026,Moss002] [--try Rock064,Bark008]

Each source is a row of SOURCES: where it is, who made it, its licence as read on its own page the day it was fetched, and
what is taken from it. Only CC0 and CC BY rows may be added; the record a release carries is public/creatures/models/CREDITS.md,
which names each of these with what was changed. `--try` fetches an ambientCG id that is not yet a row, to look at it.
"""

from __future__ import annotations

import argparse
import datetime
import io
import json
import os
import urllib.request
import zipfile

HERE = os.path.dirname(os.path.abspath(__file__))

# id: (host, author, licence, licence page, what is taken)
SOURCES = {
    'Bark008': ('ambientcg', 'Lennart Demes (ambientCG)', 'CC0 1.0', 'https://docs.ambientcg.com/license/', "the colour map's light and dark: the cracks of a dry, rubbery hide"),
    'Rock036': ('ambientcg', 'Lennart Demes (ambientCG)', 'CC0 1.0', 'https://docs.ambientcg.com/license/', 'the colour map: where its green lies, as a mask of mould, and its veins'),
    'Concrete032': ('ambientcg', 'Lennart Demes (ambientCG)', 'CC0 1.0', 'https://docs.ambientcg.com/license/', "the colour map's stains: a damp mottle"),
    'Fabric030': ('ambientcg', 'Lennart Demes (ambientCG)', 'CC0 1.0', 'https://docs.ambientcg.com/license/', "the colour map's weave, for a grave's rags"),
}


def ambientcg(asset: str, work: str) -> str:
    """The 1K colour map of an ambientCG material, as a JPEG in the work folder."""
    out = os.path.join(work, f'{asset}_Color.jpg')
    if os.path.exists(out):
        return out
    url = f'https://ambientcg.com/get?file={asset}_1K-JPG.zip'
    req = urllib.request.Request(url, headers={'User-Agent': 'creature-tools'})
    with urllib.request.urlopen(req, timeout=120) as r:
        data = r.read()
    with zipfile.ZipFile(io.BytesIO(data)) as z:
        name = next(n for n in z.namelist() if n.endswith('_Color.jpg'))
        open(out, 'wb').write(z.read(name))
    meta = json.load(urllib.request.urlopen(urllib.request.Request(f'https://ambientcg.com/api/v2/full_json?id={asset}', headers={'User-Agent': 'creature-tools'}), timeout=60))
    found = meta['foundAssets'][0]
    json.dump({'id': asset, 'url': f'https://ambientcg.com/a/{asset}', 'download': url, 'fetched': datetime.date.today().isoformat(),
               'method': found.get('creationMethodName'), 'released': found.get('releaseDate')}, open(os.path.join(work, f'{asset}.json'), 'w'), indent=1)
    return out


def fetch(asset: str, work: str) -> str:
    host = SOURCES[asset][0] if asset in SOURCES else 'ambientcg'
    assert host == 'ambientcg', host
    return ambientcg(asset, work)


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('--work', default=os.path.join(HERE, 'build', 'sources'))
    ap.add_argument('--only', default='')
    ap.add_argument('--try', dest='attempt', default='')
    a = ap.parse_args()
    os.makedirs(a.work, exist_ok=True)
    for asset in ([s for s in a.attempt.split(',') if s] or [s for s in (a.only.split(',') if a.only else SOURCES)]):
        print(fetch(asset, a.work), flush=True)


if __name__ == '__main__':
    main()
