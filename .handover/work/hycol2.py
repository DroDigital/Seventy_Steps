exec(open('/tmp/claude-0/s/094454384426/scratchpad/work/hycol.py').read().split("h=made.head()")[0])
m=(mid[:,1]>1.58)&(mid[:,1]<1.72)&(np.abs(mid[:,0])<0.13)
part=L['part']
for name,c in (('0,0',np.array([0,0.0])),('z.03',np.array([0,0.03]))):
    d=mid[m][:,[0,2]]-c; R=np.hypot(*d.T); dot=(nn[m][:,[0,2]]*d).sum(1)/R
    inw=dot<-0.25
    print(name); 
    for i in np.flatnonzero(m)[inw][:70]: print(mid[i].round(3),nn[i].round(2),'R %.3f'%np.hypot(*(mid[i][[0,2]]-c)),'part',part[T[i][0]])
    break
