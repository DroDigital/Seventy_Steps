import json,sys
p='$S/dl/surfaces/'
d=json.load(open(p+'_lists/ph.json')); inc=set(sys.argv[1].split(',')); exc=set(sys.argv[2].split(',')) if len(sys.argv)>2 else set()
print(' '.join(sorted(k for k,v in d.items() if set(v['categories'])&inc and not set(v['categories'])&exc and v['dimensions'][0]<9000)))
