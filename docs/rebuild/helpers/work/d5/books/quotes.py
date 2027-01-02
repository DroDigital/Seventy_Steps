import re,sys
S='$S/'
def norm(t):
    t=t.replace('“','"').replace('”','"').replace('’',"'").replace('‘',"'").replace('`',"'")
    return re.sub(r'\s+',' ',t)
T={k:norm(open(S+f'work/d5/tales/{k}.txt').read()) for k in ('a','o','cdw')}
for b,k in (('alchemist_cellars','a'),('outsider_crypt','o'),('curwen_catacombs','cdw'),('edward_hutchinson','cdw'),('simon_orne','cdw')):
    t=norm(re.search(r'## 1\..*?(?=## 2\.)',open(S+f'wt/design/docs/places/{b}.md').read(),re.S).group(0))
    n=bad=0
    for q in re.findall(r'"([^"]{6,}?(?:"[A-Z][a-z]+"[^"]*)*)"',t):
        for part in re.split(r'\s*\[\.\.\.\]\s*',q):
            part=part.strip(' .,;:'); n+=1
            if part and part not in T[k]: bad+=1; print(b,'NOT FOUND:',part[:140])
    print(b,n,'quotes',bad,'missing')
