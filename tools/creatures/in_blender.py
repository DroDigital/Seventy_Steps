"""
Runs one of these tools unchanged inside a Blender's own Python, for a machine with Blender but no `pip install bpy`
(docs/CREATURE_MODELS.md, "What a full Blender adds"):

    Blender -b --factory-startup --python-exit-code 1 --python tools/creatures/in_blender.py -- tools/creatures/build.py ghoul --redo all

The Blender must be able to import numpy, scipy and Pillow (it ships numpy; the other two it has only if something put them
there). `--factory-startup` keeps the user's add-ons out of it; never enable an add-on in such a run (Blender then prunes the
Python packages the user's other extensions installed). A stage that needs an add-on (mesh_alt.py `unwrap=zeeks`) is run without
`--factory-startup`, on the user's own preferences.
"""

import runpy
import sys

args = sys.argv[sys.argv.index('--') + 1:]
sys.argv = args
runpy.run_path(args[0], run_name='__main__')
