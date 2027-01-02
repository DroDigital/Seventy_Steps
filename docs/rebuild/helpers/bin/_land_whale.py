import sys; sys.path.insert(0,'/tmp/claude-0/s/191717298338/scratchpad/bin')
sys.argv=['x','status','land']
import models as m, json, subprocess, hashlib, glob
gen,seg,exp,task,view,file=m.read_all()
mid='01a2ce49-7ed1-746c-84ee-882bd76e4eba'
e=m.export_of(mid,(gen,seg,exp,task,view,file))[0]
r='/tmp/claude-0/s/191717298338/scratchpad/raw/rock_granite_whaleback_a/'
print('fetch',m.fetch(file[e],r+'whole.glb'))
print(subprocess.run(['node','tools/creatures/glb_plain.mjs',r+'whole.glb',r+'whole_plain.glb'],cwd=m.WT,capture_output=True,text=True).stdout[-200:])
g=gen['s7-rock_granite_ledge_a-t2']
d=m.load('land')
if not any(x['id']=='rock_granite_whaleback_a' for x in d['models']):
    d['models'].insert(2,dict(id='rock_granite_whaleback_a',what='a low hump of ledge scoured smooth by the ice, its front torn away in ragged slabs',size=[1.73,0.94,2.8],fit='depth',turn=-90,page=1024,uses=['rock:strata','rock:boulder'],realms=['hub','arkham','dunwich','innsmouth','providence','vermont','black_wood'],breaks=False,moves=None,words=g['words'],**{'not':g['no']},model=mid,parts=None,takes=1,made='2026-12-31',sha256=hashlib.sha256(open(r+'whole.glb','rb').read()).hexdigest(),partsSha256=None,notes='Not in the list: the second take of rock_granite_ledge_a (key s7-rock_granite_ledge_a-t2), too good and too unlike the third to lose. The torn end is its front.'))
    m.save('land',d)
