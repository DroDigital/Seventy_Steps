"""python3 digest.py <agent file> [from HH:MM] [chars]: what a helper did: each tool call's description or first words, with its time."""
import json,sys
D='/root/.claude/projects/-home-user-Seventy-Steps/033bb711-b9bb-50b2-80c9-7e35e03dd944/subagents/workflows/wf_01c6b1c8-b00/'
f=sys.argv[1]; since=sys.argv[2] if len(sys.argv)>2 else '00:00'; n=int(sys.argv[3]) if len(sys.argv)>3 else 170
for l in open(D+f):
    d=json.loads(l); m=d.get('message',{}); t=d.get('timestamp','')[11:16]
    if t<since or m.get('role')!='assistant' or not isinstance(m.get('content'),list): continue
    for x in m['content']:
        if x.get('type')=='tool_use':
            i=x['input']; print(t,x['name'],(i.get('description') or i.get('file_path') or json.dumps(i))[:n].replace('\n',' '))
        elif x.get('type')=='text' and x['text'].strip(): print(t,'SAYS',x['text'].strip()[:n*3].replace('\n',' '))
        elif x.get('type')=='thinking' and x.get('thinking','').strip(): print(t,'THINKS',x['thinking'].strip()[:n*3].replace('\n',' '))
