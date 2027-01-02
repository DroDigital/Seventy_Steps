"""game.py: where the takes lie, and the one way in which a program of this folder puts something into the game: a recording (public/audio/claim/<name>.mp3) and that recording's own row in each of the two tables of
src/data/claimSwell.ts. Nothing else there is touched. CLAIM_VOICE: the folder that holds raw/ (README.md); what is worked out on the way is laid beside it, in work/ and out/. CLAIM_INTO: another root than this
repository to write into, to look before anything is replaced."""

import os
import re
import subprocess
import sys

REPO = os.path.abspath(os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "..", "..")) + "/"
INTO = os.path.join(os.environ.get("CLAIM_INTO", REPO), "")
if not os.environ.get("CLAIM_VOICE"):
    sys.exit("CLAIM_VOICE has to say where the takes lie (tools/claim/voice/README.md)")
TAKES = os.path.join(os.path.abspath(os.environ["CLAIM_VOICE"]), "")
SOUNDS = INTO + "public/audio/claim/"
TABLES = INTO + "src/data/claimSwell.ts"
for folder in (SOUNDS, TAKES + "work/rest", TAKES + "work/stems", TAKES + "out"):
    os.makedirs(folder, exist_ok=True)


def row(table, name, value):
    """`name: value` in a table of numbers: in its place, or after the last if it is new there"""
    text = open(TABLES, encoding="utf8").read()
    head, rest = text.split(f"export const {table}:", 1)
    body, tail = rest.split("\n};", 1)
    line = f"  {name}: {value:g},"
    found = re.compile(rf"^  {re.escape(name)}: .*$", re.M)
    body = found.sub(lambda _: line, body) if found.search(body) else body + "\n" + line
    open(TABLES, "w", encoding="utf8").write(f"{head}export const {table}:{body}\n}};{tail}")


def into(name, x, rate, sr=48000):
    """One recording, `x` of shape (channels, samples), brought up to 2 dB under the full, where the coder keeps all of it; what it was brought up by is taken back where it is played (CLAIM_GAINS)."""
    import numpy as np
    import scipy.signal as ss
    import soundfile

    full = np.abs(ss.resample_poly(x, 4, 1, axis=-1)).max()
    k = 10 ** (-2 / 20) / max(full, 1e-6)
    wav = TAKES + "work/into.wav"
    soundfile.write(wav, (x * k).T, sr, subtype="FLOAT")
    say = ["ffmpeg", "-v", "error", "-y", "-i", wav, "-map_metadata", "-1", "-ar", "44100", "-c:a", "libmp3lame", "-b:a", rate, "-id3v2_version", "0", f"{SOUNDS}{name}.mp3"]
    subprocess.run(say, check=True)
    os.remove(wav)
    seconds, gain = round(x.shape[1] / sr, 3), round(float(1 / k), 4)
    row("CLAIM_LENGTHS", name, seconds)
    row("CLAIM_GAINS", name, gain)
    print(f"{name}: {seconds:g} s, gain {gain:g}, {os.path.getsize(f'{SOUNDS}{name}.mp3') // 1024} kB")
