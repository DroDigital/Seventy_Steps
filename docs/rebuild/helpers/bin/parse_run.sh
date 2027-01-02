#!/bin/bash
# Says whether a workflow script parses: parse_run.sh <name> ...   (name without .js, in runs/)
S=/tmp/claude-0/s/191717298338/scratchpad
for f in "$@"; do python3 - "$f" <<'PY'
import sys
f=sys.argv[1]
d='/tmp/claude-0/s/191717298338/scratchpad/runs/'
t=open(d+f+'.js',encoding='utf8').read()
t=t.replace('export const meta','const meta',1)
i=t.rindex('\nreturn ')
t='const args=null, agent=async()=>null, parallel=async(a)=>a.map(()=>null), pipeline=async()=>[], log=()=>0, phase=()=>0;\n(async()=>{\n'+t[:i]+'\nconst out = '+t[i+8:]+'\n})()'
open(d+'.check_'+f+'.js','w',encoding='utf8').write(t)
PY
node --check $S/runs/.check_$f.js && echo "$f parses"; for p in $(grep -ohE '\$\{S\}/[A-Za-z0-9_./-]+' $S/runs/$f.js | sed 's/[.]$//' | sort -u); do q=$(echo "$p" | sed "s|\${S}|$S|"); [ -e "$q" ] || echo "  MISSING $p"; done; grep -c "effort: 'xhigh'" $S/runs/$f.js; grep -nE "effort: '(high|medium|low|max)'" $S/runs/$f.js; done; true
