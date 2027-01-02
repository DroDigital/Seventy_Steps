"""python3 -I saver.py [--once]: keeps the work safe while nobody looks. Every ten seconds: what has been dressed (worn/, unless its name still waits in q7.txt: it is dressed again soon) is put into the
repository with the pictures it wears, the drafts, notes, lists and scripts go into .handover/, and everything is staged. Every four minutes: a commit ("Autosave ...", without the tests: [skip ci]) and a push
to the session's own branch. Never forces; a push that is refused is tried again and told in logs/saver.log. Its lock (git.lock) is taken by every git command of the leader too."""
import fcntl, glob, hashlib, os, re, shutil, subprocess, sys, time
R = '/home/user/Seventy_Steps'; S = '/tmp/claude-0/s/094454384426/scratchpad'; W = S + '/work'
sys.path[:0] = [R + '/tools/creatures']
import s7m
BRANCH = 'claude/kind-ride-g9c29y'
HAND = R + '/.handover'
SECRET = re.compile(r'X-Amz|Signature=|[?&]token=|Bearer [A-Za-z0-9]|icloud|api[_-]?key\s*[=:]\s*\S{12}|sk-[A-Za-z0-9]{16}|gh[ps]_[A-Za-z0-9]{12}', re.I)
SAVED = ['work/*.py', 'work/*.mjs', 'work/*.sh', 'work/*.md', 'work/*.txt', 'work/specs*.json', 'work/doc_lanes.json', 'work/run_q*.log', 'agents/y_*/notes.md', 'agents/z_*/notes.md', '*.md', 'msg.txt', 'tail.txt']
EVERY, PUSH, CHUNK = 10, 240, 90e6
sha = lambda d: hashlib.sha256(d).hexdigest()[:16]
names = lambda n: set(open(f'{W}/{n}').read().split()) if os.path.exists(f'{W}/{n}') else set()


def say(*a):
    with open(W + '/logs/saver.log', 'a') as f: f.write(time.strftime('%H:%M:%S ') + ' '.join(str(x) for x in a) + '\n')


def git(*a, wait=300):
    with open(W + '/git.lock', 'w') as lock:
        fcntl.flock(lock, fcntl.LOCK_EX)
        return subprocess.run(['git', '-C', R, *a], capture_output=True, text=True, timeout=wait)


def put(path, data):
    os.makedirs(os.path.dirname(path), exist_ok=True)
    with open(path + '.saving', 'wb') as f: f.write(data)
    os.replace(path + '.saving', path)


seen = {}
def models():
    """The dressed bodies that are settled: into the repository, with their hurt shapes held to the new bytes. Returns the files to stage."""
    out, wait, now = [], names('q7.txt'), time.time()
    for p in sorted(glob.glob(S + '/worn/*.s7m')):
        i, t = os.path.basename(p)[:-4], os.path.getmtime(p)
        if i in wait or seen.get(i) == t or now - t < (300 if i in names('held7.txt') else 60): continue
        new = open(p, 'rb').read(); meta, _ = s7m.unpack(new)
        pics = [f'{R}/public/creatures/textures/{q["texture"]}.jpg' for q in meta['sheet']['pieces']]
        if not all(map(os.path.exists, pics)): say(i, 'lacks a picture'); seen[i] = t; continue
        to, shape = f'{R}/public/creatures/models/{i}.s7m', f'{R}/src/data/hurt/shapes/{i}.ts'
        was = open(to, 'rb').read()
        if was != new:
            text = open(shape, encoding='utf-8').read()
            if sha(was) not in text: say(i, 'its hurt shape is of another model: left alone'); seen[i] = t; continue
            put(to, new); put(shape, text.replace(sha(was), sha(new)).encode())
        seen[i] = t
        out += [to, shape, *pics]
    return out


def notes():
    for pattern in SAVED:
        for p in glob.glob(f'{S}/{pattern}'):
            to = f'{HAND}/{os.path.relpath(p, S)}' + ('.txt' if p.endswith('.log') else '')  # (*.log is ignored)
            if os.path.exists(to) and os.path.getmtime(to) >= os.path.getmtime(p): continue
            data = open(p, 'rb').read()
            if os.path.basename(p) != 'saver.py' and SECRET.search(data.decode('utf-8', 'replace')): say('kept out, it may hold a secret:', p); continue
            put(to, data)


def commit(push=True):
    if git('diff', '--cached', '--quiet').returncode:
        n = len(git('diff', '--cached', '--name-only').stdout.split())
        r = git('commit', '-q', '-m', f'Autosave: {n} files of the work in progress [skip ci]', '-m', open(S + '/tail.txt').read().strip())
        say('commit', n, 'files', (r.stdout + r.stderr).strip()[-200:])
    if push and git('rev-list', '--count', f'origin/{BRANCH}..HEAD').stdout.strip() not in ('0', ''):
        r = git('push', 'origin', f'HEAD:{BRANCH}', wait=900)
        say('push', 'done' if r.returncode == 0 else 'REFUSED ' + (r.stderr or '').strip()[-300:])


def stage():
    notes(); todo = models(); size = 0
    git('add', '-u')
    git('add', '--', 'tools', 'docs', 'src', 'tests', '.handover')
    for p in todo:
        git('add', '-f', '--', p); size += os.path.getsize(p)
        if size > CHUNK: commit(); size = 0  # (a push of some hundred megabytes in one piece may be refused)


if __name__ == '__main__':
    last = 0
    while True:
        try:
            stage()
            if '--once' in sys.argv or time.time() - last > PUSH: commit(); last = time.time()
        except Exception as e: say('FAULT', type(e).__name__, str(e)[:300])
        if '--once' in sys.argv: break
        time.sleep(EVERY)
