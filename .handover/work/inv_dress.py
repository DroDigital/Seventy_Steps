# dress him into a folder of my own (argv[1]); with a second word, keep what the painter was given
import sys, os; sys.path[:0]=['/home/user/Seventy_Steps/tools/player/body']
import numpy as np, build, dressed, surface
out=sys.argv[1]; os.makedirs(out+'/textures',exist_ok=True); own=out+'/build'; os.makedirs(own,exist_ok=True)
for f in ('investigator.s7m','pages.npz'):
    if not os.path.exists(own+'/'+f): os.symlink(build.OUT+'/'+f,own+'/'+f)
lods=build.lods()[0]; dressed.PEOPLE=out
was=dressed.as_painted
def painted(levels,whole,size):
    # (reads pages from build.OUT, writes worn.npz to our own)
    return was(levels,whole,size)
dressed.as_painted=painted
if len(sys.argv)>2:
    p=dressed.Painter.paint
    def paint(self,surf,kit,skin,mod,sk):
        x=surface.Texels(surf.lod,surf.size,self.s); np.savez(out+'/given.npz',part=x.part,bearing=x.bearing,ao=x.ao,tri=surf.tri[x.at],first=surf.first); print('kept',flush=True)
        os._exit(0)
    dressed.Painter.paint=paint
dressed.dress(lods,own)
