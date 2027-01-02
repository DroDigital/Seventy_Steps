"""fetch_export.py <name>=<export id> ...: finds the newest link Tripo gave for each export in this session's own record, fetches it to $S/raw/<name>/whole.glb and unpacks it. Never prints a link."""
import glob, json, os, re, subprocess, sys
S = '/tmp/claude-0/s/191717298338/scratchpad'
D = '/root/.claude/projects/-home-user-Seventy-Steps/5b15dc53-1b92-520d-99e8-3aaddad726a3'
want = dict(a.split('=') for a in sys.argv[1:])
found = {}
for f in [D + '.jsonl'] + glob.glob(D + '/subagents/**/*.jsonl', recursive=True):
    for l in open(f, errors='ignore'):
        for name, e in want.items():
            if e in l and 'download_url' in l:
                m = re.search(r'https://[a-z0-9.-]*tripo3d\.com/[^"\\ ]+', l)
                if m: found[name] = m.group(0)
for name in want:
    if name not in found: print(name, 'no link in the record'); continue
    out = f'{S}/raw/{name.split(":")[0]}/{(name.split(":") + ["whole"])[1]}.glb'
    os.makedirs(os.path.dirname(out), exist_ok=True)
    r = subprocess.run(['curl', '-sS', '--fail', '-m', '300', '--retry', '3', '-o', out, '--config', '-'], input='url = "' + found[name].replace('\\u0026', '&') + '"\n', text=True, capture_output=True)
    if r.returncode: print(name, 'failed', re.sub(r'https://\S+', '<link>', r.stderr)[:200]); continue
    p = subprocess.run(['node', 'tools/creatures/glb_plain.mjs', out, out.replace('.glb', '_plain.glb')], cwd=S + '/wt/assets', capture_output=True, text=True)
    print(name, os.path.getsize(out), 'bytes;', (p.stdout or p.stderr).strip()[:200])
