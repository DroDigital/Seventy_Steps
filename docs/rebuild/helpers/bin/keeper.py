#!/usr/bin/env python3
"""
keeper.py: keeps the game's files of every working copy, all the time, in the local repository alone. Uses no network and reads nothing but the working copies.
Every 5 seconds each copy ($S/wt/*) in which a file changed is written down whole as a commit of its own, refs/saves/<name>, without touching the hand's own index or branch.
  start: setsid nohup python3 keeper.py > keeper.log 2>&1 &      stop: kill $(cat $S/keeper.pid)      a hand's work back: git diff wip/<name> refs/saves/<name>   or   git checkout refs/saves/<name> -- <path>
Left out: public/props/*.s7m (baked anew from Tripo's files), anything over 3 MB, what .gitignore names.
"""
import glob, os, shutil, subprocess, time

S = '/tmp/claude-0/s/191717298338/scratchpad'
ROOTS = ['src', 'tests', 'tools', 'docs', 'public', 'desktop', 'index.html', 'package.json', 'package-lock.json', 'vite.config.ts', 'CHANGELOG.md']
MOST = 3_000_000


def git(*a, cwd, env=None, data=None, check=True):
    r = subprocess.run(['git', *a], cwd=cwd, env={**os.environ, 'GIT_OPTIONAL_LOCKS': '0', **(env or {})}, input=data, capture_output=True, text=True, timeout=120)
    if check and r.returncode:
        raise RuntimeError(f'git {a[0]}: {r.stderr.strip()[:300]}')
    return r.stdout.strip()


def say(*a):
    print(time.strftime('%H:%M:%S', time.gmtime()), *a, flush=True)


class Copy:
    def __init__(self, base):
        self.base, self.name = base, os.path.basename(base)
        self.env, self.head, self.since, self.saves = {'GIT_INDEX_FILE': f'{S}/saves/{self.name}.index'}, None, 0.0, 0

    def look(self):
        t = time.time()
        head = git('rev-parse', 'HEAD', cwd=self.base)
        if head != self.head:
            own = git('rev-parse', '--path-format=absolute', '--git-path', 'index', cwd=self.base)
            shutil.copyfile(own, self.env['GIT_INDEX_FILE'])  # (the hand's own index knows which files are as they were: nothing need be read again)
            git('read-tree', '-m', head, cwd=self.base, env=self.env)
            self.head, self.since = head, 0.0
            git('update-ref', f'refs/saves/{self.name}', head, cwd=self.base)
        have = [r for r in ROOTS if os.path.exists(f'{self.base}/{r}')]
        found = subprocess.run(['find', *have, '-newermt', f'@{self.since:.3f}', '-print', '-quit'], cwd=self.base, capture_output=True, text=True).stdout.strip()
        if not found:
            return
        gone = {g for g in git('ls-files', '-z', '-d', '--', *have, cwd=self.base, env=self.env, check=False).split('\0') if g}
        take = []
        for f in git('ls-files', '-z', '-m', '-o', '--exclude-standard', '--', *have, cwd=self.base, env=self.env, check=False).split('\0'):
            p = f'{self.base}/{f}'
            if f and f not in gone and not (f.startswith('public/props/') and f.endswith('.s7m')) and '__pycache__' not in f and os.path.isfile(p) and os.path.getsize(p) < MOST:
                take.append(f)
        self.since = t - 1
        if not take and not gone:
            return
        if take:
            git('update-index', '-z', '--add', '--stdin', cwd=self.base, env=self.env, data='\0'.join(take) + '\0', check=False)
        if gone:
            git('update-index', '-z', '--force-remove', '--stdin', cwd=self.base, env=self.env, data='\0'.join(gone) + '\0', check=False)
        tree = git('write-tree', cwd=self.base, env=self.env)
        c = git('commit-tree', tree, '-p', head, cwd=self.base, data=f'{self.name}, as it lay at {time.strftime("%Y-%m-%d %H:%M:%S", time.gmtime())} UTC\n')
        git('update-ref', f'refs/saves/{self.name}', c, cwd=self.base)
        self.saves += 1


def main():
    os.makedirs(f'{S}/saves', exist_ok=True)
    open(f'{S}/keeper.pid', 'w').write(str(os.getpid()))
    copies, told = {}, time.time()
    say('the keeper is at work')
    while True:
        began = time.time()
        for base in glob.glob(S + '/wt/*'):
            if os.path.basename(base) != 'save' and os.path.exists(base + '/.git'):
                copies.setdefault(base, Copy(base))
        for c in copies.values():
            try:
                c.look()
            except Exception as e:
                say(c.name, 'not kept this time:', e)
        if began - told > 600:
            told = began
            say('kept so far:', ', '.join(f'{c.name} {c.saves}' for c in copies.values()))
        time.sleep(max(1.0, 5 - (time.time() - began)))


main()
