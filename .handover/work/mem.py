import sys, resource, time; sys.path[:0]=['/home/user/Seventy_Steps/tools/creatures']
t=time.time()
def say(w): print(f'{time.time()-t:6.1f} s  {resource.getrusage(resource.RUSAGE_SELF).ru_maxrss/1048576:5.2f} GB at most: {w}', flush=True)
import wear_sheet, wear_retouch, wear_swatch, numpy as np
say('in')
import mends.gyaa_yothn as g
d=np.load('/home/user/Seventy_Steps/tools/creatures/build/gyaa_yothn/body.npz'); print({k:d[k].shape for k in d.files})
print('texels to the height', wear_retouch._density('gyaa_yothn',(2048,2048)))
say('density')
tall=int(np.ceil(min(1800,1.2*wear_retouch._density('gyaa_yothn',(2048,2048)))/50.0))*50
wear_swatch.matter(*g.MANE, tall=tall); say(f'matter {tall}')
