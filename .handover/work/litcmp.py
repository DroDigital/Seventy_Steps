"""python3 -I litcmp.py <file.s7m>...: how lit the lit places are in the sheet and in its stand-in page."""
import sys, os
import numpy as np
src = open('/tmp/claude-0/s/094454384426/scratchpad/agents/looks/jump.py').read().split("LUM = ")[0]
ns = {}
exec(src, ns)
for f in sys.argv[1:]:
    n = os.path.basename(f)[:-4]
    m, blob = ns['load'](f)
    for skin, pages in m['skins'].items():
        sh = ns['sheetof'](m, blob, skin)
        pg = ns['pageof'](blob, m['pages'][pages[0]])
        uv, ws = ns['sample'](m, blob, m['lods'][0], 6)
        a = ns['read'](pg, uv)[:, 3]
        b = 255 - ns['read'](sh, uv)[:, 3]
        on = b > 100
        line = f'{n}:{skin}'
        if ws[on].sum() == 0:
            print(line, 'nothing lit')
            continue
        off = b < 10
        line += f' lit share {ws[on].sum() / ws.sum():.5f}; sheet {np.average(b[on], weights=ws[on]):.0f}, stand-in {np.average(a[on], weights=ws[on]):.0f} (max {pg[..., 3].max():.0f});'
        line += f' where the sheet is dark the stand-in is lit past 40 on {ws[off & (a > 40)].sum() / ws[off].sum():.5f}'
        print(line, flush=True)
