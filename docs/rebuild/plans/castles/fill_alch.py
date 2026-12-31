from draw_alch import P, X
from kit import fill
n,f,fl=P.counts()
B='$S/'
e={k:'```\n'+v+'\n```' for k,v in X.items()}
L='a causey · m moat · b breach · c court · h hall · T tower · p parapet · W well_stair · l cells · w cellarway · d dungeon · v vault · r armoury · B brink · t cistern · o well_house · g gate · D down · n nitre · s steps · x long_passage · L laboratory (. its ring) · R ravine'
e['sec']+='\n'+L+'. The moat, the bank stair and the ravine are cuts in the land; the breach and the brink are left out here.'
e.update(n=str(n),f=str(f),w=str(len(P.ways)))
fill(P,B+'work/d5/books/alchemist_cellars.t.md',B+'wt/design/docs/places/alchemist_cellars.md',e)
