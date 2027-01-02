import sys; from PIL import Image
a=[Image.open(f) for f in sys.argv[2:]]; w=max(x.width for x in a); O=Image.new('RGB',(w,sum(x.height+8 for x in a))); y=0
for x in a: O.paste(x,(0,y)); y+=x.height+8
O.save(sys.argv[1]); print(O.size)
