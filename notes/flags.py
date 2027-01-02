import re,ast
p='tools/plant_studio.mjs'; s=open(p).read()
def fix(m):
    a,b=m.group(1),m.group(2)
    if not (a.startswith('const FLAGS') and b.startswith('const FLAGS')): return m.group(0)
    fa,fb=[re.findall(r"'(--[\w-]+)'",x) for x in (a,b)]
    return re.sub(r"\[.*?\]",'['+', '.join("'%s'"%f for f in dict.fromkeys(fa+fb))+']',a,1)
s=re.sub(r'<<<<<<< [^\n]*\n(.*?)=======\n(.*?)>>>>>>> [^\n]*\n',fix,s,flags=re.S); open(p,'w').write(s); print('<<<<' in s)
