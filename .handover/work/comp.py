# comp.py [spec ...]: only the pictures from the game side by side (packs.py without the unlit bodies, which take long)
import sys; sys.path.insert(0, '/tmp/claude-0/s/094454384426/scratchpad/work')
from packs import compose, specs
want = sys.argv[1:] or [s for s, _ in specs()]
for s in want: compose(s)
