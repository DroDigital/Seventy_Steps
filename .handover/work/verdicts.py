"""python3 verdicts.py <task output file> [lane]: the judges' findings, short: each form's better/worse, each fault and what the sceptic said of it"""
import json, sys, re
raw=open(sys.argv[1]).read(); d=json.loads(raw); r=d.get('result',d) if isinstance(d,dict) else d
if isinstance(r,str): r=json.loads(r)
for lane in r:
    if len(sys.argv)>2 and lane['lane']!=sys.argv[2]: continue
    v=lane.get('check') or {}
    print('=====',lane['lane'], {k:(len(x) if isinstance(x,list) else x) for k,x in v.items()})
    by={}
    for x in v.get('verdicts',[]): by.setdefault(x.get('spec') or x.get('form'),[]).append(x)
    for f in lane['forms']:
        print(f"\n## {f['spec']}: {f['better']}" + (' STALE' if f.get('stale') else ''))
        for q in f['faults']: print(f"  - [{q['severity']}] {q['where']}: {q['seen'][:230]} | CAUSE {q['cause'][:170]} | MEND {q['mend'][:240]}")
        for x in by.get(f['spec'],[]): print('  = ', {k:(str(w)[:330]) for k,w in x.items() if k not in ('spec','form')})
    for x in v.get('missed',[]): print('MISSED', json.dumps(x)[:600])
