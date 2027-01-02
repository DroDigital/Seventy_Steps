import json,re,subprocess,sys
T='/root/.claude/projects/-home-user-Seventy-Steps/7d210eca-e537-524b-9e03-be65bca4ed46.jsonl'
want=sys.argv[1:]
text=open(T).read()
for n in want:
    m=[x for x in re.finditer(r'download_url\\*":\\*"(https://[^"\\]+)(?:(?!download_url).)*?file_name\\*":\\*"%s\.glb'%n,text)]
    if not m: print(n,'no link'); continue
    r=subprocess.run(['node','tools/wonders/fetch.mjs',n,m[-1].group(1)],capture_output=True,text=True)
    print(n, 'ok' if r.returncode==0 else re.sub(r'https?://\S+','<link>',r.stderr)[-900:][:400])
