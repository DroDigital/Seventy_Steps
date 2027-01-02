from draw_orne import P, X
from kit import fill
n,f,fl=P.counts()
B='$S/'
e={k:('```\n'+v+'\n```' if k!='key' else v) for k,v in X.items()}
e.update(n=str(n),f=str(f),w=str(len(P.ways)))
fill(P,B+'work/d5/books/simon_orne.t.md',B+'wt/design/docs/places/simon_orne.md',e)
