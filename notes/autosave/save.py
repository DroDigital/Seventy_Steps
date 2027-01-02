"""Saves every worktree of this work, without touching it: each round each folder's files (tracked or new) are written as a commit under refs/autosave/<name>
through an index of its own, so a worker's staging, branch and files stay as they are. Now and then the newest of them go to GitHub, hung as extra parents
on one commit of this session's own branch whose files are those of its head, so the branch itself reads as before."""
import os, subprocess, sys, time
REPO, HERE, BRANCH = '/home/user/Seventy_Steps', os.path.dirname(os.path.abspath(__file__)), 'claude/wonderful-meitner-33uooz'
BASE = '783a3f498'  # what every worker began from: the copies hang on it, so a later merge of a worker's own branch is not taken for done
TREES = {'main': REPO}
def look():
    """Every worktree of a worker, as it comes: /home/user/w_<name>."""
    for d in sorted(os.listdir('/home/user')):
        if d.startswith('w_') and os.path.exists(f'/home/user/{d}/.git'): TREES.setdefault(d[2:], f'/home/user/{d}')
look()
EVERY, GAP, QUIET = 6, 170, 90  # seconds: between rounds; between pushes while files change (the author, 2027-01-02: "it should autosave to github every 3 minutes from now on"); and after the last change, when nothing more comes
MOST = 90 * 2 ** 20  # GitHub takes no file over 100 MB
def git(*a, cwd=REPO, index=None, check=True, limit=120):
    env = dict(os.environ, GIT_OPTIONAL_LOCKS='0')
    if index: env['GIT_INDEX_FILE'] = index
    r = subprocess.run(['git', *a], cwd=cwd, env=env, capture_output=True, text=True, timeout=limit)
    if check and r.returncode: raise RuntimeError(f'git {a[0]}: {r.stderr.strip()[:300]}')
    return r.stdout.strip()
def say(*a):
    with open(os.path.join(HERE, 'log.txt'), 'a') as f: print(time.strftime('%H:%M:%S'), *a, file=f, flush=True)
def snap(name, at):
    index = os.path.join(HERE, name + '.index')
    if not os.path.exists(index):
        with open(git('rev-parse', '--path-format=absolute', '--git-path', 'index', cwd=at), 'rb') as a, open(index, 'wb') as b: b.write(a.read())
    lock = index + '.lock'  # this index is the daemon's alone, and no git of its own lives past its limit of 120 s: an older lock was left by one that was cut off
    if os.path.exists(lock) and time.time() - os.path.getmtime(lock) > 300:
        os.remove(lock)
        say(name, 'cleared a dead lock of my own')
    git('add', '-A', cwd=at, index=index)
    tree = git('write-tree', cwd=at, index=index)
    ref = f'refs/autosave/{name}'
    last = git('rev-parse', '-q', '--verify', ref, check=False)
    if last and git('rev-parse', last + '^{tree}') == tree: return None
    new = git('commit-tree', tree, '-p', last or git('rev-parse', 'HEAD', cwd=at), '-m', f'Autosave of {name}, {time.strftime("%Y-%m-%d %H:%M:%S")} UTC')
    git('update-ref', ref, new)
    return new
TRAIL = '\n\nCo-Authored-By: Claude Opus 5.6 <noreply@anthropic.com>\nClaude-Session: https://claude.ai/code/session_01U2DbPjgYCf5itkAQNMzEUK'
sent = {}
def push():
    parents, now = [], {}
    for name in TREES:
        tree = git('rev-parse', '-q', '--verify', f'refs/autosave/{name}^{{tree}}', check=False)
        if not tree or tree == sent.get(name): continue
        now[name] = tree
        if tree in (git('rev-parse', BASE + '^{tree}'), git('rev-parse', f'refs/heads/{BRANCH}^{{tree}}')): continue  # nothing in it that is not in the branch
        for line in git('diff-tree', '-r', '--diff-filter=AM', BASE, tree).splitlines():
            if int(git('cat-file', '-s', line.split()[3])) > MOST: raise RuntimeError('too big: ' + line.split('\t')[-1])
        parents.append((name, git('commit-tree', tree, '-p', git('rev-parse', BASE), '-m', f'Autosave: the files of "{name}" as they stood{TRAIL}')))
    if parents:
        head = git('rev-parse', f'refs/heads/{BRANCH}')
        args = [x for p in [head] + [c for _, c in parents] for x in ('-p', p)]
        new = git('commit-tree', head + '^{tree}', *args, '-m', f'Autosave: unfinished work kept safe ({", ".join(n for n, _ in parents)})\n\nIts files are those of the commit before it; each further parent is one worker\'s folder.{TRAIL}')
        git('update-ref', f'refs/heads/{BRANCH}', new, head)
    git('push', 'origin', f'refs/heads/{BRANCH}:refs/heads/{BRANCH}', limit=600)
    sent.update(now)
    say('pushed', ', '.join(n for n, _ in parents) or 'the branch alone')
changed, pushed, waiting = time.time(), 0, True
say('started', os.getpid())
while True:
    if os.path.exists(os.path.join(HERE, 'stop')): say('stopped'); break
    t = time.time()
    look()
    for name, at in TREES.items():
        if not os.path.isdir(at): continue
        try:
            if snap(name, at): changed, waiting = time.time(), True
        except Exception as e: say(name, 'skipped this round:', e)
    if '--dry' not in sys.argv and waiting and time.time() - pushed > (GAP if time.time() - changed < QUIET else QUIET):
        pushed = time.time()
        try: push(); waiting = False
        except Exception as e: say('push failed:', e)
    if '--once' in sys.argv: break
    time.sleep(max(1, EVERY - (time.time() - t)))
