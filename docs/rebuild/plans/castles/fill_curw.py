from draw_curw import P, X, K
from kit import fill
n,f,fl=P.counts()
B='$S/'
e={k:'```\n'+v+'\n```' for k,v in X.items()}
e['key']=' · '.join(f'{v} {k}' for k,v in K.items())+' (. a ring)'
e.update(n=str(n),f=str(f),w=str(len(P.ways)))
fill(P,B+'work/d5/books/curwen_catacombs.t.md',B+'wt/design/docs/places/curwen_catacombs.md',e)
