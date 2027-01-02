import sys,re,html
for p in sys.argv[1:]:
    s=open(p,encoding='utf-8',errors='replace').read()
    s=re.sub(r'(?s)<(script|style).*?</\1>','',s); s=re.sub(r'(?i)<(br|/p|/div)[^>]*>','\n',s); s=html.unescape(re.sub(r'<[^>]+>','',s))
    s=re.sub(r'[ \t\xa0]+',' ',s); s=re.sub(r'\n\s*\n+','\n',s); open(p.replace('.html','.txt'),'w').write(s)
