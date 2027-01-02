"""Every clip of the investigator, gathered from the modules below (each has `build() -> [Clip]`); bake.py writes them to the game.

A clip's id is what the game looks up: `<weapon>.<move>` for all he does with his whole body, since he begins it and ends it on guard with the weapon he has; the move's own name for what he does
as he walks on with his weapon in his hand (`drink`, `inject`, `pour`, `hood`, `knock`) and for the two rites (`chant`, `helm`). `<weapon>.idle`, `.ready`, `.guard`, `.walk`, `.run` and `.sprint` are the loops he stands and goes in, `cane.wary` how he is
ready with the sword-cane still whole,
`<weapon>.kneel` his rest at an Elder Sign and `cane.sheathe` the blade put away (docs/PLAYER.md). `held.<style>` are the loops he fights in for his life while something has hold of him
(src/data/holdStyles.ts), whatever weapon he has, and `<weapon>.slain` how he dies who is on his back under it.
"""
import importlib

WEAPONS = ['cane', 'axe', 'razor', 'cutlass', 'rapier']
MODULES = ['gaits', *WEAPONS, 'dodges', 'items', 'reload', 'hurts', 'rest', 'held', 'coat']
OF = {'gaits': 'idle ready wary guard walk run sprint', 'dodges': 'roll backstep', 'items': 'shoot throw scatter kindle drink inject pour hood knock', 'reload': 'reload', 'hurts': 'stagger guardBreak parried death',
      'rest': 'kneel sheathe chant helm', 'held': 'throat clasp borne wrapped engulfed pinned clung shoulder slain tear kickoff flung dropped', 'coat': 'coat'}
HOME = {move: module for module, moves in OF.items() for move in moves.split()}  # which module makes a move; a weapon's own makes the rest of what it does


def all_clips(only=None, modules=None):
    """The clips of the modules (all of MODULES, or just `modules`: what you pass while you are keying one, so another's mistake does not stop you), those whose id is in `only`
    (an id, or a weapon's name for all that is its own)."""
    if only and not modules:
        modules = sorted({HOME.get(o.split('.')[-1], o.split('.')[0]) for o in only} | (set(OF) if any(o in WEAPONS for o in only) else set()))
    out = []
    for name in (modules or MODULES):
        out += importlib.import_module(f'clips.{name}').build()
    if only:
        out = [c for c in out if any(c.id == o or c.id.startswith(o + '.') for o in only)]
        assert out, f'no clip is called {only}'
    ids = [c.id for c in out]
    assert len(ids) == len(set(ids)), f'two clips with one id: {sorted(i for i in ids if ids.count(i) > 1)}'
    return out
