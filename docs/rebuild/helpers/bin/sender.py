#!/usr/bin/env python3
"""
sender.py: brings the agents' work under way off this machine, every three minutes. The keeper (keeper.py) writes every agent's working copy of the game down every five seconds, here, as refs/saves/<name>;
this sends what is new of them to the job's branch.
  start: setsid nohup python3 sender.py >> sender.log 2>&1 &     stop: kill $(cat $S/sender.pid)     once: sender.py now     what would go out, sending nothing: sender.py dry     is all of it there, and whole: sender.py check
What goes out: the game's own files (source, tests, tools, documents, assets) and the agents' progress notes, nothing else. No working papers, no record of a conversation. Before anything goes out every new text is searched for
the private words, which stand in a file on this machine alone ($S/private/words.txt); a copy that holds one is not sent, and the log says so.
Each time one bundle, docs/rebuild/wip/<stamp>.bundle, holds all that was not in the ones before it. All of it back, in a fresh checkout of this branch:
  for f in docs/rebuild/wip.bundle $(ls docs/rebuild/wip/*.bundle | sort); do git fetch -q "$f" '+refs/*:refs/back/*'; done      (then git checkout -b wip/<name> refs/back/sending/<name>)
Left out, because one command makes them anew and each new bake would weigh as much again: the baked models and surfaces (MADE), and any other file over three megabytes. docs/rebuild/wip/LEFT_OUT.txt names them.
"""
import glob, os, re, shutil, subprocess, sys, time

S = '/tmp/claude-0/s/191717298338/scratchpad'
R = '/home/user/Seventy_Steps'
B = 'claude/busy-ritchie-urt4uf'
EVERY = 180
MOST = 3_000_000
MADE = {  # what is left out, and what makes it anew
    'public/props/*.s7m': 'tools/props/bake.py, from the models at Tripo (their ids: tools/props/sources/*.json)',
    'public/surfaces/*.webp': 'tools/surfaces/make.py --all, from the CC0 photographs (tools/surfaces/sources*)',
}
SKIP = re.compile(r'fused')  # copies that hold another session's work beside ours, to see the two together: theirs is on GitHub in their own branch, and wip/joined holds ours
DROP = ['docs/rebuild/wip/0102-185931.bundle']  # bundles taken back: what was ours in them is sent again
TRAILER = '\n\nCo-Authored-By: Claude Opus 5.6 <noreply@anthropic.com>\nClaude-Session: https://claude.ai/code/session_01U2DbPiifAwPNomZvgKZg69\n'
SAVE = f'{S}/wt/save'


def say(*a):
    print(time.strftime('%H:%M:%S', time.gmtime()), *a, flush=True)


def git(*a, cwd=R, env=None, data=None, check=True, timeout=240):
    r = subprocess.run(['git', *a], cwd=cwd, env={**os.environ, **(env or {})}, input=data, capture_output=True, text=True, timeout=timeout)
    if check and r.returncode:
        raise RuntimeError(f'git {a[0]}: {r.stderr.strip()[:300]}')
    return r.stdout.strip()


def ref(name):
    return git('rev-parse', '-q', '--verify', name, check=False)


def private(blobs):
    """The files among these (path: blob) that hold a private word. The words stand in a file of this machine alone; without it nothing is sent."""
    words = re.compile('|'.join(w for w in open(f'{S}/private/words.txt', encoding='utf8').read().split('\n') if w), re.I)
    return [f for f, b in blobs.items() if words.search(subprocess.run(['git', 'cat-file', 'blob', b], cwd=R, capture_output=True).stdout.decode('utf8', 'ignore'))]


def light(name, at, left):
    """A commit of the hand's copy as it lies, without what is made by a command, on top of the last one sent. None if nothing of it is new."""
    save = ref(f'refs/saves/{name}')
    if save == ref(f'refs/was/{name}'):
        return None
    last = ref(f'refs/sent/{name}') or git('merge-base', save, at)
    env = {'GIT_INDEX_FILE': f'{S}/saves/{name}.light.index'}
    git('read-tree', save, cwd=SAVE, env=env)
    gone = [f for f in git('ls-files', '-z', '--', *MADE, cwd=SAVE, env=env).split('\0') if f]
    papers = [f for f in git('ls-files', '-z', '--', 'docs/rebuild', cwd=SAVE, env=env).split('\0') if f and not f.startswith('docs/rebuild/progress/')]
    new = [x for x in git('diff-tree', '-r', '-z', '--diff-filter=AMT', '--raw', last, git('write-tree', cwd=SAVE, env=env)).split('\0') if x]
    blobs = {new[i + 1]: new[i].split(' ')[3] for i in range(0, len(new) - 1, 2)}
    sizes = dict(zip(blobs, (int(s) for s in git('cat-file', '--batch-check=%(objectsize)', data='\n'.join(blobs.values()) + '\n').split('\n')))) if blobs else {}
    gone += [f for f, s in sizes.items() if s >= MOST and f not in gone]
    left[name] = sorted(gone)
    if gone or papers:
        git('update-index', '-z', '--force-remove', '--stdin', cwd=SAVE, env=env, data='\0'.join(gone + papers) + '\0')
    found = private({f: b for f, b in blobs.items() if f not in gone and f not in papers and not re.search(r'\.(webp|png|jpg|s7m|mp3|ogg|glb|woff2?)$', f)})
    if found:
        raise RuntimeError(f'A PRIVATE WORD in {found[:5]}')
    tree = git('write-tree', cwd=SAVE, env=env)
    if tree == git('rev-parse', f'{last}^{{tree}}'):
        git('update-ref', f'refs/was/{name}', save)
        return None
    own = git('log', '--oneline', '-12', f'wip/{name}', check=False)
    return save, git('commit-tree', tree, '-p', last, data=f'{name}, as it lay at {git("log", "-1", "--format=%ci", save)}\n\nIts hand\'s last commits:\n{own}\n')


def send(dry=False):
    git('fetch', '-q', 'origin', B)
    at = ref('FETCH_HEAD')
    if not os.path.isdir(SAVE):
        git('worktree', 'add', '-q', '--detach', SAVE, at)
    git('checkout', '-q', '-f', '--detach', at, cwd=SAVE)
    git('clean', '-fdq', 'docs/rebuild', cwd=SAVE)
    os.makedirs(f'{SAVE}/docs/rebuild/wip', exist_ok=True)
    left, new = {}, {}
    for f in DROP:
        if os.path.exists(f'{SAVE}/{f}'):
            os.remove(f'{SAVE}/{f}')
    for name in git('for-each-ref', '--format=%(refname:lstrip=2)', 'refs/saves').split():
        if SKIP.match(name):
            continue
        try:
            got = light(name, at, left)
            if got:
                new[name] = got
                git('update-ref', f'refs/sending/{name}', got[1])
        except Exception as e:
            say(name, 'not sent this time:', e)
    told = f'{SAVE}/docs/rebuild/wip/LEFT_OUT.txt'
    was = dict(re.findall(r'^## (\S+)\n(.*?)(?=^## |\Z)', open(told).read() if os.path.exists(told) else '', re.M | re.S))
    was.update({n: '\n'.join(fs) + '\n\n' for n, fs in left.items()})
    head = 'Not in the bundles, because one command makes each anew:\n' + ''.join(f'  {k}: {v}\n' for k, v in MADE.items()) + 'and single files over three megabytes.\n\n'
    open(told, 'w').write(head + ''.join(f'## {n}\n{t}' for n, t in sorted(was.items()) if t.strip()))
    f = f'docs/rebuild/wip/{time.strftime("%m%d-%H%M%S", time.gmtime())}.bundle'
    if new:
        olds = [f'^{o}' for o in git('for-each-ref', '--format=%(objectname)', 'refs/sent').split()]
        try:
            git('bundle', 'create', '-q', f'{SAVE}/{f}', *[f'refs/sending/{n}' for n in new], *olds, '^origin/main', f'^{at}')
        except RuntimeError as e:
            say('no bundle:', e)
            new = {}
        if new and os.path.getsize(f'{SAVE}/{f}') > 95_000_000:
            say(f, os.path.getsize(f'{SAVE}/{f}'), 'bytes: too great for GitHub, NOT SENT')
            os.remove(f'{SAVE}/{f}')
            new = {}
    if dry:
        for n, (_, c) in new.items():
            print(n, git('diff', '--shortstat', f'{c}^', c), '| parents', len(git('log', '-1', '--format=%P', c).split()))
        print(f, os.path.getsize(f'{SAVE}/{f}') if new else 0, 'bytes; nothing was sent')
        return
    git('add', '-A', 'docs/rebuild', cwd=SAVE)
    if not git('status', '--porcelain', '--', 'docs/rebuild', cwd=SAVE):
        return
    git('commit', '-q', '-m', 'Work under way, saved off the machine [skip ci]' + TRAILER, cwd=SAVE)
    for t in range(1, 5):
        try:
            git('push', '-q', 'origin', f'HEAD:refs/heads/{B}', cwd=SAVE, timeout=200)
        except Exception as e:
            fault = e
            time.sleep(t * 4)
            continue
        for n, (save, c) in new.items():
            git('update-ref', f'refs/sent/{n}', c)
            git('update-ref', f'refs/was/{n}', save)
        say('sent', git('log', '--format=%h', '-1', cwd=SAVE) + ':', ' '.join(new) or 'papers', os.path.getsize(f'{SAVE}/{f}') if new else 0, 'bytes')
        return
    say('push failed:', str(fault)[:200])


def check():
    """Every bundle on the branch stands on what the branch and the bundles before it hold; and the last ones hold every file of each copy as the keeper has it."""
    git('fetch', '-q', 'origin', B)
    at, have, fine = ref('FETCH_HEAD'), [], True
    names = [x for x in git('ls-tree', '-r', '--name-only', at, 'docs/rebuild/wip.bundle', 'docs/rebuild/wip/').split('\n') if x.endswith('.bundle')]
    tmp = f'{S}/work/check.bundle'
    for n in sorted(names, key=lambda x: (x != 'docs/rebuild/wip.bundle', x)):
        with open(tmp, 'wb') as out:
            subprocess.run(['git', 'cat-file', 'blob', f'{at}:{n}'], cwd=R, stdout=out, check=True)
        t = open(tmp, 'rb').read(40000).split(b'\n\n')[0].decode('utf8', 'replace')
        need = re.findall(r'^-([0-9a-f]{40})', t, re.M)
        gives = re.findall(r'^([0-9a-f]{40}) (\S+)', t, re.M)
        for p in need:
            if not any(subprocess.run(['git', 'merge-base', '--is-ancestor', p, h], cwd=R, capture_output=True).returncode == 0 for h in [at, ref('origin/main'), *have]):
                fine = False
                print('NOT WHOLE', n, 'asks for', p)
        have += [g[0] for g in gives]
    for name in git('for-each-ref', '--format=%(refname:lstrip=2)', 'refs/saves').split():
        if SKIP.match(name):
            continue
        sent, save = ref(f'refs/sent/{name}'), ref(f'refs/saves/{name}')
        d = [x for x in git('diff', '--name-only', sent, save).split('\n') if x] if sent else ['all']
        made = [x for x in d if re.match(r'public/(props/.*\.s7m|surfaces/.*\.webp)$', x)]
        when = git('log', '-1', '--format=%ct', f'refs/was/{name}', check=False) or git('log', '-1', '--format=%ct', sent)
        print(f'{name:9} on GitHub, among {len(names)} bundles: {"yes" if sent in have else "NO"}; changed since: {len(d) - len(made)} files (sent state of {int(time.time() - int(when))} s ago); left out as made anew: {len(made)}')
        fine = fine and sent in have
    print('whole' if fine else 'NOT WHOLE')


if __name__ == '__main__':
    if sys.argv[1:] in (['now'], ['dry']):
        send(dry=sys.argv[1] == 'dry')
    elif sys.argv[1:] == ['check']:
        check()
    else:
        open(f'{S}/sender.pid', 'w').write(str(os.getpid()))
        say(f'the sender is at work, every {EVERY} s')
        while True:
            began = time.time()
            try:
                send()
            except Exception as e:
                say('not sent:', e)
            time.sleep(max(5, EVERY - (time.time() - began)))
