import sys,re,html
for p in sys.argv[1:]:
    b=open(p,'rb').read()
    try: s=b.decode('utf-8')
    except: s=b.decode('cp1252')
    s=re.sub(r'(?is)<(script|style).*?</\1>','',s)
    s=re.sub(r'[\r\n]+',' ',s)
    s=re.sub(r'(?i)<br\s*/?>|</p>|</div>|</h\d>|</center>','\n',s)
    s=re.sub(r'<[^>]+>','',s)
    s=html.unescape(s)
    s='\n'.join(re.sub(r'\s+',' ',l).strip() for l in s.split('\n'))
    s=re.sub(r'\n+','\n',s)
    open(p.replace('.html','.txt'),'w').write(s)
