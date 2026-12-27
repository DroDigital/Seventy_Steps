"""
The motor car's surface (docs/MOUNTS.md "The surface"): its coachwork wears the Studio's own picture as it came, on the sculpt's own unwrap. What is made
here is its light: the sculpt's finer shape and the creases, seams and scratches in the picture pressed into the page of forms, and how glossy each
texel is by what it is of: enamel, brass, leather, the hood's cloth, glass.
"""
import numpy as np

import wear
from horse_shape import ramp
from relief import finer, noise

ENAMEL, BRASS, LEATHER, BOARD, CLOTH, GLASS, CORE = range(7)
GLOSS = np.array([.76, .96, .50, .34, .16, .92, .22])
PRESSED = np.array([.30, .25, 1.0, .8, 1.1, .1, 0])  # how deep each one's light and dark lies in it
SHAPED = np.array([.55, .45, 1.0, .8, 1.0, 0, 0])  # and how much of the sculpt's finer shape it has: beaten in it, polished metal and a coat of enamel are smooth
LENSES = (np.array([.363, 1.026, 1.49]), .115), (np.array([.540, 1.449, .64]), .06)  # the headlamp's and the side lamp's glass, and how far about it


def shares(rgb, pos):
    """What each texel is of, by its colour and its place: (n, 7), each row 1 in all."""
    x, y, z = np.abs(pos[:, 0]), pos[:, 1], pos[:, 2]
    r, g, b = rgb.T
    most, sat = rgb.max(1), rgb.max(1) - rgb.min(1)
    brass = ramp(.12, .22, sat) * ramp(.34, .46, g) * ramp(.02, .10, g - b)
    red = ramp(.05, .12, r - g) * (1 - brass)
    lens = np.zeros(len(pos))
    for at, wide in LENSES:
        lens = np.maximum(lens, ramp(wide, wide * .8, np.linalg.norm(np.c_[x, y, z] - at, axis=1)) * ramp(.42, .55, most) * ramp(.20, .12, sat))
    hood = np.clip(ramp(1.40, 1.50, y) * ramp(-.62, -.80, z) + ramp(1.30, 1.40, y) * ramp(.60, .68, x) * ramp(-.2, -.3, z), 0, 1)
    crimson = ramp(.10, .17, r - g) * ramp(.045, .02, np.abs(g - b))  # (the seats' leather, where the hood hangs beside it)
    board = red * ramp(.02, .06, g - b) * ramp(1.15, 1.05, y)
    core = ramp(.245, .23, x) * ramp(.77, .79, y) * ramp(1.29, 1.27, y) * ramp(1.24, 1.28, z) * ramp(.34, .26, most)
    out = np.stack([np.zeros(len(pos)), brass, red * (1 - board), board, hood * (1 - brass) * (1 - crimson), lens, core], 1)
    over = np.maximum.accumulate(out[:, ::-1], 1)[:, ::-1]
    for k in range(1, 6):  # what comes later is what it is of
        out[:, k] *= 1 - over[:, k + 1]
    out[:, 0] = np.clip(1 - out[:, 1:].sum(1), 0, 1)
    return out / out.sum(1, keepdims=True)


def coat(relief, picture, sculpt, open_):
    """How each texel of the coachwork looks and how glossy it is, by the Studio's `picture` of it."""
    rgb, pos = picture[relief.at] / 255, relief.pos
    light = np.log(rgb @ wear.LUMA + .03)
    of = shares(rgb, pos)
    marks = np.clip(relief.grain(light), -.6, .6)
    gloss = of @ GLOSS
    gloss = gloss * (1 - .22 * ramp(.35, .75, noise(pos, .14, 12)) * (1 - of[:, GLASS])) * (.45 + .55 * open_)
    gloss = np.where(of[:, BRASS] > .5, np.maximum(gloss, .74), gloss)
    shape = finer(sculpt.P, sculpt.T, pos, relief.nrm) * (of @ SHAPED)[:, None] + relief.nrm * (1 - of @ SHAPED)[:, None]
    return relief.leaned(shape / np.linalg.norm(shape, axis=1, keepdims=True), marks * (of @ PRESSED)), np.clip(gloss, 0, 1)


def brass(relief, picture):
    """The coachwork's brass, as it is oftenest."""
    rgb = picture[relief.at] / 255
    return np.median(rgb[shares(rgb, relief.pos)[:, BRASS] > .9], axis=0)
