# both.py <file> ...: each clash solved by keeping both sides, ours first (only for lists and lines that stand beside each other)
import re,sys
for path in sys.argv[1:]:
    t=open(path,encoding='utf8').read()
    t,n=re.subn(r'<<<<<<< [^\n]*\n(.*?)=======\n(.*?)>>>>>>> [^\n]*\n', lambda m: m.group(1)+m.group(2), t, flags=re.S)
    open(path,'w',encoding='utf8').write(t); print(path,n)
