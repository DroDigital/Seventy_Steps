"""python3 sizecheck.py <ref>: in a commit, is every picture at the size the sheets of its models say (as tests/creatureModels.test.ts asks)?"""
import io, subprocess, sys, struct
sys.path.insert(0, '/home/user/Seventy_Steps/tools/creatures')
import s7m
ref = sys.argv[1]; R = '/home/user/Seventy_Steps'
show = lambda p: subprocess.run(['git', '-C', R, 'show', f'{ref}:{p}'], capture_output=True).stdout
def side(b):
    i = 2
    while True:
        m, n = b[i + 1], struct.unpack('>H', b[i + 2:i + 4])[0]
        if 0xC0 <= m <= 0xCF and m not in (0xC4, 0xC8, 0xCC): h, w = struct.unpack('>HH', b[i + 5:i + 9]); return [w, h]
        i += 2 + n
names = subprocess.run(['git', '-C', R, 'ls-tree', '--name-only', ref, 'public/creatures/models/'], capture_output=True, text=True).stdout.split()
seen = {}; bad = 0
for f in names:
    if not f.endswith('.s7m'): continue
    m, _ = s7m.unpack(show(f))
    for p in m.get('sheet', {}).get('pieces', ()):
        t = p['texture']; s = seen.get(t) or seen.setdefault(t, side(show(f'public/creatures/textures/{t}.jpg')))
        if list(p['size']) != s: bad += 1; print(f, t, p['size'], s)
print(ref, 'pictures', len(seen), 'wrong', bad)
