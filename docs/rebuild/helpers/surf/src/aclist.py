import json,sys
A=json.load(open('$S/dl/surfaces/_lists/acg_all.json')); inc=set(sys.argv[1].split(','))
print(' '.join(sorted((k for k,v in A.items() if v['displayCategory'] in inc),key=lambda k:(A[k]['displayCategory'],k))))
