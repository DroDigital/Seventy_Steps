import sys; sys.path.insert(0,'/home/user/Seventy_Steps/tools/wonders')
import bake
for n in sys.argv[1:]:
    try:
        s=bake.Sculpt(n); d=s.skin.max(0)-s.skin.min(0); print(n,'w h d / h', (d/d[1]).round(3), s.picture.size)
    except BaseException as e: print(n,'ERR',repr(e)[:200])
