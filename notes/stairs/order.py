"""Writes the Stairs' sculpts into tools/wonders/sources.json from what was ordered (words) and what came back (ids); no links are read."""
import json,re
T='/root/.claude/projects/-home-user-Seventy-Steps/7d210eca-e537-524b-9e03-be65bca4ed46.jsonl'
P='/home/user/Seventy_Steps/tools/wonders/sources.json'
d=json.load(open(P)); made={}; task={}; model={}
def walk(o):
    if isinstance(o,dict):
        if o.get('type')=='tool_use' and o.get('name','').endswith('tripo_text_to_model'):
            i=o['input']; k=i.get('idempotency_key','')
            if k.startswith('seventy-stairs-'): made[k]=i
        for v in o.values(): walk(v)
    elif isinstance(o,list):
        for v in o: walk(v)
    elif isinstance(o,str) and '"task_id"' in o:
        try: r=json.loads(o)
        except Exception: return
        t=r.get('task') or {}
        k=r.get('idempotency_key')
        if k and t.get('task_type')=='text_to_model': task[k]=t['task_id']
        for t in [t,*(r.get('tasks') or [])]:
            if t.get('task_type')=='text_to_model' and t.get('model_ids'): model[t['task_id']]=t['model_ids'][0]
for line in open(T):
    if 'seventy-stairs-' in line or 'text_to_model' in line:
        try: walk(json.loads(line))
        except Exception: pass
for k,i in made.items():
    m=re.match(r'seventy-stairs-(.+)-(\d)$',k); n=m[1].replace('-','_')
    t=task.get(k); mid=model.get(t)
    if not mid: print('waits',n); continue
    had=d['sculpts'].get(n)
    if had and had.get('model_id')==mid: continue
    d['sculpts'][n]={'model_id':mid,'task_id':t,'sha256':'','face_limit':i.get('face_limit'),'prompt':i['prompt_text'],'negative':i.get('negative_prompt','')}
    print('wrote',n,k)
json.dump(d,open(P,'w'),indent=2,ensure_ascii=False); open(P,'a').write('\n')
