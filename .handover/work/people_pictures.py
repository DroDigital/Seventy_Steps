# writes the mended pictures of the people named again (their layout is unchanged)
import sys, json
sys.path[:0]=['/home/user/Seventy_Steps/tools/people','/home/user/Seventy_Steps/tools/creatures']
import mend
from source import BUILD, Source
cast=json.loads(open('/home/user/Seventy_Steps/tools/people/sources.json').read())['cast']
cast={c['id']:c for c in cast} if isinstance(cast,list) else cast
for n in sys.argv[1:]:
    b=Source(BUILD/f"{cast[n]['selected']}.glb")
    open(f'/home/user/Seventy_Steps/public/people/textures/{n}.jpg','wb').write(mend.mended(n,b.P,b.T,b.UV,b.tex,b.picture))
