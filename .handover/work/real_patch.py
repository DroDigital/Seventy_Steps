p='/tmp/claude-0/s/094454384426/scratchpad/work/real.sh'; s=open(p).read()
s=s.replace("t=$(git write-tree);","python3 $S/work/unworn.py 2>/dev/null | xargs -r git rm -q --cached --  # (pictures of another size that an earlier dressing left)\nt=$(git write-tree);")
import os; open(p+'.new','w').write(s); os.chmod(p+'.new',0o755); os.replace(p+'.new',p)
