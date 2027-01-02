import json,re
p='/root/.claude/projects/-home-user-Seventy-Steps/7d210eca-e537-524b-9e03-be65bca4ed46.jsonl'
done=False
for l in open(p):
    if 'mat3 about(vec3 a, float t)' in l and '"tool_use"' in l:
        for c in json.loads(l).get('message',{}).get('content',[]):
            t=c.get('input',{}).get('command','') if c.get('type')=='tool_use' else ''
            if not t.startswith('cd /home/user/Seventy_Steps; cat > src/render/shaders/gallery.ts') or done: continue
            for name,body in re.findall(r"cat > (src/render/\S+) <<'E'\n(.*?)\nE\n",t,re.S):
                open('/home/user/Seventy_Steps/'+name,'w').write(body+'\n'); print(name,len(body))
            done=True
