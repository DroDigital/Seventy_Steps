"""export.py: the scene and the later songs into the game: public/audio/claim/*.mp3, and in src/data/claimSwell.ts their own rows and the three courses by which the picture swells"""

import sys, re, os

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from voice import *
from game import TABLES, into

s = np.load(A + "work/scene.npy").astype(float)
for n, a, b in (("stars", 6.5, 19.5), ("far", 18, 35.5), ("nearer", 34, 43.5), ("stirs", 42, 50.35), ("hurried", 48.85, 54.06), ("hush", 59, 72.2)):
    x = s[:, int(round(a * SR)) : int(round(b * SR))].copy()
    if n not in ("hurried", "hush"):
        x[:, -SR // 2 :] *= np.cos(np.pi / 2 * np.linspace(0, 1, SR // 2)) ** 2
    into(n, x, "192k")
R = lambda n: np.load(A + f"work/rest/{n}.npy").astype(float)
for n in ("couplet1", "couplet2", "couplet3", "couplet4", "step1", "step2", "step3"):
    into(n, R(n), "160k")
into("step4", R("step4").mean(0)[None], "128k")
into("flute3", R("flute3"), "128k")  # (the single flutes and its answer put themselves in: flutes.py, answer.py)
e = np.load(A + "work/env.npz")
i = int(6.5 * 30)
j = 54 * 30


def lst(x, p):
    x = np.clip(x[i:j], 0, None)
    x = (x / x.max()) ** p
    return np.round(x * 100).astype(int)


U = {"song": lst(e["song"], 0.5), "mutter": lst(e["mutter"], 1.0), "heart": lst(e["heart"], 1.0)}
text = open(TABLES, encoding="utf8").read()
for k, v in U.items():  # the three courses, each in its own place
    course = "".join("      " + ", ".join(map(str, v[a : a + 30])) + ",\n" for a in range(0, len(v), 30))
    text, found = re.subn(rf"(?ms)^    {k}: \[\n.*?^    \],$", lambda _: f"    {k}: [\n{course}    ],", text)
    assert found == 1, k
open(TABLES, "w", encoding="utf8").write(text)
