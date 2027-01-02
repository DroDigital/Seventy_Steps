# ease_pair.sh <out.png> <asset> <eased.s7m> <poses> <posesee's lens...>: as it is | eased
S=/tmp/claude-0/s/094454384426/scratchpad; o=$1; a=$2; e=$3; p=$4; shift 4
python3 -I $S/work/posesee.py $o.1.png $S/worn/$a.s7m $p "$@" --modes pic,drawn & python3 -I $S/work/posesee.py $o.2.png $e $p "$@" --modes pic,drawn; wait
python3 -c "
from PIL import Image
a=[Image.open('$o.%d.png'%k) for k in(1,2)]; O=Image.new('RGB',(a[0].width*2+8,a[0].height)); O.paste(a[0],(0,0)); O.paste(a[1],(a[0].width+8,0)); O.save('$o')"; rm -f $o.1.png $o.2.png
