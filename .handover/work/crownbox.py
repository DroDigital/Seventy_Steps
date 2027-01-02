import sys; sys.path[:0] = ['/home/user/Seventy_Steps/tools/creatures']
import numpy as np, wear_sheet, wear_retouch as r
from PIL import Image
p = r.Picture('nyarlathotep_crown', np.asarray(Image.open(wear_sheet.downloaded('nyarlathotep_crown')).convert('RGB')))
q, n = p.at; y = q[..., 1]
for lo, hi in ((.35,.40),(.40,.44),(.44,.50),(.50,.56),(.56,.61),(.62,.70),(.70,.80),(.80,.90),(.90,1.0)):
    for side, m in (('front', n[...,2]>.4), ('side', abs(n[...,2])<=.4), ('back', n[...,2]<-.4)):
        s = p.laid & m & (y>=lo) & (y<hi)
        if s.sum()>50: print(f'{lo:.2f}-{hi:.2f} {side:5s} L', np.percentile(p.L[s],[5,50,95]).round(2), 'ab', p.ab[s].mean(0).round(3), 'x', np.percentile(q[...,0][s],[1,99]).round(3))
