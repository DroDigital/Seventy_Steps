#!/usr/bin/env python3
"""both.py <file> ...: a clash where both sides only added lines: keeps ours first, then theirs (a blank line between two entries of the decisions). Says what it did; never for code."""
import re, sys
for p in sys.argv[1:]:
    assert p.endswith('.md'), p
    t = open(p, encoding='utf8').read()
    n = len(re.findall(r'^<<<<<<< ', t, re.M))
    def join(m):
        a, b = m.group(1), m.group(2)
        if p.endswith('DECISIONS.md') and not a.endswith('\n\n') and a.strip() and b.strip():
            a = a.rstrip('\n') + '\n\n'
        return a + b
    t = re.sub(r'^<<<<<<< [^\n]*\n(.*?)^=======\n(.*?)^>>>>>>> [^\n]*\n', join, t, flags=re.S | re.M)
    assert not re.search(r'^(<<<<<<<|>>>>>>>) ', t, re.M), p
    open(p, 'w', encoding='utf8').write(t)
    print(p, n, 'joined')
