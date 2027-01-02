"""python3 install.py <a checkout of the game> [--from <dir>] [id ...]: puts the dressed models (worn/) into it and holds their hurt shapes to the new
bytes, as wear.py does without --out. Says what it could not do; does nothing twice."""
import hashlib, os, sys
S = '/tmp/claude-0/s/094454384426/scratchpad'
args = sys.argv[1:]
src = S + '/worn'
if '--from' in args:
    i = args.index('--from'); src = args[i + 1]; del args[i:i + 2]
root, ids = args[0], args[1:]
ids = ids or sorted(f[:-4] for f in os.listdir(src) if f.endswith('.s7m'))
sha = lambda d: hashlib.sha256(d).hexdigest()[:16]
done = same = 0
for i in ids:
    to, shape = f'{root}/public/creatures/models/{i}.s7m', f'{root}/src/data/hurt/shapes/{i}.ts'
    now, was = open(f'{src}/{i}.s7m', 'rb').read(), open(to, 'rb').read()
    if now == was: same += 1; continue
    text = open(shape, encoding='utf-8').read()
    if sha(was) not in text:
        print(f'{i}: its hurt shape is not of the model there ({sha(was)}): left alone'); continue
    open(to, 'wb').write(now)
    open(shape, 'w', encoding='utf-8').write(text.replace(sha(was), sha(now)))
    done += 1
print(f'{done} put in, {same} there already, of {len(ids)}')
