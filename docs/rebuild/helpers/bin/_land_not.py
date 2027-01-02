import sys; sys.path.insert(0,'/tmp/claude-0/s/191717298338/scratchpad/bin'); sys.argv=['x','status','land']
import models as m
gen=m.read_all()[0]; d=m.load('land')
for e in d['models']:
    for g in gen.values():
        if g['words']==e['words'] and g['no']!=e['not']:
            e['not']=g['no']; print('not text mended', e['id'])
m.save('land',d)
