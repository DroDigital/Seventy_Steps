# quick: what the mended picture still holds of its robe
import sys
sys.path[:0]=['/home/user/Seventy_Steps/tools/creatures','/home/user/Seventy_Steps/tools/creatures/creatures']
import numpy as np, wear_source, wear_sheet
m=np.asarray(wear_sheet.original('high_priest_eldritch'))[...,:3].astype(int); print('strong texels left', ((m[...,0]-m[...,2])>60).mean().round(4), m[543,1843].tolist())
