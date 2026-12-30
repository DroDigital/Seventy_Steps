# A .cpuprofile's window as a tree. usage: proftree.py <file> <from ms> <to ms> [least ms] [depth]
import json, sys, collections
p=json.load(open(sys.argv[1])); lo,hi=float(sys.argv[2]),float(sys.argv[3]); least=float(sys.argv[4]) if len(sys.argv)>4 else 25; depth=int(sys.argv[5]) if len(sys.argv)>5 else 9
nodes={n['id']:n for n in p['nodes']}
t=p['startTime']; own=collections.Counter()
for s,d in zip(p['samples'],p['timeDeltas']):
    t+=d; ms=(t-p['startTime'])/1000
    if lo<=ms<=hi: own[s]+=d/1000
tot={}
def total(i):
    v=own[i]+sum(total(c) for c in nodes[i].get('children',[]))
    tot[i]=v; return v
root=p['nodes'][0]['id']; sys.setrecursionlimit(100000); total(root)
def show(i,k):
    if tot[i]<least or k>depth: return
    f=nodes[i]['callFrame']
    print(f"{tot[i]:7.0f} {'  '*k}{f['functionName'] or '(anon)'} :{f['lineNumber']+1}")
    for c in sorted(nodes[i].get('children',[]),key=lambda c:-tot[c]): show(c,k+1)
show(root,0)
