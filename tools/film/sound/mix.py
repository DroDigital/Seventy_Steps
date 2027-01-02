"""python3 -I tools/film/sound/mix.py <folder of the Freesound previews, named by id> [--made folder] [--to folder] [scene ...]   (needs ffmpeg and `pip install numpy scipy`; 2026-12-26)

Mixes what is heard in each scene of the films into one stereo file, public/audio/film/<scene>.mp3, that begins with the scene and goes on a little into the next: beds, foley to the
hands' own times, tones and winds, and the rooms about them (desk.py: the desk; played.py: what sounds a note or moves; intro.py and endings.py: what lies on the desk, scene by scene). All
that is heard was recorded, or made with ElevenLabs; code adds the echoes of the rooms, spreads a sound between the ears or in time, and presses a few low ones a little, so that they grow
overtones by which a small speaker tells of them. The recordings are sources.json's, all CC0, each fetched by hand from its page's HQ preview; what was made with ElevenLabs (2027-01-01;
made.json has the words it was asked for with) is <name>_<take>.mp3 in `eleven` beside this, or in the folder --made; and the rest is out of public/audio. The
narrator is not in it (the game says his lines over it), but the beds give way where he speaks. The title's theme is not in it either. After a change of a scene's times:
`node tools/film/sound/times.mjs`, and this again. It writes the credits too (public/audio/film/CREDITS.md).
"""
import json
import subprocess
import sys
from concurrent.futures import ProcessPoolExecutor
from pathlib import Path

HERE = Path(__file__).resolve().parent
sys.path.insert(0, str(HERE))

import numpy as np  # noqa: E402

import desk  # noqa: E402

ROOT = HERE.parents[2]
AUDIO = ROOT / 'public' / 'audio'
TIMES = json.loads((HERE / 'times.json').read_text())


class Reels:
    """Where the sounds come from, and which were used."""

    def __init__(self, folder, made):
        self.folder, self.made, self.used = Path(folder), Path(made), set()
        self.heard = [] # (played.py: what the scene has had, so that it is not had again)
        self.times = TIMES

    def has(self, i):
        return (self.folder / f'{i}.mp3').exists()

    def rec(self, i, a=0.0, b=None):
        self.used.add(str(i))
        return desk.read(self.folder / f'{i}.mp3', a, b)

    def own(self, name, a=0.0, b=None):
        self.used.add(name)
        return desk.read(AUDIO / f'{name}.mp3', a, b)

    def take(self, name, a=0.0, b=None):
        """One of those that were asked for with ElevenLabs (made.json), by its name and take."""
        self.used.add(f'eleven/{name}')
        return desk.read(self.made / f'{name}.mp3', a, b)

    def theme(self, a, b):
        self.used.add('../music/subterranean-pulse')
        return desk.read(ROOT / 'public' / 'music' / 'subterranean-pulse.mp3', a, b)


def scenes():
    import endings
    import intro
    return {**intro.SCENES, **endings.SCENES}


def mixed(folder, made, name, to):
    r = Reels(folder, made)
    d = scenes()[name](r)
    if abs(d.length - TIMES['secs'][name]) > 0.02:
        raise SystemExit(f"{name}: laid out for {d.length} s, and the scene is {TIMES['secs'][name]} long")
    said = TIMES['said'].get(name)
    if said:
        voice, (a, b) = desk.read(ROOT / 'public' / 'voice' / f"{said['file']}.mp3"), (int(s * desk.SR) for s in said.get('hush', (0, 0)))
        d.spoken(np.concatenate([voice[:, :a], voice[:, b:]], 1), said['at'])
    x = d.done()
    raw = np.clip(x.T, -1, 1).astype(np.float32).tobytes()
    out = Path(to) / f'{name}.mp3'
    subprocess.run(['ffmpeg', '-v', 'error', '-y', '-f', 'f32le', '-ar', str(desk.SR), '-ac', '2', '-i', '-', '-c:a', 'libmp3lame', '-b:a', '160k', '-map_metadata', '-1', str(out)], input=raw, check=True)
    rms = 20 * np.log10(np.sqrt((x ** 2).mean()) + 1e-9)
    return name, sorted(r.used), f'{name}: {x.shape[1] / desk.SR:.1f} s, {rms:.1f} dB on the whole, {20 * np.log10(np.abs(x).max()):.1f} at the loudest, {out.stat().st_size // 1024} KB'


def credited(used):
    """Who recorded what is in them, and what was asked for."""
    sources = json.loads((HERE / 'sources.json').read_text())
    found = sorted({i for what in used.values() for i in what if i.isdigit()}, key=int)
    takes = {i for what in used.values() for i in what if i.startswith('eleven/')}
    own = sorted({i for what in used.values() for i in what if not i.isdigit()} - takes)
    lacking = [i for i in found if i not in sources]
    if lacking:
        raise SystemExit(f'not in sources.json: {lacking}')
    lines = [
        '# The sound of the films', '',
        'One file to each scene of the opening and of what follows the endings (stereo MP3, 48 kHz, 160 kbps), mixed by `tools/film/sound/mix.py` to the scene\'s own seconds. What is in them:', '',
        '- the recordings below, all from [Freesound](https://freesound.org), every one dedicated to the public domain under [Creative Commons 0](https://creativecommons.org/publicdomain/zero/1.0/) (CC0 1.0',
        '  Universal): no attribution is required, and they are credited here anyway; taken from the HQ preview each page serves without a login, cut, cleaned, tuned and mixed;',
        '- recordings the game had already (credited in `../CREDITS.md`, and those under `made/` in `../made/CREDITS.md`): ' + ', '.join(f'`{o}`' for o in own) + ';',
        '- the tones, winds, bowls and small knocks of the second table, which were made for the films with ElevenLabs.', '',
        'All that is heard was recorded, or made with ElevenLabs. Code adds the echoes of the rooms they are heard in, and spreads some of them between the ears (`wide`) or in time (`drawn_out`; all',
        'three are in `tools/film/sound/desk.py`). It also presses a few low ones a little, which are the falls, the heart and the blow of the tunnel, so that they grow overtones by which a small',
        'speaker tells of them (`driven` in `tools/film/sound/played.py`, and `train` in `intro.py`).', '',
        '| Recording | By | Licence | Heard in |', '| --- | --- | --- | --- |',
    ]
    for i in found:
        s = sources[i]
        lines.append(f"| [{s['title']}](https://freesound.org/people/{s['by']}/sounds/{i}/) | {s['by']} | CC0 | {', '.join(n for n, what in used.items() if i in what)} |")
    lines += asked(used)
    (AUDIO / 'film' / 'CREDITS.md').write_text('\n'.join(lines) + '\n')


def asked(used):
    """What was made for them with ElevenLabs: a row to each thing asked for."""
    made = json.loads((HERE / 'made.json').read_text())
    lines = [
        '', f"Made with ElevenLabs sound effects on the author's own account (model `{made['model']}`), not found: each row says what was asked for, the length asked for, which of the takes",
        'are heard, and the day. Cut, tuned, led along the pitch a moment wants and mixed by `tools/film/sound`; the words are kept in `tools/film/sound/made.json`.', '',
        '| Sound | Made with | Asked for | Date | Heard in |', '| --- | --- | --- | --- | --- |',
    ]
    heard = {}
    for scene, what in used.items():
        for i in what:
            if i.startswith('eleven/'):
                name, take = i[len('eleven/'):].rsplit('_', 1)
                heard.setdefault(name, {}).setdefault(scene, set()).add(take)
    for name, scenes_of in sorted(heard.items()):
        if name not in made['sounds']:
            raise SystemExit(f'not in made.json: {name}')
        s, takes = made['sounds'][name], sorted(set().union(*scenes_of.values()))
        lines.append(f"| `{name}` | ElevenLabs sound effects ({s['secs']} s, take{'s' * (len(takes) > 1)} {', '.join(takes)}) | {s['words']} | {made['day']} | {', '.join(scenes_of)} |")
    return lines


def told(args, option, otherwise):
    """The folder that follows `option` in `args`, which are left without it."""
    if option not in args:
        return otherwise
    i = args.index(option)
    folder = Path(args[i + 1])
    del args[i:i + 2]
    return folder


def main():
    args = sys.argv[1:]
    to, made = told(args, '--to', AUDIO / 'film'), told(args, '--made', HERE / 'eleven')
    if not args:
        raise SystemExit(__doc__)
    folder, names = args[0], args[1:] or list(scenes())
    to.mkdir(parents=True, exist_ok=True)
    used = json.loads((HERE / 'used.json').read_text()) if (HERE / 'used.json').exists() else {}
    with ProcessPoolExecutor(3) as pool:
        for name, what, said in pool.map(mixed, [folder] * len(names), [made] * len(names), names, [to] * len(names)):
            used[name] = what
            print(said)
    if to == AUDIO / 'film':
        (HERE / 'used.json').write_text(json.dumps(used, indent=1) + '\n')
        credited(used)


if __name__ == '__main__':
    main()
