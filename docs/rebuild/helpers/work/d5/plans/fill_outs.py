from draw_outs import P, X
from kit import fill
n,f,fl=P.counts()
B='$S/'
e={k:'```\n'+v+'\n```' for k,v in X.items()}
e.update(n=str(n),f=str(f),w=str(len(P.ways)))
fill(P,B+'work/d5/books/outsider_crypt.t.md',B+'wt/design/docs/places/outsider_crypt.md',e)
