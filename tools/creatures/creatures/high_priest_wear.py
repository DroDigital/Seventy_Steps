"""
The robed High Priest's originals where they lie on him (tools/creatures/wear.py): the silk, one shell as it was made, whose garments his modules cut apart;
the flute; and the bare paw, which is his second body's. What he wears under the silk that is seen (the robe under the robe, the sleeves' inner sides, the
cape's lining, the cape where the mask hides it) was made to be seen when a fold lifts, and is of the same silk: each wears it from where his painter
borrowed its figures (high_priest_paint.py).
"""

import numpy as np

import high_priest_change as change
import high_priest_cloth as cloth
import high_priest_paint as painter
import high_priest_props as props
import high_priest_robed_paw as paw
import high_priest_robed_silk as silk
from wear_bodies import Body, whole
from wear_set import Set, as_told, bent, set_by
from wear_source import Source

INTO = 0.12  # metres a sleeve's inner side stands within its outer
UNDER = 0.012  # and the lining within the cape


def garment(name):
    """One garment's own silk, as it was generated."""
    return Source(cloth.BODY, *cloth.piece(name))


def sheet(name):
    """A sheet of his silk as cut: points, triangles."""
    d = silk.made()
    on = np.asarray(d['of']) == silk.SHEETS.index(name)
    number = np.cumsum(on) - 1
    return d['P'][on], number[d['T'][on[d['T']].all(1)]]


def borrowed(name, of, where):
    """A sheet no one generated, of the silk `where` (its points, their normals) says of the garment `of`."""
    p, t = sheet(name)
    return bent(garment(of), where(p, silk._normals(p, t)), p, t)


def flute():
    """The flute in his paw."""
    turn, mid, k = props._frame(props.FLUTE)
    return set_by(props.FLUTE, lambda p: props.placed((p - mid) @ turn.T * k, *change.FLUTE))


def bare():
    """The paw the silk slips from."""
    mid, turn, _ = paw._frame()
    return Set(whole(paw._source()), lambda p: paw.placed((p - mid) @ turn))


def laid(mod, sk):
    sources = [whole(cloth.made()), borrowed('under', 'robe', lambda p, n: painter._within(p)), borrowed('wallL', 'sleeveL', lambda p, n: p + [INTO, 0.0, 0.0]),
               borrowed('wallR', 'sleeveR', lambda p, n: p - [INTO, 0.0, 0.0]), borrowed('lining', 'cape', lambda p, n: p - UNDER * n),
               borrowed('yoke', 'robe', lambda p, n: painter._within(p)), flute(), bare()]
    parts = [(sheet(name)[0], 0) for name in silk.SHEETS[:5]] + [(sheet(name)[0], 1 + k) for k, name in enumerate(silk.SHEETS[5:])]
    parts.append((props.placed(props.made(props.FLUTE, 400)[0], *change.FLUTE), 6))
    parts.append((paw.placed(paw.made()[0]), 7))
    return as_told(Body(sources, mod.HEIGHT), parts)
