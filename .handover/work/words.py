# shows a docs clash as what each side changed against the base, line by line and word by word (short)
import re, sys, difflib
H = re.compile(r'<<<<<<< ours\n(.*?)\|\|\|\|\|\|\| base\n(.*?)=======\n(.*?)>>>>>>> theirs\n', re.S)
for p in sys.argv[1:]:
    s = open(p).read()
    for k, m in enumerate(H.finditer(s)):
        o, b, t = (x.split('\n') for x in m.groups())
        for name, side in (('ours', o), ('theirs', t)):
            print(f'######## {p} #{k} {name}')
            for a in difflib.unified_diff(b, side, lineterm='', n=0):
                if a[:3] in ('---', '+++') or a.startswith('@@'): continue
                print(a[:420])
