import sys
def sub(path, pairs):
    s=open(path).read()
    for a,b in pairs:
        n=s.count(a)
        if n!=1: print('!!',path,n,repr(a[:120])); sys.exit(1)
        s=s.replace(a,b)
    open(path,'w').write(s)
sub('src/render/deep/figures.ts', [
("""x * GATE_PIXELS * 1.09, y: (GATE_MIDDLE - y) * GATE_PIXELS * 1.07 })""","""x * GATE_PIXELS * 1.01, y: (GATE_MIDDLE - y) * GATE_PIXELS * 1.01 })"""),
])
sub('src/render/deep/water.ts', [
("""  return d+(soft(m*3.1+vec2(0.,-t*.9))-.5)*.20+(soft(m*8.+vec2(t*.7,-t*.8))-.5)*.10;""","""  return d+(soft(m*2.3+vec2(0.,-t*.9))-.5)*.17+(soft(m*6.+vec2(t*.7,-t*.8))-.5)*.09*smoothstep(1.,4.,door.z);   // (from near by, finer ones too)"""),
])
sub('src/render/deep/between.ts', [
("""const EDGE = { points: 4, bright: 0.62, stands: 1.12 } as const;""","""const EDGE = { points: 4, bright: 0.7, stands: 0.95 } as const;"""),
])
