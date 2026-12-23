#!/usr/bin/env python3
"""Bakes the game's fire (2026-12-22; src/data/fireBook.ts and fireIndex.ts, drawn by src/render/flames.ts): flames that are truly simulated and not drawn. A small fluid
solver (a staggered grid, MacCormack advection, vorticity confinement, a pressure solve by cosine and Fourier transforms) burns fuel that rises off a bed
of coals: what burns is hot and swells, what is hot rises, what has burnt out cools and goes dark. Each fire is seen from the side: every frame of its
loop is the light along the line of sight through it, beside how that light is moving, so the shader can carry one frame into the next instead of fading
between them (a loop of forty-eight pictures runs as smoothly as the display does).
Nothing in it is anybody's picture: the fires are the solver's own.

    python3 -I tools/flames/sim_fire.py [--only hearth,torch,burst,jet] [--sheet out.png] [--raw kept] [--dry]        (needs `pip install numpy scipy numba pillow`)

Two minutes a fire on two cores; `--raw` keeps what was simulated, so the fires can be run side by side and the book written from them. The same seeds give
the same fire."""
import argparse, base64, os, time, zlib
import numpy as np
from numba import njit, prange
from scipy import fft, ndimage

# each fire, in heights of its picture: how wide and deep the air about it is, its cell in the book (texels), its bed of coals (radius, points), how fast its
# fuel burns and what has burnt cools (a second), how fast it rises (heights a second, a second), how it swells, how its curls are kept, and how bright a depth of it is
FIRES = {
    'hearth': dict(wide=0.86, deep=0.6, cell=(96, 104), bed=0.19, coals=9, lump=0.85, restless=0.6, burn=2.1, cool=5.0, lift=3.0, swell=3.0, curl=5.0, seed=5, gain=8.0),
    'torch': dict(wide=0.46, deep=0.36, cell=(48, 104), bed=0.065, coals=5, lump=1.25, restless=0.28, burn=1.8, cool=5.0, lift=3.2, swell=2.2, curl=5.5, seed=11, gain=12.0),
    # a flask of lamp oil breaking: one ball of it, thrown and lit at once, seen once and not in a loop
    'burst': dict(wide=1.12, deep=1.0, cell=(96, 104), ball=0.145, gobbets=24, fling=2.4, turmoil=1.4, burn=6.0, cool=3.0, lift=3.2, swell=1.6, curl=9.0, seed=23, gain=5.0, frames=28),
    # a jet of burning oil out of a nozzle, its mouth at the picture's foot and the way it is thrown up the picture: thrown and not risen, so what is hot hardly lifts it
    'jet': dict(wide=0.5, deep=0.42, cell=(48, 104), foot=0.075, nozzle=0.022, throw=4.0, along=1.5, stir=1.1, burn=1.6, cool=7.0, lift=0.4, swell=2.2, curl=18.0, seed=31, gain=12.0, front=7.5, sub=5, warm=1.2),
}
FPS, FRAMES, FADE, SUB, WARM = 24, 48, 12, 3, 2.4
GROUND = 0.03  # heights of the picture under the coals (a jet's `foot`: what is under the first of it that is alight)


@njit(fastmath=True, inline='always', cache=True)
def tri(f, x, y, z):
    nz, ny, nx = f.shape
    y = min(max(y, 0.0), ny - 1.001)
    fx, fy, fz = np.floor(x), np.floor(y), np.floor(z)
    i, j, k = int(fx), int(fy), int(fz)
    a, b, c = x - fx, y - fy, z - fz
    i0, k0 = i % nx, k % nz
    i1, k1 = (i + 1) % nx, (k + 1) % nz
    v = ((f[k0, j, i0] * (1 - a) + f[k0, j, i1] * a) * (1 - b) + (f[k0, j + 1, i0] * (1 - a) + f[k0, j + 1, i1] * a) * b) * (1 - c)
    v += ((f[k1, j, i0] * (1 - a) + f[k1, j, i1] * a) * (1 - b) + (f[k1, j + 1, i0] * (1 - a) + f[k1, j + 1, i1] * a) * b) * c
    return v


@njit(fastmath=True, inline='always', cache=True)
def bounds(f, x, y, z):
    nz, ny, nx = f.shape
    y = min(max(y, 0.0), ny - 1.001)
    i, j, k = int(np.floor(x)), int(np.floor(y)), int(np.floor(z))
    lo, hi = np.inf, -np.inf
    for dk in range(2):
        for dj in range(2):
            for di in range(2):
                v = f[(k + dk) % nz, j + dj, (i + di) % nx]
                lo, hi = min(lo, v), max(hi, v)
    return lo, hi


@njit(parallel=True, fastmath=True, cache=True)
def carry(out, f, u, v, w, dt, ox, oy, oz):
    """`f` carried by the wind for `dt` (points at (i + ox, j + oy, k + oz)), and where each came from kept to its neighbours' range (MacCormack)."""
    nz, ny, nx = f.shape
    hat = np.empty_like(f)
    for k in prange(nz):
        for j in range(ny):
            for i in range(nx):
                x, y, z = i + ox, j + oy, k + oz
                mx = x - 0.5 * dt * tri(u, x + 0.5, y, z)
                my = y - 0.5 * dt * tri(v, x, y + 0.5, z)
                mz = z - 0.5 * dt * tri(w, x, y, z + 0.5)
                hat[k, j, i] = tri(f, x - dt * tri(u, mx + 0.5, my, mz) - ox, y - dt * tri(v, mx, my + 0.5, mz) - oy, z - dt * tri(w, mx, my, mz + 0.5) - oz)
    for k in prange(nz):
        for j in range(ny):
            for i in range(nx):
                x, y, z = i + ox, j + oy, k + oz
                U, V, W = tri(u, x + 0.5, y, z), tri(v, x, y + 0.5, z), tri(w, x, y, z + 0.5)
                back = tri(hat, x + dt * U - ox, y + dt * V - oy, z + dt * W - oz)
                lo, hi = bounds(f, x - dt * U - ox, y - dt * V - oy, z - dt * W - oz)
                out[k, j, i] = min(max(hat[k, j, i] + 0.5 * (f[k, j, i] - back), lo), hi)


@njit(parallel=True, fastmath=True, cache=True)
def push(u, v, w, T, lift, eps, dt, top):
    """What is hot rises; and the curls the grid would smear are given back (vorticity confinement)."""
    nz, ny, nx = T.shape
    cx, cy, cz, mag = np.zeros_like(T), np.zeros_like(T), np.zeros_like(T), np.zeros_like(T)
    for k in prange(nz):
        kp, km = (k + 1) % nz, (k - 1) % nz
        for j in range(1, ny - 1):
            for i in range(nx):
                ip, im = (i + 1) % nx, (i - 1) % nx
                dwdy = 0.25 * (w[k, j + 1, i] + w[kp, j + 1, i] - w[k, j - 1, i] - w[kp, j - 1, i])
                dvdz = 0.25 * (v[kp, j, i] + v[kp, j + 1, i] - v[km, j, i] - v[km, j + 1, i])
                dudz = 0.25 * (u[kp, j, i] + u[kp, j, ip] - u[km, j, i] - u[km, j, ip])
                dwdx = 0.25 * (w[k, j, ip] + w[kp, j, ip] - w[k, j, im] - w[kp, j, im])
                dvdx = 0.25 * (v[k, j, ip] + v[k, j + 1, ip] - v[k, j, im] - v[k, j + 1, im])
                dudy = 0.25 * (u[k, j + 1, i] + u[k, j + 1, ip] - u[k, j - 1, i] - u[k, j - 1, ip])
                a, b, c = dwdy - dvdz, dudz - dwdx, dvdx - dudy
                cx[k, j, i], cy[k, j, i], cz[k, j, i] = a, b, c
                mag[k, j, i] = np.sqrt(a * a + b * b + c * c)
    fx, fy, fz = np.zeros_like(T), np.zeros_like(T), np.zeros_like(T)
    for k in prange(nz):
        kp, km = (k + 1) % nz, (k - 1) % nz
        for j in range(2, ny - 2):
            for i in range(nx):
                ip, im = (i + 1) % nx, (i - 1) % nx
                gx, gy, gz = 0.5 * (mag[k, j, ip] - mag[k, j, im]), 0.5 * (mag[k, j + 1, i] - mag[k, j - 1, i]), 0.5 * (mag[kp, j, i] - mag[km, j, i])
                n = 1.0 / (np.sqrt(gx * gx + gy * gy + gz * gz) + 1e-3)
                gx, gy, gz = gx * n, gy * n, gz * n
                fx[k, j, i] = eps * (gy * cz[k, j, i] - gz * cy[k, j, i])
                fy[k, j, i] = eps * (gz * cx[k, j, i] - gx * cz[k, j, i])
                fz[k, j, i] = eps * (gx * cy[k, j, i] - gy * cx[k, j, i])
    for k in prange(nz):
        km = (k - 1) % nz
        for j in range(1, ny):
            thin = 1.0 if j < top else max(0.0, 1.0 - (j - top) / (ny - top))
            for i in range(nx):
                im = (i - 1) % nx
                u[k, j, i] = (u[k, j, i] + dt * 0.5 * (fx[k, j, i] + fx[k, j, im])) * (0.9 + 0.1 * thin)
                v[k, j, i] += dt * (0.5 * (fy[k, j, i] + fy[k, j - 1, i]) + lift * 0.5 * (T[k, j, i] + T[k, j - 1, i]))
                w[k, j, i] = (w[k, j, i] + dt * 0.5 * (fz[k, j, i] + fz[km, j, i])) * (0.9 + 0.1 * thin)


@njit(parallel=True, fastmath=True, cache=True)
def burnt(T, F, D, burn, cool, swell, dt):
    """Fuel burns: what burns is hot, and swells; what does not cools, the hotter the faster."""
    nz, ny, nx = T.shape
    for k in prange(nz):
        for j in range(ny):
            for i in range(nx):
                f, t = F[k, j, i], T[k, j, i]
                b = min(f, burn * dt * (0.35 + 0.65 * min(1.0, t * 1.4)))
                F[k, j, i] = f - b
                t = t + (1.0 - t) * min(1.0, b * 9.0)
                keep = min(1.0, f * 4.0)
                t -= dt * cool * (0.35 * t + t * t * t) * (1.0 - 0.75 * keep)
                T[k, j, i] = max(t, 0.0)
                D[k, j, i] = swell * b / dt


@njit(parallel=True, fastmath=True, cache=True)
def spread(u, v, w, D, out, top):
    nz, ny, nx = D.shape
    for k in prange(nz):
        kp = (k + 1) % nz
        for j in range(ny):
            open_ = 1.0 if j < top else 0.0
            for i in range(nx):
                up = v[k, j + 1, i] if j + 1 < ny else v[k, j, i]
                out[k, j, i] = open_ * (u[k, j, (i + 1) % nx] - u[k, j, i] + up - v[k, j, i] + w[kp, j, i] - w[k, j, i] - D[k, j, i])


@njit(parallel=True, fastmath=True, cache=True)
def ease(u, v, w, p):
    nz, ny, nx = p.shape
    for k in prange(nz):
        for j in range(ny):
            for i in range(nx):
                u[k, j, i] -= p[k, j, i] - p[k, j, (i - 1) % nx]
                w[k, j, i] -= p[k, j, i] - p[(k - 1) % nz, j, i]
                if j:
                    v[k, j, i] -= p[k, j, i] - p[k, j - 1, i]
                else:
                    v[k, j, i] = 0.0


def even(n):
    """A size the transforms are quick at."""
    return fft.next_fast_len(int(round(n / 2)) * 2)


def simulate(name, spec, tall=120, log=True):
    once = 'ball' in spec
    nx, ny, nz = even(spec['wide'] * tall), tall, even(spec['deep'] * tall)
    bed, lift, low = spec.get('bed', 0) * tall, spec['lift'] * tall, max(2, int(round(GROUND * tall)))
    rng = np.random.default_rng(spec['seed'])
    shape = (nz, ny, nx)
    u, v, w, T, F, D, div = (np.zeros(shape, np.float32) for _ in range(7))
    tmp = [np.zeros(shape, np.float32) for _ in range(5)]
    lx, ly, lz = 2 * np.cos(2 * np.pi * np.arange(nx // 2 + 1) / nx) - 2, 2 * np.cos(np.pi * np.arange(ny) / ny) - 2, 2 * np.cos(2 * np.pi * np.arange(nz) / nz) - 2
    L = (lz[:, None, None] + ly[None, :, None] + lx[None, None, :]).astype(np.float32)
    L[0, 0, 0] = 1
    top = int(ny * 0.9)
    damp = np.linspace(1, 0.7, ny - top, dtype=np.float32)[None, :, None] if 'nozzle' in spec else np.float32(0.8)  # (what comes to the picture's top goes out there)
    if once:  # the oil in the air as it is lit: a lumpy ball of it, and gobbets flung outward from it
        K, J, I = np.meshgrid(np.arange(nz) - nz / 2, np.arange(ny) - low, np.arange(nx) - nx / 2, indexing='ij')
        far = np.sqrt(K ** 2 + J ** 2 + I ** 2) + 1e-3
        wave = lambda: sum(np.sin((K * c[0] + J * c[1] + I * c[2]) * q / tall + c[3] * 9) for q, c in zip((22, 31, 44, 61), rng.normal(0, 1, (4, 4)))) / 4
        R = spec['ball'] * tall
        ball = np.clip((R * (1 + 0.6 * wave()) - far) / 2.0, 0, 1)
        near = np.exp(-((far / (R * 1.6)) ** 2)) * tall
        out = [d / far * near * spec['fling'] for d in (I, J + R * 0.5, K)]
        for q in range(spec['gobbets']):
            a, e = q * 2.399963 + rng.uniform(-0.3, 0.3), rng.uniform(0.15, 1.35)
            d = np.array([np.cos(a) * np.cos(e), np.sin(e), np.sin(a) * np.cos(e)])
            c = d * R * rng.uniform(0.7, 1.35)
            blob = np.clip(1.7 * (1 - ((I - c[0]) ** 2 + (J - c[1]) ** 2 + (K - c[2]) ** 2) / (R * rng.uniform(0.22, 0.42)) ** 2), 0, 1)
            ball = np.maximum(ball, blob)
            for o, x in zip(out, d):
                o += blob * x * spec['fling'] * tall * rng.uniform(1.2, 2.6)
        u, v, w = ((o + wave() * near * spec['turmoil']).astype(np.float32) for o in out)
        v[:, 0] = 0
        F += (ball * 1.25).astype(np.float32)
        T += (ball * 0.9).astype(np.float32)
    # the coals: points of the bed, each with its own slow breath, so the tongues stand now here and now there
    n = spec.get('coals', 0)
    bed = max(bed, 1)
    a, r = np.arange(n) * 2.399963, np.sqrt((np.arange(n) + 0.35) / max(n, 1))
    cx, cz = nx / 2 + np.cos(a) * r * bed, nz / 2 + np.sin(a) * r * bed * 0.9
    beat, at = rng.uniform(0.5, 1.6, (n, 3)), rng.uniform(0, 6.28, (n, 3))
    K, I = np.meshgrid(np.arange(nz), np.arange(nx), indexing='ij')
    size = bed / np.sqrt(max(n, 1)) * spec.get('lump', 1.25)
    sub = spec.get('sub', SUB)
    dt = 1.0 / (FPS * sub)
    mouth = np.clip(1.5 * (1.15 - ((K - nz / 2) ** 2 + (I - nx / 2) ** 2) / max(spec.get('nozzle', 0) * tall, 1) ** 2), 0, 1).astype(np.float32)
    sway = rng.uniform(0, 6.28, 8)
    drift = spec.get('along', 0) * tall  # (the air a jet has set moving goes with it: in a box so narrow it would else come back down its sides)
    v += drift
    frames, moves, fronts, turns = [], [], [], []
    warm = 0 if once else int(min(WARM, spec.get('warm', WARM)) * FPS)
    total = warm + (spec['frames'] if once else FRAMES + FADE)
    began = time.time()
    for f in range(total):
        for s in range(sub):
            t = (f * sub + s) * dt
            mask = np.zeros((nz, nx), np.float32)
            for q in range(n):
                k = 0.62 + spec.get('restless', 0.28) * np.sin(6.283 * beat[q, 0] * t + at[q, 0]) + 0.2 * np.sin(6.283 * 2.3 * beat[q, 1] * t + at[q, 1])
                d2 = (K - cz[q]) ** 2 + (I - cx[q]) ** 2
                mask = np.maximum(mask, np.clip(k * (1.15 - 0.45 * r[q]), 0, 1.25) * np.clip(1.6 * (1 - d2 / size ** 2), 0, 1))
            for j in range(low, low + (0 if once else max(2, tall // 38))):
                F[:, j] = np.maximum(F[:, j], mask * 0.95)
                T[:, j] = np.maximum(T[:, j], np.minimum(1, mask * 1.2) * 0.75)
            if 'nozzle' in spec:  # what leaves it: all fuel, alight, in a gust that comes and goes and is never quite straight
                gust = spec['throw'] * tall * (1 + 0.16 * np.sin(6.283 * 5.5 * t + sway[0]) + 0.12 * np.sin(6.283 * 9.5 * t + sway[1]))
                aside = [spec['stir'] * tall * (0.6 * np.sin(6.283 * a * t + sway[2 + q]) + 0.4 * np.sin(6.283 * 2.7 * a * t + sway[4 + q])) for q, a in enumerate((3.0, 3.5))]
                for j in range(low, low + 2 + int(np.ceil(gust * dt))):  # (as deep as it goes in a step, or it would leave in beads)
                    F[:, j] = np.maximum(F[:, j], mouth)
                    T[:, j] = np.maximum(T[:, j], mouth * 0.8)
                    v[:, j] = v[:, j] * (1 - mouth) + gust * mouth
                    u[:, j] = u[:, j] * (1 - mouth) + aside[0] * mouth
                    w[:, j] = w[:, j] * (1 - mouth) + aside[1] * mouth
            burnt(T, F, D, spec['burn'], spec['cool'], spec['swell'], dt)
            push(u, v, w, T, lift, spec['curl'], dt, top)
            spread(u, v, w, D, div, top)
            h = fft.dct(div, type=2, axis=1, workers=4)
            h = fft.rfft(h, axis=2, workers=4)
            h = fft.fft(h, axis=0, workers=4, overwrite_x=True)
            h /= L
            h[0, 0, 0] = 0
            h = fft.ifft(h, axis=0, workers=4, overwrite_x=True)
            h = fft.irfft(h, n=nx, axis=2, workers=4)
            p = fft.idct(h, type=2, axis=1, workers=4).astype(np.float32)
            ease(u, v, w, p)
            v[:, 0] = drift
            carry(tmp[0], u, u, v, w, dt, -0.5, 0, 0)
            carry(tmp[1], v, u, v, w, dt, 0, -0.5, 0)
            carry(tmp[2], w, u, v, w, dt, 0, 0, -0.5)
            carry(tmp[3], T, u, v, w, dt, 0, 0, 0)
            carry(tmp[4], F, u, v, w, dt, 0, 0, 0)
            u, v, w, T, F, tmp = tmp[0], tmp[1], tmp[2], tmp[3], tmp[4], [u, v, w, T, F]
            v[:, 0] = drift
            T[:, top:] *= damp
            F[:, top:] *= damp
        if f >= warm:
            e = np.clip((T - 0.2) / 0.7, 0, 1)
            e = e * e * (3 - 2 * e)
            frames.append(e.sum(axis=0) * spec['gain'] / tall)
            mass = e.sum(axis=0) + 1e-3
            uc, vc = 0.5 * (u + np.roll(u, -1, axis=2)), 0.5 * (v + np.roll(v, -1, axis=1))
            moves.append(np.stack([(uc * e).sum(axis=0) / mass, (vc * e).sum(axis=0) / mass], axis=-1) / FPS / tall)
            if 'nozzle' in spec:  # and as it is seen by whoever it is thrown at: its further half, along its own line
                far, wc = slice(int(0.42 * ny), top), 0.5 * (w + np.roll(w, -1, axis=0))
                mass = e[:, far].sum(axis=1) + 1e-3
                fronts.append(e[:, far].sum(axis=1) * spec['front'] / tall)
                turns.append(np.stack([(uc * e)[:, far].sum(axis=1) / mass, (wc * e)[:, far].sum(axis=1) / mass], axis=-1) / FPS / tall)
        if log and f % 12 == 0:
            print(f'  {name} {f}/{total} {time.time() - began:.0f}s  rises {float(v.max()) / tall:.2f} heights/s', flush=True)
    return {name: (np.array(frames), np.array(moves)), **({'front': (np.array(fronts), np.array(turns))} if fronts else {})}


def looped(a):
    """The last frames laid over the first, so the loop closes."""
    out = a[:FRAMES].copy()
    for i in range(FADE):
        k = (i + 1) / (FADE + 1)
        k = k * k * (3 - 2 * k)
        out[i] = a[i] * k + a[FRAMES + i] * (1 - k)
    return out


RAMP = np.array([[0, 0, 0, 0], [0.06, 46, 8, 4], [0.16, 120, 24, 6], [0.3, 196, 56, 10], [0.48, 240, 104, 18], [0.68, 255, 160, 40], [0.86, 255, 214, 96], [1.0, 255, 244, 190]], float)


def coloured(i):
    return np.stack([np.interp(i, RAMP[:, 0], RAMP[:, 1 + c]) for c in range(3)], axis=-1).astype(np.uint8)


def shown(light):
    """Light along the line of sight as brightness, 0 to 1 (what the book keeps, in 8 bits)."""
    return 1 - np.exp(-light)


def cells(frames, moves, cell, tall, low):
    """The frames (`tall` cells to a height; what is under `low` left out) as the book keeps them: the light (6 bits, a cell's texels, from the foot up) and its motion (a quarter of them, in shares of the cell a frame)."""
    from PIL import Image
    w, h = cell
    fit = lambda a, size: np.stack([np.asarray(Image.fromarray(x.astype(np.float32), mode='F').resize(size, Image.Resampling.LANCZOS if size[0] == w else Image.Resampling.BOX)) for x in a[:, low:]])
    light = np.clip(np.round(shown(np.clip(fit(frames, (w, h)), 0, None)) * 63), 0, 63).astype(np.uint8)
    small = (w // 4, h // 4)
    mass = ndimage.gaussian_filter(fit(frames, small), (0, 1.6, 1.6)) + 1e-4  # (carried a little past the flame's edge, so what is fetched from beyond it moves with it)
    rows = frames.shape[1] - low
    span = [tall / frames.shape[2], tall / rows]
    move = np.stack([ndimage.gaussian_filter(fit(moves[..., c] * frames, small), (0, 1.6, 1.6)) / mass * span[c] for c in range(2)], axis=-1)
    reach = [float(np.quantile(np.abs(move[..., c]), 0.999)) for c in range(2)]
    steps = np.stack([np.clip(np.round(move[..., c] / reach[c] * 31), -31, 31) for c in range(2)], axis=1) + 32
    return light, steps.astype(np.uint8), reach, frames.shape[2] / rows


def packed(a):
    """A volume of 6-bit pictures as each texel's difference from what its left and lower neighbours promise, which deflate keeps small."""
    a = a.astype(np.int16)
    left, under = np.pad(a, ((0, 0),) * (a.ndim - 1) + ((1, 0),))[..., :-1], np.pad(a, ((0, 0),) * (a.ndim - 2) + ((1, 0), (0, 0)))[..., :-1, :]
    return ((a - (left + under) // 2) & 63).astype(np.uint8).tobytes()


def write(baked, path):
    blob, rows, at = b'', [], 0
    for name, (light, move, reach, aspect) in baked.items():
        blob += packed(light) + packed(move)
        n, h, w = light.shape
        rows.append(f"    {name}: {{ from: {at}, frames: {n}, w: {w}, h: {h}, aspect: {aspect:.4f}, reach: [{reach[0]:.5f}, {reach[1]:.5f}], loops: {'false' if 'ball' in FIRES.get(name, {}) else 'true'} }},")
        at += n
    squeeze = zlib.compressobj(9, zlib.DEFLATED, -15)
    small = squeeze.compress(blob) + squeeze.flush()
    word = base64.b64encode(small).decode().replace('/', '_s').replace('+', '_p')  # (no stretch of it reads as a word: tools/flora/export.py text)
    said = 'Generated by tools/flames/sim_fire.py: the game\'s fire, simulated (render/fireBook.ts reads it, render/flames.ts draws it). Never edited by hand.'
    with open(os.path.join(path, 'fireIndex.ts'), 'w') as f:
        f.write('\n'.join([
            f'/** {said} */', '',
            '/** A fire in the book: its first page, how many, a page\'s texels, its width over its height, how far a full step of its motion reaches (shares of the page, a frame), and whether it goes round. */',
            'export interface FirePages {', '  from: number;', '  frames: number;', '  w: number;', '  h: number;', '  aspect: number;', '  reach: readonly [number, number];', '  loops: boolean;', '}', '',
            f'export const FIRE_BOOK: {{ fps: number; pages: number; fires: Record<{" | ".join(repr(k) for k in baked)}, FirePages> }} = {{',
            f'  fps: {FPS},', f'  pages: {at},', '  fires: {', *rows, '  },', '};', '']))
    with open(os.path.join(path, 'fireBook.ts'), 'w') as f:
        f.write(f"/** {said} Its pages: deflated, in base64. */\nexport const FIRE_PAGES = '{word}';\n")
    print(f'fireBook.ts: {at} pages, {len(blob) / 1024:.0f} KB as {len(word) / 1024:.0f} KB of text')


if __name__ == '__main__':
    ap = argparse.ArgumentParser()
    ap.add_argument('--only')
    ap.add_argument('--sheet')
    ap.add_argument('--raw', help='keep each fire as simulated here (a prefix), and take what is already kept')
    ap.add_argument('--out', default=os.path.join(os.path.dirname(os.path.abspath(__file__)), '../../src/data'), help='the folder the two modules go to')
    ap.add_argument('--dry', action='store_true', help='write no data')
    ap.add_argument('--tall', type=int, default=120)
    ap.add_argument('--set', action='append', default=[], help='fire.key=value, to try')
    ap.add_argument('--quick', action='store_true', help='a dozen frames, to look at')
    args = ap.parse_args()
    if args.quick:
        FRAMES, FADE, WARM = 24, 0, 1.2
    from PIL import Image
    for one in args.set:
        key, value = one.split('=')
        FIRES[key.split('.')[0]][key.split('.')[1]] = float(value) if '.' in value else int(value)
    baked = {}
    for name, spec in FIRES.items():
        if args.only and name not in args.only.split(','):
            continue
        kept = f'{args.raw}_{name}.npz' if args.raw else ''
        if kept and os.path.exists(kept):
            held = np.load(kept)
            seen = {k: (held[k if k == 'front' else 'frames'], held['turns' if k == 'front' else 'moves']) for k in (name, 'front') if k == name or k in held}
        else:
            seen = simulate(name, spec, args.tall)
            if kept:
                np.savez_compressed(kept, frames=seen[name][0], moves=seen[name][1], **({'front': seen['front'][0], 'turns': seen['front'][1]} if 'front' in seen else {}))
        tall = seen[name][0].shape[1]
        for view, (frames, moves) in seen.items():
            if 'ball' not in spec:
                moves = looped(moves * frames[..., None]) / (looped(frames)[..., None] + 1e-6)
                frames = looped(frames)
            baked[view] = cells(frames, moves, *((spec['cell'], tall, max(2, int(round(spec.get('foot', GROUND) * tall)))) if view == name else ((96, 104), tall, 0)))
            if args.sheet:
                light = baked[view][0] / 63
                pick = light[::max(1, len(light) // 12)][:12]
                tiles = [coloured(p[::-1]) for p in pick]
                tiles += [tiles[-1] * 0] * (12 - len(tiles))
                sheet = np.concatenate([np.concatenate(tiles[r * 6:r * 6 + 6], axis=1) for r in range(2)], axis=0)
                Image.fromarray(sheet).resize((sheet.shape[1] * 2, sheet.shape[0] * 2), 0).save(args.sheet.replace('.png', f'_{view}.png'))
    if not args.dry and all(name in baked for name in FIRES):
        write(baked, args.out)
