"""align.py <take> ...: lays the rhyme's syllables into a take (raw/<take>.mp3): forced alignment over a phone recogniser. Writes work/<take>.json: for each line its seven syllables,
each with where its vowel begins and ends (seconds) and how sure it is. LINES by the take: those of LINES_OF, else the first eight."""

import json, sys, os, subprocess, warnings

warnings.filterwarnings("ignore")
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from game import TAKES as A

os.environ["TRANSFORMERS_VERBOSITY"] = "error"
import numpy as np, torch

torch.set_num_threads(2)
from huggingface_hub import snapshot_download
from transformers import Wav2Vec2ForCTC

pd = snapshot_download("facebook/wav2vec2-lv-60-espeak-cv-ft")
net = Wav2Vec2ForCTC.from_pretrained(pd).eval()
voc = json.load(open(pd + "/vocab.json"))
# each syllable: consonants before, the vowel, consonants after. A vowel is a set: whichever the speaker makes of it.
V = {
    "u": "ʌ ɐ ə ʊ",
    "er": "ɚ ə ɜː ɐ ɹ",
    "o": "ɑː ɔː ɒ ɔ ɔːɹ ɑːɹ ɑ ʌ",
    "i": "ɪ ᵻ ə i",
    "e": "ɛ e ɪ",
    "a": "æ ɐ ə ɛ a",
    "ee": "iː i ɪ iə",
    "eer": "ɪɹ ɪ iə ɪə iː ʊɹ ɛɹ",
    "ow": "aʊ ʌ æ a aː",
    "ai": "aɪ aː ɑː a ʌ",
    "ar": "ɑːɹ ɑː ɔːɹ a",
    "oo": "uː u ʊ",
    "ur": "ɜː ɚ ɜ",
    "air": "ɛɹ ɛ ɚ eə",
    "ah": "ɐ ə ʌ eɪ a",
    "uh": "ə ʌ ɐ ɪ ʊ ᵻ uː",
}
V = {k: [voc[p] for p in v.split() if p in voc] for k, v in V.items()}
L = [
    "s l/u/m b//er/ w/o/ tʃ//er/ t//i/l ð//uh/ s f//eer/z",
    "s/i/k s //a/n d t w/e/n t//i/ θ/ow/z ə?//uh/n d j//eer/z",
    "h/a/v ɹ//i/ v/o/l v d //a/n d //ai/ ɹ//i/ t/ur/n",
    "t//uh/ ð//uh/ s p/o/t w/air/ n/ow/ //ai/ b/ur/n",
    "/u/ ð//er/ s t/ar/z //ah/ n/o/n ʃ/a/l ɹ/ai/z",
    "t//uh/ ð//i/ /a/k s //i/s //uh/v ð//uh/ s k/ai/z",
    "s t/ar/z ð//a/t s/oo/ð //a/n d s t/ar/z ð//a/t b l/e/s",
    "w/i/ð //ah/ s w/ee/t f//er/ ɡ/e/t f//uh/l n//i/s",
]
SY = [
    [("s l", "u", "m"), ("b", "er", ""), ("w", "o", ""), ("tʃ", "er", ""), ("t", "i", "l"), ("ð", "uh", ""), ("s f", "eer", "z")],
    [("s", "i", "k s"), ("", "a", "n d"), ("t w", "e", "n"), ("t", "i", ""), ("θ", "ow", "z"), ("", "uh", "n d"), ("j", "eer", "z")],
    [("h", "a", "v"), ("ɹ", "i", ""), ("v", "o", "l v d"), ("", "a", "n d"), ("", "ai", ""), ("ɹ", "i", ""), ("t", "ur", "n")],
    [("t", "uh", ""), ("ð", "uh", ""), ("s p", "o", "t"), ("w", "air", ""), ("n", "ow", ""), ("", "ai", ""), ("b", "ur", "n")],
    [("", "u", ""), ("ð", "er", ""), ("s t", "ar", "z"), ("", "ah", ""), ("n", "o", "n"), ("ʃ", "a", "l"), ("ɹ", "ai", "z")],
    [("t", "uh", ""), ("ð", "i", ""), ("", "a", "k"), ("s", "i", "s"), ("", "uh", "v"), ("ð", "uh", ""), ("s k", "ai", "z")],
    [("s t", "ar", "z"), ("ð", "a", "t"), ("s", "oo", "ð"), ("", "a", "n d"), ("s t", "ar", "z"), ("ð", "a", "t"), ("b l", "e", "s")],
    [("w", "i", "ð"), ("", "ah", ""), ("s w", "ee", "t"), ("f", "er", ""), ("ɡ", "e", "t"), ("f", "uh", "l"), ("n", "i", "s")],
]
LINES_OF = {"m-": range(4), "hush": range(1)}


def run(name):
    f = A + f"raw/{name}.mp3"
    x = np.frombuffer(subprocess.run(["ffmpeg", "-nostdin", "-v", "error", "-i", f, "-ac", "1", "-ar", "16000", "-f", "f32le", "-"], capture_output=True).stdout, np.float32).copy()
    with torch.no_grad():
        P = torch.log_softmax(net(torch.tensor((x - x.mean()) / (x.std() + 1e-7))[None]).logits, -1)[0].numpy()
    lines = next((list(v) for k, v in LINES_OF.items() if name.startswith(k)), list(range(8)))
    if os.path.exists(A + f"raw/{name}.lines"):
        lines = json.load(open(A + f"raw/{name}.lines"))
    seq = []  # (ids, line index in take, syllable, is vowel)
    for n, l in enumerate(lines):
        for s, (a, v, b) in enumerate(SY[l]):
            for c in a.split():
                seq.append(([voc[c]], n, s, False))
            seq.append((V[v], n, s, True))
            for c in b.split():
                seq.append(([voc[c]], n, s, False))
    T, M = len(P), len(seq)
    E = np.stack([P[:, i].max(1) for i, *_ in seq], 1)
    B = P[:, 0]
    # states: 2k = blank before phone k, 2k+1 = phone k; consonants may be skipped at a price
    N = 2 * M + 1
    D = np.full(N, -1e9)
    D[0] = 0
    back = np.zeros((T, N), np.int16)
    step = np.arange(N)
    em = np.zeros((T, N))
    em[:, 0::2] = B[:, None]
    em[:, 1::2] = E
    D[0] = em[0, 0]
    D[1] = em[0, 1]
    skip = np.array([0 if q[3] else 1 for q in seq])
    for t in range(1, T):
        c = [D, np.r_[-1e9, D[:-1]], np.r_[-1e9, -1e9, D[:-2]]]
        c[2][0::2] = -1e9  # no jump from blank to blank
        c3 = np.full(N, -1e9)
        c3[3::2] = D[0:-3:2] + np.where(skip[:-1] == 1, -4.0, -1e9)  # a consonant left out
        c.append(c3)
        C = np.stack(c)
        k = C.argmax(0)
        back[t] = k
        D = C[k, step] + em[t]
    s = N - 1 if D[N - 1] > D[N - 2] else N - 2
    path = [s]
    for t in range(T - 1, 0, -1):
        s -= back[t, s]
        path.append(s)
    path = np.array(path[::-1])
    h = len(x) / 16000 / T
    out = [{"line": l, "syl": [None] * 7} for l in lines]
    spans = {}
    for k, (i, n, sy, v) in enumerate(seq):
        w = np.where(path == 2 * k + 1)[0]
        spans[k] = (w[0] * h, (w[-1] + 1) * h, float(np.exp(E[w, k].mean()))) if len(w) else None
    for k, (i, n, sy, v) in enumerate(seq):
        if v:
            p = next((spans[j][1] for j in range(k - 1, -1, -1) if spans[j]), 0)
            q = next((spans[j][0] for j in range(k + 1, M) if spans[j]), T * h)
            out[n]["syl"][sy] = {"at": round(spans[k][0], 3), "to": round(spans[k][1], 3), "before": round(p, 3), "after": round(q, 3), "sure": round(spans[k][2], 2)}
    json.dump(out, open(A + f"work/{name}.json", "w"))
    print(
        name,
        round(len(x) / 16000, 1),
        "s; mean sure",
        round(np.mean([y["sure"] for o in out for y in o["syl"]]), 2),
        "lines at",
        [o["syl"][0]["at"] for o in out],
        "low:",
        [(o["line"], i) for o in out for i, y in enumerate(o["syl"]) if y["sure"] < 0.3],
        flush=True,
    )


for n in sys.argv[1:]:
    run(n)
