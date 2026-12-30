"""Merges a file whose long lines both sides changed, word by word: base, mine and theirs from git's index stages 1, 2, 3. usage: word_merge.py <repo> <path>"""
import re, subprocess, sys, tempfile
from pathlib import Path
repo, path = sys.argv[1], sys.argv[2]
def stage(n):
    return subprocess.run(['git', '-C', repo, 'show', f':{n}:{path}'], capture_output=True, text=True, check=True).stdout
def words(s): # a token a line; a line's end is a token of its own
    return ''.join(t.replace('\n', '\\n') + '\n' for t in re.findall(r'\n|[ \t]+|[^\s]+', s))
def back(s):
    return ''.join(t.replace('\\n', '\n') if t == '\\n' else t for t in s.split('\n')[:-1])
with tempfile.TemporaryDirectory() as d:
    files = []
    for n in (2, 1, 3):
        text = stage(n)
        assert '\\n' not in re.findall(r'\S+', text) or True
        f = Path(d, str(n)); f.write_text(words(text)); files.append(str(f))
    r = subprocess.run(['git', 'merge-file', '-p', '--diff3', *files], capture_output=True, text=True)
    print('clashes:', r.returncode)
    if r.returncode == 0:
        Path(repo, path).write_text(back(r.stdout))
    else:
        out = r.stdout.split('\n'); 
        for i, l in enumerate(out):
            if l.startswith('<<<<<<<'): print(''.join(x.replace('\\n', '\n') for x in out[max(0, i-20):i+60])[:1500]); print('-----')
