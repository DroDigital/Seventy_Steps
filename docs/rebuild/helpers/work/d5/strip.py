import sys,re,html
t=open(sys.argv[1],encoding='utf-8',errors='replace').read()
t=re.sub(r'(?s)<(script|style).*?</\1>','',t)
t=re.sub(r'(?i)<br\s*/?>','\n',t); t=re.sub(r'(?i)</p>|</div>','\n',t)
t=re.sub(r'<[^>]+>','',t); t=html.unescape(t).replace('\xa0',' ')
t=re.sub(r'[ \t]+',' ',t); t=re.sub(r'\n\s*\n+','\n\n',t)
open(sys.argv[2],'w').write(t)
