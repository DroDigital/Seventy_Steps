import sys
sys.path[:0]=['/home/user/Seventy_Steps/tools/creatures','/home/user/Seventy_Steps/tools/creatures/creatures']
import numpy as np, wear_source
import hypnos_body as made, hypnos_hands as hands
b=made.coat(); c=b.P[b.T].mean(1); lum=b.colour(c)@np.array([.2126,.7152,.0722])
print('coat',b.P.min(0).round(2),b.P.max(0).round(2),len(b.T),'hand tris',len(hands.body().T), 'pale',(lum>.2).sum())
p=lum>.2
for lo in np.arange(0,2.0,.05):
    s=p&(c[:,1]>=lo)&(c[:,1]<lo+.05)
    if s.any(): print(round(lo,2),s.sum(),'x',np.abs(c[s,0]).min().round(3),np.abs(c[s,0]).max().round(3),'z',c[s,2].min().round(3),c[s,2].max().round(3),'lum',np.percentile(lum[s],[10,50,90]).round(2))
h=made.head(); print('head',h.P.min(0).round(3),h.P.max(0).round(3))
