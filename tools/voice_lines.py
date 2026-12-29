#!/usr/bin/env python3
"""Several lines of one person recorded in one take, made into the game's recordings (28 December 2026; docs/VOICES.md).

    python3 -I tools/voice_lines.py ask <person> "<performed line>" ["<performed line>" ...]
        for anybody whose voice was designed for the game and is kept in no library (those behind the lit doors, those who wait at the places, Zadok):
        what ElevenLabs' voice design is to be given (`creative_design_voice`) so that the same person says new lines: their description, the model and
        the seed, the text, and which of the three previews is theirs, counted from one. From tools/voices/doors.json (which holds every take as it was
        asked for, too) and tools/voices/people.json.
    python3 -I tools/voice_lines.py cut <take.mp3> <lines.json> <folder> [--lufs -20] [--model small.en]
        cuts a take that holds several lines, in the order of `lines.json` ([{clip, say}], as VOICES_TODO writes them), and writes <folder>/<clip>.mp3
        for each. It prints what a speech recogniser heard in each beside what was to be said: read that before the files go into public/voice.

`cut` needs ffmpeg and `pip install numpy faster-whisper`. The take is read back word by word; each cut falls in the quiet nearest to where one line's
last word ends and the next one's first begins. One gain brings the whole take to its level (-20 LUFS: the other people's recordings lie between -18 and
-26), so that a whispered line stays softer than its neighbours; peaks are held under -1 dB.
"""
import argparse
import difflib
import json
import os
import re
import subprocess

DESIGNS = [os.path.join(os.path.dirname(os.path.abspath(__file__)), 'voices', name) for name in ('doors.json', 'people.json')]
RATE = 44100
QUIET = 36  # dB under the take's loud parts: less than this is quiet
LEAD, TAIL = 0.06, 0.16  # seconds kept before a line's first sound and after its last


def ask(person: str, lines: list[str]) -> None:
    kept = {who: design for path in DESIGNS for who, design in json.load(open(path, encoding='utf-8')).items()}
    if person not in kept:
        raise SystemExit(f"no design of {person} is kept; there are {', '.join(kept)}")
    p = kept[person]
    print(f"voice_description:\n{p['description']}\n\nmodel_id: {p.get('model', 'eleven_ttv_v4')}\nseed: {p['seed']}\nlanguage: en\ntext (100 to 1000 characters):")
    print('\n\n'.join(f"{p['opens']} {line}" if 'opens' in p else line for line in lines))
    print(f"\ntheirs is preview {p['preview']} of the three" + (f"; in the request spell {p['spelled']}" if 'spelled' in p else ''))


def words(text: str) -> list[str]:
    """The words of a line: no tags, no marks, no accents, all small."""
    plain = re.sub(r'\[[^\]]*\]', ' ', text).lower().replace('’', "'").replace('-', ' ').replace('ñ', 'n').replace('è', 'e')
    return re.sub(r"[^a-z0-9' ]", ' ', plain).split()


def samples(path: str, rate: int):
    import numpy as np
    raw = subprocess.run(['ffmpeg', '-nostdin', '-v', 'error', '-i', path, '-ac', '1', '-ar', str(rate), '-f', 'f32le', '-'], capture_output=True, check=True).stdout
    return np.frombuffer(raw, np.float32).copy()


def quiets(x) -> list[tuple[float, float]]:
    """The stretches of quiet of 0.08 s and more in `x` (16 kHz), in seconds."""
    import numpy as np
    hop = 160
    level = 20 * np.log10(np.array([np.sqrt((x[k:k + hop] ** 2).mean() + 1e-12) for k in range(0, len(x) - hop, hop)]))
    quiet = list(level < np.percentile(level, 95) - QUIET) + [False]
    out, start = [], None
    for k, q in enumerate(quiet):
        if q and start is None:
            start = k
        if not q and start is not None:
            if k - start >= 8:
                out.append((start / 100, k / 100))
            start = None
    return out


def heard(x, model: str) -> list[tuple[str, float, float]]:
    """Every word a recogniser hears, with its seconds."""
    from faster_whisper import WhisperModel
    parts, _ = WhisperModel(model, device='cpu', compute_type='int8').transcribe(x, word_timestamps=True, beam_size=5, language='en', condition_on_previous_text=False)
    return [(w, u.start, u.end) for s in parts for u in s.words for w in words(u.word)]


def cuts(lines: list[str], said: list[tuple[str, float, float]], quiet: list[tuple[float, float]]) -> list[tuple[float, float]]:
    """The quiet between each two lines."""
    want = [(w, k) for k, line in enumerate(lines) for w in words(line)]
    at: list[int | None] = [None] * len(want)
    for op, i1, i2, j1, j2 in difflib.SequenceMatcher(None, [w for w, _ in want], [w for w, _, _ in said], autojunk=False).get_opcodes():
        for d in range(min(i2 - i1, j2 - j1)):
            at[i1 + d] = j1 + d
        if op == 'replace' and j2 - j1 > i2 - i1:
            at[i2 - 1] = j2 - 1
    out = []
    for k in range(1, len(lines)):
        end = said[[a for a, (_, line) in zip(at, want) if line == k - 1 and a is not None][-1]][2]
        begin = said[[a for a, (_, line) in zip(at, want) if line == k and a is not None][0]][1]
        middle = (end + begin) / 2
        # The nearest within a third of a second; of several as near, the longest, less half a second for each second it lies off the middle: a line may end in
        # a word of its own after a pause as long as the one that follows it ("... of my parlour. Green.").
        near = lambda q: (max(0, q[0] - max(end, begin) - 0.35) + max(0, min(end, begin) - 0.35 - q[1]), q[0] - q[1] + 0.5 * abs((q[0] + q[1]) / 2 - middle))  # noqa: E731
        out.append(min((q for q in quiet if q[0] > 0.3), key=near))
    return out


def loudness(path: str) -> float:
    told = subprocess.run(['ffmpeg', '-nostdin', '-hide_banner', '-i', path, '-af', 'ebur128', '-f', 'null', '-'], capture_output=True, text=True).stderr
    return float(re.findall(r'I:\s*(-?[\d.]+) LUFS', told)[-1])


def cut(take: str, listing: str, folder: str, level: float, model: str) -> None:
    lines = json.load(open(listing, encoding='utf-8'))
    x = samples(take, 16000)
    quiet, said, length = quiets(x), heard(x, model), len(x) / 16000
    between = cuts([line['say'] for line in lines], said, quiet)
    first = quiet[0][1] if quiet and quiet[0][0] < 0.02 else 0.0
    last = quiet[-1][0] if quiet and quiet[-1][1] > length - 0.03 else length
    begins, ends = [first] + [q[1] for q in between], [q[0] for q in between] + [last]
    gain = level - loudness(take)
    os.makedirs(folder, exist_ok=True)
    for k, line in enumerate(lines):
        a = max(begins[k] - LEAD, between[k - 1][0] + 0.02 if k else 0)
        b = min(ends[k] + TAIL, between[k][1] - 0.02 if k < len(between) else length)
        shape = f'atrim={a:.3f}:{b:.3f},asetpts=PTS-STARTPTS,afade=t=in:d=0.008,afade=t=out:st={b - a - 0.03:.3f}:d=0.03,volume={gain:.2f}dB,alimiter=limit=0.86:attack=2:release=60:level=false'
        subprocess.run(['ffmpeg', '-nostdin', '-v', 'error', '-y', '-i', take, '-af', shape, '-map_metadata', '-1', '-ar', str(RATE), '-ac', '1', '-c:a', 'libmp3lame', '-b:a', '128k', os.path.join(folder, f"{line['clip']}.mp3")], check=True)
        got = ' '.join(w for w, s, e in said if a <= (s + e) / 2 < b)
        like = difflib.SequenceMatcher(None, words(line['say']), got.split(), autojunk=False).ratio()
        print(f"{line['clip']}  {b - a:.1f} s  {like:.2f} alike\n    said  {' '.join(words(line['say']))}\n    heard {got}")


def main() -> None:
    p = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    does = p.add_subparsers(dest='does', required=True)
    a = does.add_parser('ask')
    a.add_argument('person')
    a.add_argument('lines', nargs='+')
    c = does.add_parser('cut')
    c.add_argument('take')
    c.add_argument('lines')
    c.add_argument('folder')
    c.add_argument('--lufs', type=float, default=-20.0)
    c.add_argument('--model', default='small.en')
    o = p.parse_args()
    if o.does == 'ask':
        ask(o.person, o.lines)
    else:
        cut(o.take, o.lines, o.folder, o.lufs, o.model)


if __name__ == '__main__':
    main()
