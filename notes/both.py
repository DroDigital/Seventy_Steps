import re,sys
for f in sys.argv[1:]:
    s=open(f).read(); n=[0]
    def one(m): n[0]+=1; return m.group(1)+('\n' if f.endswith('.md') and not m.group(1).endswith('\n\n') else '')+m.group(3)
    s=re.sub(r'<<<<<<< [^\n]*\n(.*?)\|\|\|\|\|\|\|[^\n]*\n(.*?)=======\n(.*?)>>>>>>> [^\n]*\n',one,s,flags=re.S); open(f,'w').write(s); print(f,n[0])
