"""words3: settles the clashes git leaves by merging them word by word (three ways), where that settles them; says which it could not."""
import re,subprocess,sys,tempfile,os
def words(t): return [w.replace('\n','\\n') for w in re.findall(r'\s+|\w+|[^\w\s]',t)]
def merge(a,o,b):
    d=tempfile.mkdtemp(); ps=[]
    for n,t in (('a',a),('o',o),('b',b)):
        p=os.path.join(d,n); open(p,'w').write('\n'.join(words(t))+'\n'); ps.append(p)
    r=subprocess.run(['git','merge-file','-p','--diff3',*ps],capture_output=True,text=True)
    if r.returncode: return None,r.stdout
    return ''.join(w.replace('\\n','\n') for w in r.stdout.split('\n')),None
for f in sys.argv[1:]:
    subprocess.run(['git','checkout','--conflict=diff3','--',f],check=True,capture_output=True)
    s=open(f).read(); left=[0]
    def one(m):
        got,why=merge(m.group(1),m.group(2),m.group(3))
        if got is None: left[0]+=1; print(f,'LEFT',re.sub(r'\n(?![<>|=]{7})','',why)[:10] and '…'.join(x[:600] for x in re.findall(r'<<<<<<<.*?>>>>>>>[^\n]*',why,re.S))[:1500].replace('\n','')); return m.group(0)
        return got
    s=re.sub(r'<<<<<<< [^\n]*\n(.*?)\|\|\|\|\|\|\|[^\n]*\n(.*?)=======\n(.*?)>>>>>>> [^\n]*\n',one,s,flags=re.S)
    open(f,'w').write(s); print(f,'left',left[0])
