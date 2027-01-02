import re,sys
sys.path.insert(0,'.')
from book import tales, norm
A={'colour_out_of_space':'cs','black_man':'dwh,cs','shub_niggurath':'wid,td,mo,oa,dh,ms','martins_beach_horror':'hmb','medusa_gorgon':'mc','yhanthlei':'soi,d'}
for p,c in A.items():
    T=tales(c.split(',')).lower(); s=norm(open(f'$S/wt/design/docs/places/{p}.md').read())
    i=s.index('## 2.')
    print('##',p)
    for q in re.findall(r'"([^"]{2,200})"',s[i:]):
        for part in re.split(r'\.\.\.|…',q):
            part=part.strip(' ,.;')
            if part and part.lower() not in T: print('   ',part)
