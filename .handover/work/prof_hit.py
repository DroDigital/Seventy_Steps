import sys,os,cProfile,pstats,time; S='/tmp/claude-0/s/094454384426/scratchpad'; sys.path[:0]=['/home/user/Seventy_Steps/tools/creatures','/home/user/Seventy_Steps/tools/creatures/creatures',S+'/work']
os.environ['OPENBLAS_NUM_THREADS']='1'
import capfit; capfit.MODELS=S+'/ezk'
import reclip,selfhit,numpy as np
mod,sk,meta,blob,lod=reclip.load('gug'); c=[c for c in meta['clips'] if c['name']=='run'][0]; r=reclip.tracks(meta,blob,sk,c)
t=time.time(); B=selfhit.Body(sk,selfhit.firm(mod,lod),list(mod.PARTS)); print('body',time.time()-t,len(B.rest),len(B.tris),len(r[0]))
p=cProfile.Profile(); p.enable(); t=time.time(); k=selfhit.clip_pairs(B,sk,('run',r[0][:12],r[1][:12],r[2][:12])); print('12 frames',time.time()-t); p.disable(); pstats.Stats(p).sort_stats('tottime').print_stats(16)
