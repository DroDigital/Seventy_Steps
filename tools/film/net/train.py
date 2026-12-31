"""
Teaches the small network that makes the films' picture finer (2026-12-27; src/render/film/filmRebuild.ts), on pairs of the films' own frames (pairs.mjs), and writes its numbers where the
game reads them. Each frame's light at one size, and what the same frame has at twice that: it learns what the four finer pixels differ by from a smooth enlargement. Every eighth frame is kept
from it, and the gain is told on those (PSNR, against the smooth enlargement alone).
  python3 tools/film/net/train.py <folder of pairs> <out.ts> [--steps 20000] [--wide 8] [--deep 3]     (PyTorch, numpy)
"""
import argparse
import base64
import glob
import math
import os
import re
import time

import numpy as np
import torch
import torch.nn as nn
import torch.nn.functional as F

UNIT = 1 / 4096
SMALL = (540, 960)
SIDE = 48  # pixels of the small picture a lesson is
GAMES = os.path.join(os.path.dirname(os.path.abspath(__file__)), '../../../src/data/filmNet.ts')

ask = argparse.ArgumentParser()
ask.add_argument('folder')
ask.add_argument('out')
ask.add_argument('--steps', type=int, default=20000)
ask.add_argument('--wide', type=int, default=8)
ask.add_argument('--deep', type=int, default=3)
ask.add_argument('--batch', type=int, default=24)
ask.add_argument('--secs', type=float, default=3600)
A = ask.parse_args()
assert os.path.isdir(os.path.dirname(os.path.abspath(A.out))) and os.path.exists(GAMES)  # (told before it is taught, not after)
torch.manual_seed(3)
rng = np.random.default_rng(3)


def light(path, size):
    a = np.fromfile(path, np.float16).astype(np.float32).reshape(size)
    return np.clip(np.nan_to_num(a), 0, 1.2)


names = sorted(p[:-4] for p in glob.glob(os.path.join(A.folder, '*.low')))
names = [n for n in names if os.path.exists(n + '.high')]
low = [light(n + '.low', SMALL) for n in names]
high = [light(n + '.high', (SMALL[0] * 2, SMALL[1] * 2)) for n in names]
kept = [i for i in range(len(names)) if i % 8 == 4]
taught = [i for i in range(len(names)) if i % 8 != 4]
print(len(taught), 'frames to learn from,', len(kept), 'kept back', flush=True)

LATE = torch.tensor([-0.0703125, 0.8671875, 0.2265625, -0.0234375])


def smooth(y):
    """The smooth enlargement, as the shader has it (Catmull and Rom's cubic), as the four finer pixels of each."""
    padded = F.pad(y, (2, 2, 2, 2), mode='replicate')
    out = []
    for dy in (0, 1):
        for dx in (0, 1):
            wy = LATE if dy else LATE.flip(0)
            wx = LATE if dx else LATE.flip(0)
            k = torch.zeros(5, 5)
            k[dy:dy + 4, dx:dx + 4] = wy[:, None] * wx[None, :]
            out.append(F.conv2d(padded, k[None, None]))
    return torch.cat(out, 1)


def both(x):
    return torch.cat([F.relu(x), F.relu(-x)], 1)


class Net(nn.Module):
    def __init__(self):
        super().__init__()
        w = A.wide
        self.layers = nn.ModuleList([nn.Conv2d(1, w, 5), *[nn.Conv2d(2 * w, w, 3) for _ in range(A.deep - 1)], nn.Conv2d(2 * w, 4, 3)])
        for l in self.layers:
            nn.init.zeros_(l.bias)
        nn.init.normal_(self.layers[-1].weight, 0, 1e-3)

    def forward(self, y):
        x = y
        for i, l in enumerate(self.layers):
            half = l.kernel_size[0] // 2
            x = l(F.pad(both(x) if i else x, (half,) * 4, mode='replicate'))
        return x


def psnr(a, b):
    return -10 * math.log10(max(1e-12, float(((a - b) ** 2).mean())))


def told(net):
    """On what it was not taught: the smooth enlargement's measure, and its own."""
    rows = []
    with torch.no_grad():
        for i in kept:
            y, t = torch.from_numpy(low[i])[None, None], torch.from_numpy(high[i])[None, None]
            base = smooth(y)
            rows.append((psnr(F.pixel_shuffle(base, 2), t), psnr(F.pixel_shuffle(base + net(y), 2), t)))
    return np.array(rows)


# where there is something to see: lessons are taken as often as their light changes
edges = []
for i in taught:
    h = high[i]
    step = np.abs(np.diff(h, axis=0, append=h[-1:])) + np.abs(np.diff(h, axis=1, append=h[:, -1:]))
    cells = step[:SMALL[0] * 2 // 32 * 32, :SMALL[1] * 2 // 32 * 32].reshape(SMALL[0] * 2 // 32, 32, SMALL[1] * 2 // 32, 32).mean((1, 3))
    edges.append(cells.ravel() ** 0.75 + 1e-4)
share = np.array([e.sum() for e in edges])
share /= share.sum()


def lessons():
    xs, ts = [], []
    for i in rng.choice(len(taught), A.batch, p=share):
        cells = edges[i]
        c = rng.choice(len(cells), p=cells / cells.sum())
        across = SMALL[1] * 2 // 32
        y = min(max(0, c // across * 16 + 8 - SIDE // 2 + int(rng.integers(-8, 9))), SMALL[0] - SIDE)
        x = min(max(0, c % across * 16 + 8 - SIDE // 2 + int(rng.integers(-8, 9))), SMALL[1] - SIDE)
        a = low[taught[i]][y:y + SIDE, x:x + SIDE]
        b = high[taught[i]][y * 2:(y + SIDE) * 2, x * 2:(x + SIDE) * 2]
        turn = int(rng.integers(8))  # (a thing looks as like itself turned over: eight times as many lessons)
        if turn & 1:
            a, b = a[::-1], b[::-1]
        if turn & 2:
            a, b = a[:, ::-1], b[:, ::-1]
        if turn & 4:
            a, b = a.T, b.T
        much = float(np.exp(rng.uniform(-0.3, 0.5)))
        xs.append(a * much)
        ts.append(b * much)
    return torch.from_numpy(np.stack(xs).copy())[:, None], torch.from_numpy(np.stack(ts).copy())[:, None]


net = Net()
print(sum(p.numel() for p in net.parameters()), 'numbers', flush=True)
ease = torch.optim.Adam(net.parameters(), lr=2e-3)
began = time.time()
steps = A.steps
at = 0
while at < steps:
    for g in ease.param_groups:
        g['lr'] = 2e-3 * 0.5 * (1 + math.cos(math.pi * at / steps)) + 1e-5
    y, t = lessons()
    base = F.pixel_shuffle(smooth(y), 2)
    made = base + F.pixel_shuffle(net(y), 2)
    a, b = made[..., 8:-8, 8:-8], t[..., 8:-8, 8:-8]
    wrong = torch.sqrt((a - b) ** 2 + 1e-6).mean()
    wrong = wrong + 0.5 * ((a[..., 1:, :] - a[..., :-1, :]) - (b[..., 1:, :] - b[..., :-1, :])).abs().mean() + 0.5 * ((a[..., 1:] - a[..., :-1]) - (b[..., 1:] - b[..., :-1])).abs().mean()
    ease.zero_grad()
    wrong.backward()
    nn.utils.clip_grad_norm_(net.parameters(), 0.5)
    ease.step()
    at += 1
    if at % 1000 == 0:
        r = told(net)
        gone = time.time() - began
        print(f'{at}: {float(wrong):.5f}; smooth {r[:, 0].mean():.2f} dB, made {r[:, 1].mean():.2f} dB; {gone:.0f} s', flush=True)
        if gone / at * steps > A.secs:  # (no longer than it was given)
            steps = max(at + 1, int(A.secs / gone * at))

numbers = np.concatenate([p.detach().numpy().ravel() for l in net.layers for p in (l.weight, l.bias)])
whole = np.clip(np.round(numbers / UNIT), -32768, 32767).astype('<i2')
with torch.no_grad():
    o = 0
    for l in net.layers:
        for p in (l.weight, l.bias):
            p.copy_(torch.from_numpy(whole[o:o + p.numel()].astype(np.float32) * UNIT).view_as(p))
            o += p.numel()
r = told(net)
print(f'as it is kept: smooth {r[:, 0].mean():.2f} dB, made {r[:, 1].mean():.2f} dB; each {", ".join(f"{b - a:+.2f}" for a, b in r)}')
layers = ', '.join(f'[{l.in_channels}, {l.out_channels}, {l.kernel_size[0]}]' for l in net.layers)
text = open(A.out if os.path.exists(A.out) else GAMES).read()
text = re.sub(r'  layers: \[\[.*\]\],\n', f'  layers: [{layers}],\n', text)
text = re.sub(r"  numbers: '.*',\n", f"  numbers: '{base64.b64encode(whole.tobytes()).decode()}',\n", text)
open(A.out, 'w').write(text)
