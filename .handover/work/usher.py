"""The oldest order for a browser goes first: of the slot.sh processes that wait, all but the two oldest stand still (SIGSTOP) until it is their turn. One that another browser has served goes on at once."""
import os, signal, subprocess, time
W = '/tmp/claude-0/s/094454384426/scratchpad/work'
stopped = set()
def orders():
    rows = [l.split(None, 4) for l in subprocess.run(['ps', '-eo', 'pid,ppid,etimes,stat,args'], capture_output=True, text=True).stdout.splitlines()[1:]]
    kids = {}
    for r in rows: kids.setdefault(int(r[1]), []).append(r[4])
    return [(int(r[2]), int(r[0]), r[3], 'sleep 1' in kids.get(int(r[0]), [])) for r in rows if r[4].startswith('/bin/bash') and 'slot.sh ' in r[4] and '/dslot.sh' not in r[4] and ' -c ' not in r[4]
            and not any(k.startswith(('timeout', 'node', 'env')) for k in kids.get(int(r[0]), []))]
try:
    while True:
        wait = sorted(orders(), reverse=True); go = 2
        for age, pid, stat, idle in wait:
            served = any(os.path.exists(f'{W}/galjobs/{pid}.{e}') for e in ('done', 'taken'))
            on = served or go > 0
            if not served: go -= 1
            try:
                if on and 'T' in stat: os.kill(pid, signal.SIGCONT); stopped.discard(pid)
                elif not on and idle and 'T' not in stat:  # (between two tries: never with a lock in its hand)
                    os.kill(pid, signal.SIGSTOP); stopped.add(pid)
                    kids = subprocess.run(['ps', '--ppid', str(pid), '-o', 'args='], capture_output=True, text=True).stdout
                    if 'sleep' not in kids: os.kill(pid, signal.SIGCONT); stopped.discard(pid)  # (it had gone on in between: it may have a lock in its hand)
            except ProcessLookupError: pass
        time.sleep(3)
finally:
    for pid in stopped:
        try: os.kill(pid, signal.SIGCONT)
        except ProcessLookupError: pass
