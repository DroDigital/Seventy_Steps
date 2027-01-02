import sys, importlib.util, numpy as np
sys.path[:0]=['/home/user/Seventy_Steps/tools/creatures']
import wear_retouch as new, wear_sheet
from PIL import Image
spec=importlib.util.spec_from_file_location('old','/tmp/claude-0/s/094454384426/scratchpad/work/wear_retouch_old.py'); old=importlib.util.module_from_spec(spec); spec.loader.exec_module(old); old.HERE=new.HERE
print(sorted(set(old.MENDED)^set(new.MENDED)), old.COPIES==new.COPIES)
for p in sys.argv[1:] or sorted(new.MENDED):
    rgb=np.asarray(Image.open(wear_sheet.downloaded(p)).convert('RGB')); a,b=old.mended(p,rgb),new.mended(p,rgb); print(p, int(np.abs(a.astype(int)-b).max()), flush=True)
