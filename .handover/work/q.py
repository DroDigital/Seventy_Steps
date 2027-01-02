"""python3 q.py [limit]: wear.py over the ids in q.txt, first to last, never more than `limit` of them at once on this machine nor with less than 3.5 GB left;
each one's whole output goes to logs/<id>.log and its last line to run_all.log. Ends when the list is empty."""
import os, re, subprocess, sys, time
S = '/tmp/claude-0/s/094454384426/scratchpad'; W = S + '/work'; TOOLS = '/home/user/Seventy_Steps/tools/creatures'
limit = int(sys.argv[1]) if len(sys.argv) > 1 else 4
def running():
    out = subprocess.run(['ps', '-eo', 'args'], capture_output=True, text=True).stdout
    return sum(1 for l in out.splitlines() if re.match(r'\S*python3 -I \S*wear(_quick)?\.py ', l))
def left():
    return int(re.search(r'MemAvailable:\s+(\d+)', open('/proc/meminfo').read()).group(1)) / 1e6
def pop():
    ids = open(W + '/q.txt').read().split()
    if ids: open(W + '/q.txt', 'w').write('\n'.join(ids[1:]) + '\n')
    return ids[0] if ids else None
def done(j):
    name, p, f = j
    f.close()
    lines = [l for l in open(f'{W}/logs/{name}.log').read().splitlines() if l.strip()]
    last = (lines or ['nothing'])[-1][:520]
    line = last if p.returncode == 0 else f'{name} FAILED: {last}'
    open(W + '/run_all.log', 'a').write(line + '\n'); print(line, flush=True)
jobs = []
while True:
    for j in [j for j in jobs if j[1].poll() is not None]:
        jobs.remove(j); done(j)
    ids = open(W + '/q.txt').read().split()
    if not ids and not jobs: break
    if ids and running() < limit and left() > 3.5:
        name = pop(); f = open(f'{W}/logs/{name}.log', 'w')
        jobs.append((name, subprocess.Popen(['python3', '-I', W + '/wear_quick.py', name, '--from', S + '/bare', '--out', S + '/worn'], cwd=TOOLS, stdout=f, stderr=subprocess.STDOUT), f))
        time.sleep(12)
    time.sleep(2)
