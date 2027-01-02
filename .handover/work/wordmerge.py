# settles a clash word by word (git merge-file on one word a line); leaves those that clash even so
import re, sys, subprocess, tempfile, os
H = re.compile(r'<<<<<<< ours\n(.*?)\|\|\|\|\|\|\| base\n(.*?)=======\n(.*?)>>>>>>> theirs\n', re.S)
def merged(o, b, t):
    d = tempfile.mkdtemp(); names = []
    for n, x in (('o', o), ('b', b), ('t', t)):
        names.append(os.path.join(d, n)); open(names[-1], 'w').write(''.join(w.replace('\n', '\\N') + '\n' for w in re.findall(r'\S+|\n|[ \t]+', x)))
    r = subprocess.run(['git', 'merge-file', '-p', '--diff3', *names], capture_output=True, text=True)
    if r.returncode: return None, r.stdout
    return ''.join('\n' if w == '\\N' else w for w in r.stdout.split('\n')[:-1]), ''
for p in sys.argv[1:]:
    s = open(p).read(); left = 0
    def f(m):
        global left
        out, why = merged(*m.groups())
        if out is None:
            left += 1
            i = why.index('<<<<<<<'); print(p, 'still clashes:', ' '.join(why[i:i + 1500].split('\n'))[:1400]); return m.group(0)
        return out
    s = H.sub(f, s); open(p, 'w').write(s); print(p, 'left', left)
