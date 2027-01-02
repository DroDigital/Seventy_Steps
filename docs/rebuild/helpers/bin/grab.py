"""grab.py view <model_id> <out.webp> | file <export_id> <out.glb>
Fetches what Tripo's tools just answered with, without anyone copying a signed link: the link is read from this session's own record of the tool's answer
(tripo_get_model_asset for a view, tripo_get_model_export for a file), used once, and never printed. Call the tool first, then this. Run with python -I."""
import glob, hashlib, json, os, re, subprocess, sys

ROOT = '/root/.claude/projects/-home-user-Seventy-Steps'
HOSTS = ('tripo3d.com', 'tripo3d.ai')


def answers(uuid):
    files = glob.glob(ROOT + '/**/*.jsonl', recursive=True)
    files.sort(key=os.path.getmtime, reverse=True)
    for path in files:
        with open(path, encoding='utf8', errors='replace') as f:
            lines = [l for l in f if uuid in l and 'tool_result' in l]
        for line in reversed(lines):
            try:
                content = (json.loads(line).get('message') or {}).get('content')
            except Exception:
                continue
            for b in content if isinstance(content, list) else []:
                if b.get('type') != 'tool_result':
                    continue
                t = b.get('content')
                if isinstance(t, list):
                    t = ' '.join(x.get('text', '') for x in t if isinstance(x, dict))
                if isinstance(t, str) and uuid in t:
                    yield t


def link(kind, uuid):
    key = 'image_url' if kind == 'view' else 'download_url'
    own = 'model_id' if kind == 'view' else 'export_id'
    for t in answers(uuid):
        try:
            o = json.loads(t)
        except Exception:
            continue
        o = o.get('model') or o.get('export') or o
        if o.get(own) == uuid and o.get(key):
            return o[key]
    return None


def main():
    kind, uuid, out = sys.argv[1:4]
    if not re.fullmatch(r'[0-9a-f-]{36}', uuid):
        sys.exit('not an id: ' + uuid)
    url = link(kind, uuid)
    if not url:
        sys.exit('no answer with a link for ' + uuid + ' in the record: call ' + ('tripo_get_model_asset' if kind == 'view' else 'tripo_get_model_export') + ' first')
    host = re.match(r'https://([^/]+)/', url)
    if not host or not host.group(1).endswith(HOSTS):
        sys.exit('refused: the link is not Tripo\'s')
    os.makedirs(os.path.dirname(os.path.abspath(out)), exist_ok=True)
    r = subprocess.run(['curl', '-sS', '--fail', '-m', '300', '--retry', '3', '-o', out, '-w', '%{http_code}', '--config', '-'], input='url = "' + url + '"\n', text=True, capture_output=True)
    if r.returncode:
        sys.exit('download failed: ' + re.sub(r'https://\S+', '<link>', r.stderr.strip()) + ' (ask the tool again if the link is old)')
    data = open(out, 'rb').read()
    print(out, len(data), 'bytes', 'sha256', hashlib.sha256(data).hexdigest())


main()
