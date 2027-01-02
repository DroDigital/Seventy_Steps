"""python3 faults.py: writes $S/work/faults/<spec>.md for every form the judging workflows looked at: each fault a judge named, in full, and what the sceptic said of it (when it is there)."""
import glob, json, os, sys
S = '/tmp/claude-0/s/094454384426/scratchpad'; OUT = S + '/work/faults'
RUNS = sys.argv[1:] or ['wf_63cbdb73-889', 'wf_62b365a5-7f1']
ROOT = '/root/.claude/projects/-home-user-Seventy-Steps/033bb711-b9bb-50b2-80c9-7e35e03dd944/subagents/workflows/'
os.makedirs(OUT, exist_ok=True)
forms, checks, missed = {}, {}, {}
for run in RUNS:
    for line in open(f'{ROOT}{run}/journal.jsonl'):
        j = json.loads(line)
        if j.get('type') != 'result': continue
        r = j['result']
        if isinstance(r, str):
            try: r = json.loads(r)
            except Exception: continue
        for f in (r or {}).get('forms', []): forms[f['spec']] = f
        for v in (r or {}).get('verdicts', []): checks.setdefault(v['spec'], []).append(v)
        for v in (r or {}).get('missed', []): missed.setdefault(v['spec'], []).append(v)
for spec, f in forms.items():
    o = [f'# {spec}: better than the old one: {f["better"]}' + ('' if spec in checks else ' (the sceptic has not spoken yet, or there was nothing to check)'), '', f'Near: {f["near"]}', '', f'Afar: {f["afar"]}', '']
    for k, x in enumerate(f['faults'], 1):
        o += [f'## Judge {k} [{x["severity"]}] {x["where"]}', f'- seen: {x["seen"]}', f'- why: {x["why"]}', f'- cause: {x["cause"]}', f'- mend: {x["mend"]}', '']
    for x in checks.get(spec, []): o += [f'## Sceptic on "{x["fault"]}": holds: {x["holds"]}, {x["severity"]}', f'- evidence: {x["evidence"]}', f'- mend: {x["mend"]}', '']
    for x in missed.get(spec, []): o += [f'## Sceptic found besides [{x["severity"]}] {x["where"]}', f'- seen: {x["seen"]}', f'- why: {x["why"]}', f'- cause: {x["cause"]}', f'- mend: {x["mend"]}', '']
    open(f'{OUT}/{spec.replace(":", "-")}.md', 'w').write('\n'.join(o))
print(len(forms), 'forms,', sum(len(f['faults']) for f in forms.values()), 'faults,', len(checks), 'checked')
