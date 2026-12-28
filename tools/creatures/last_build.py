"""
The mesh a creature's own code asks for beside the points it is handed (gug_wear.py, star_spawn_wear.py, high_priest_eldritch_shade.py): which of its skin the repository's code drew, how open the sky is over it.
While build.py makes a creature that is the mesh it has just made (build/<id>/mesh.npz); while wear.py dresses one, it is the model being dressed, read back afresh (worn_from.npz). Never the one for the other: a
body would be dressed by the points of another state of itself, or build.py would take what was read back for its own and leave a changed body unbuilt.
"""

from __future__ import annotations

import os

import numpy as np

HERE = os.path.dirname(os.path.abspath(__file__))
_worn = set()  # the creatures this run has read back


def _path(name, file):
    return os.path.join(HERE, 'build', name, file)


def read_back(name, lods):
    """The levels of the model of `name` that is being dressed, for whoever asks."""
    os.makedirs(os.path.dirname(_path(name, '')), exist_ok=True)
    np.savez(_path(name, 'worn_from.npz'), **{f'{k}{i}': v for i, lod in enumerate(lods) for k, v in lod.items()}, levels=len(lods))
    _worn.add(name)


def mesh(name):
    return np.load(_path(name, 'worn_from.npz' if name in _worn else 'mesh.npz'))
