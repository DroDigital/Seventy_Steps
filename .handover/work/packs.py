"""python3 packs.py: as creatures are dressed and photographed, makes the judges' pictures of each: pack.py's unlit ones, and of the game's photographs
packs/<spec>_game.png (moon old, moon new, lantern old, lantern new; ahead, from behind a quarter round, from behind) and <spec>_play.png (as the player sees it)."""
import os, subprocess, sys, time
from PIL import Image, ImageDraw
sys.path[:0] = ['/tmp/claude-0/s/094454384426/scratchpad/work']
from gal import S, W, specs
def at(p): return os.path.getmtime(p) if os.path.exists(p) else 0
def compose(spec):
    k = spec.replace(':', '-'); pic = lambda side, light, v: f'{S}/gal/{side}/{k}_{light}_{v}.png'
    need = [pic(s, l, v) for s in ('old', 'new') for l in ('moon', 'lantern') for v in ('front', 'q34b', 'back', 'play')]
    if not all(os.path.exists(p) for p in need): return
    new = max(at(p) for p in need)
    if at(f'{S}/packs/{k}_play.png') > new or time.time() - new < 3: return
    for out, views, size, across in ((f'{k}_game', ('front', 'q34b', 'back'), (500, 360), 4), (f'{k}_play', ('play',), (720, 405), 2)):
        cells = [(f'{light} {side.upper()} {v}', pic(side, light, v)) for v in views for light in ('moon', 'lantern') for side in ('old', 'new')]
        im = Image.new('RGB', (across * size[0], -(-len(cells) // across) * size[1]))
        for i, (t, p) in enumerate(cells):
            c = Image.open(p).convert('RGB').resize((size[1] * 16 // 9, size[1]), Image.LANCZOS)
            c = c.crop(((c.width - size[0]) // 2, 0, (c.width + size[0]) // 2, size[1]))
            ImageDraw.Draw(c).text((5, 4), t, fill=(255, 255, 0)); im.paste(c, (i % across * size[0], i // across * size[1]))
        im.save(f'{S}/packs/{out}.png')
    print(time.strftime('%H:%M:%S'), 'composed', spec, flush=True)
if __name__ == '__main__':  # python3 packs.py: all that is due, then it ends
    since = at(W + '/since.txt')
    due = [a for a in dict.fromkeys(a for _, a in specs()) if since < at(f'{S}/worn/{a}.s7m') and at(f'{S}/packs/.{a}') < at(f'{S}/worn/{a}.s7m')]
    for i in range(0, len(due), 4):
        r = subprocess.run(['nice', '-n', '5', sys.executable, '-I', W + '/pack.py', *due[i:i + 4]], capture_output=True, text=True)
        print(time.strftime('%H:%M:%S'), r.stdout.replace('\n', '; '), r.stderr[-300:] if r.returncode else '', flush=True)
        for a in due[i:i + 4]: open(f'{S}/packs/.{a}', 'w').close()
    for spec, _ in specs(): compose(spec)
