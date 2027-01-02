"""where.py <id> [seconds between looks]: runs wear.py on a creature and prints, now and then, where it is"""
import faulthandler, sys
sys.path[:0] = ['/tmp/claude-0/s/094454384426/scratchpad/work/repo/tools/creatures', '/tmp/claude-0/s/094454384426/scratchpad/work/repo/tools/creatures/creatures']
faulthandler.dump_traceback_later(float(sys.argv[2]) if len(sys.argv) > 2 else 12, repeat=True)
import wear
S = '/tmp/claude-0/s/094454384426/scratchpad/'
wear.wear(sys.argv[1], S + 'bare', S + 'worn')
