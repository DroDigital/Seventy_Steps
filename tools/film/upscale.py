"""
Makes a picture finer by a network that has learnt what fine things look like (2026-12-26, asked for: "Image Upscaling & AI Reconstruction"): Real-ESRGAN's (https://github.com/xinntao/Real-ESRGAN,
BSD 3-Clause, (c) 2021 Xintao Wang), whose two published weights are read here by a forward of our own.

    python3 tools/film/upscale.py <weights.pth> <out folder> <picture> [picture ...] [--to 2] [--keep 0.35]

`--to`: how many times finer it is written (the network makes it four times finer; it is brought down from there). `--keep`: the share of the picture as it was that is laid back over the fine one's
own, so that nothing is made up that was not nearly there. A picture's fourth number is made finer the same way, as a grey one. Needs torch (a processor will do: a face's page takes some minutes).
"""

import argparse
import os
import time

import numpy as np
import torch
from PIL import Image
from torch import nn
from torch.nn import functional as F

TILE, EDGE = 256, 16


class Dense(nn.Module):
    def __init__(self, wide, more):
        super().__init__()
        for k in range(5):
            setattr(self, 'conv%d' % (k + 1), nn.Conv2d(wide + k * more, more if k < 4 else wide, 3, 1, 1))

    def forward(self, x):
        have = [x]
        for k in range(1, 5):
            have.append(F.leaky_relu(getattr(self, 'conv%d' % k)(torch.cat(have, 1)), 0.2))
        return self.conv5(torch.cat(have, 1)) * 0.2 + x


class Block(nn.Module):
    def __init__(self, wide, more):
        super().__init__()
        self.rdb1, self.rdb2, self.rdb3 = Dense(wide, more), Dense(wide, more), Dense(wide, more)

    def forward(self, x):
        return self.rdb3(self.rdb2(self.rdb1(x))) * 0.2 + x


class Deep(nn.Module):
    """The larger of the two (RealESRGAN_x4plus)."""

    def __init__(self, wide=64, blocks=23, more=32):
        super().__init__()
        self.conv_first = nn.Conv2d(3, wide, 3, 1, 1)
        self.body = nn.Sequential(*[Block(wide, more) for _ in range(blocks)])
        for name in ('conv_body', 'conv_up1', 'conv_up2', 'conv_hr'):
            setattr(self, name, nn.Conv2d(wide, wide, 3, 1, 1))
        self.conv_last = nn.Conv2d(wide, 3, 3, 1, 1)

    def forward(self, x):
        f = self.conv_first(x)
        f = f + self.conv_body(self.body(f))
        for up in (self.conv_up1, self.conv_up2):
            f = F.leaky_relu(up(F.interpolate(f, scale_factor=2, mode='nearest')), 0.2)
        return self.conv_last(F.leaky_relu(self.conv_hr(f), 0.2))


class Quick(nn.Module):
    """The smaller (realesr-general-x4v3)."""

    def __init__(self, wide=64, convs=32):
        super().__init__()
        body = [nn.Conv2d(3, wide, 3, 1, 1), nn.PReLU(wide)]
        for _ in range(convs):
            body += [nn.Conv2d(wide, wide, 3, 1, 1), nn.PReLU(wide)]
        self.body = nn.ModuleList(body + [nn.Conv2d(wide, 48, 3, 1, 1)])

    def forward(self, x):
        out = x
        for layer in self.body:
            out = layer(out)
        return F.pixel_shuffle(out, 4) + F.interpolate(x, scale_factor=4, mode='nearest')


def network(path):
    state = torch.load(path, map_location='cpu', weights_only=True)
    state = state.get('params_ema', state.get('params', state))
    net = Deep() if 'conv_first.weight' in state else Quick()
    net.load_state_dict(state)
    return net.eval()


def finer(net, picture):
    """`picture` (rows, columns, 3; 0..1), four times finer, a tile at a time."""
    h, w, _ = picture.shape
    x = torch.from_numpy(np.pad(picture, ((EDGE, EDGE), (EDGE, EDGE), (0, 0)), mode='reflect').transpose(2, 0, 1)[None].astype(np.float32))
    out = np.zeros((h * 4, w * 4, 3), np.float32)
    with torch.inference_mode():
        for top in range(0, h, TILE):
            for left in range(0, w, TILE):
                th, tw = min(TILE, h - top), min(TILE, w - left)
                y = net(x[:, :, top:top + th + 2 * EDGE, left:left + tw + 2 * EDGE])[0].numpy().transpose(1, 2, 0)
                out[top * 4:(top + th) * 4, left * 4:(left + tw) * 4] = y[EDGE * 4:(EDGE + th) * 4, EDGE * 4:(EDGE + tw) * 4]
    return np.clip(out, 0, 1)


def main():
    ask = argparse.ArgumentParser()
    ask.add_argument('weights')
    ask.add_argument('out')
    ask.add_argument('pictures', nargs='+')
    ask.add_argument('--to', type=float, default=2)
    ask.add_argument('--keep', type=float, default=0.35)
    a = ask.parse_args()
    net = network(a.weights)
    os.makedirs(a.out, exist_ok=True)
    for path in a.pictures:
        began = time.time()
        image = Image.open(path)
        size = (round(image.width * a.to), round(image.height * a.to))
        alpha = image.getchannel('A') if image.mode in ('RGBA', 'LA') else None
        have = np.asarray(image.convert('RGB'), np.float32) / 255
        made = Image.fromarray((finer(net, have) * 255 + 0.5).astype(np.uint8)).resize(size, Image.LANCZOS)
        made = Image.blend(made, image.convert('RGB').resize(size, Image.LANCZOS), a.keep)
        if alpha is not None:
            grey = np.repeat(np.asarray(alpha, np.float32)[:, :, None] / 255, 3, 2)
            made.putalpha(Image.fromarray((finer(net, grey).mean(2) * 255 + 0.5).astype(np.uint8)).resize(size, Image.LANCZOS))
        to = os.path.join(a.out, os.path.splitext(os.path.basename(path))[0] + '.png')
        made.save(to)
        print(to, size, '%.0f s' % (time.time() - began), flush=True)


if __name__ == '__main__':
    main()
