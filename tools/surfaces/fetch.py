"""
The photographs the surfaces are made of (docs/SURFACES.md): fetches each source of tools/surfaces/sources.json at 2K, colour, height, lean, roughness and
occlusion, from Poly Haven or ambientCG, both CC0. They are material, kept outside the repository: in the directory the environment names SURFACES_DL,
else ~/.cache/seventy_steps/surfaces, each source in a directory of its own, <name>/{colour,height,lean,rough,ao}.<jpg|png>.

  python -I tools/surfaces/fetch.py [<name> ...]      (none named: all; what is there already is not fetched again)
"""
import io
import json
import os
import subprocess
import sys
import zipfile
from concurrent.futures import ThreadPoolExecutor

HERE = os.path.dirname(os.path.abspath(__file__))
DL = os.environ.get('SURFACES_DL') or os.path.expanduser('~/.cache/seventy_steps/surfaces')
AGENT = 'texture-fetch/1.0'  # a generic client: nothing of the project's goes out with a request
MOST = 400 * 1024 * 1024  # bytes a file may be: a photograph's zip is under forty million

# Poly Haven's names for each map, and the kind of file taken: the height at sixteen bits, for a wall's depth in 255 steps is a staircase
POLYHAVEN = {'colour': (('Diffuse', 'diff', 'col_01', 'col_1', 'coll1', 'col_02'), 'jpg'), 'height': (('Displacement',), 'png'), 'lean': (('nor_gl',), 'jpg'), 'rough': (('Rough',), 'jpg'), 'ao': (('AO',), 'jpg')}
AMBIENTCG = {'colour': '_Color.', 'height': '_Displacement.', 'lean': '_NormalGL.', 'rough': '_Roughness.', 'ao': '_AmbientOcclusion.', 'metal': '_Metalness.', 'opacity': '_Opacity.'}


def get(url):
    r = subprocess.run(['curl', '-sSL', '--fail', '-m', '600', '--retry', '4', '--max-filesize', str(MOST), '-A', AGENT, url], capture_output=True)
    if r.returncode:
        raise RuntimeError(r.stderr.decode()[-200:])
    return r.stdout


def polyhaven(name, out):
    files = json.loads(get('https://api.polyhaven.com/files/' + name))
    for ours, (theirs, kind) in POLYHAVEN.items():
        found = next((files[t] for t in theirs if t in files), None)
        if not found:
            continue
        size = '2k' if '2k' in found else sorted(found)[0]
        url = found[size][kind]['url']
        if not url.startswith('https://dl.polyhaven.org/'):
            raise RuntimeError('not Poly Haven\'s: ' + url)
        with open(os.path.join(out, ours + '.' + kind), 'wb') as f:
            f.write(get(url))


def ambientcg(name, out):
    pack = zipfile.ZipFile(io.BytesIO(get('https://ambientcg.com/get?file=' + name + '_2K-JPG.zip')))
    for ours, mark in AMBIENTCG.items():
        inside = next((n for n in pack.namelist() if mark in n and n.endswith('.jpg')), None)
        if inside:
            with open(os.path.join(out, ours + '.jpg'), 'wb') as f:
                f.write(pack.read(inside))


def fetch(name, source):
    out = os.path.join(DL, name)
    if os.path.exists(os.path.join(out, 'done')):
        return
    os.makedirs(out, exist_ok=True)
    {'polyhaven': polyhaven, 'ambientcg': ambientcg}[source['site']](name, out)
    open(os.path.join(out, 'done'), 'w').close()
    print(name, flush=True)


def main():
    with open(os.path.join(HERE, 'sources.json'), encoding='utf8') as f:
        sources = json.load(f)
    names = sys.argv[1:] or list(sources)
    failed = []

    def one(name):
        try:
            fetch(name, sources[name])
        except Exception as e:  # one that will not come does not stop the rest
            failed.append((name, str(e)))
    with ThreadPoolExecutor(6) as pool:
        list(pool.map(one, names))
    for name, why in failed:
        print('FAILED', name, why)
    sys.exit(1 if failed else 0)


if __name__ == '__main__':
    main()
