/**
 * The title’s seventy lights form the desktop Elder Sign. Coordinates are fractions
 * of the visible tile, with (0,0) at its centre. Render directly at the destination size.
 */
const { sin, cos, sqrt, exp, abs, max, min, PI } = Math;
const tau = 2 * PI;
const clamp = (t) => max(0, min(1, t));
const sq = (x) => x * x;
const bell = (x) => exp(-x * x);
const mix = (a, b, t) => a + (b - a) * t;

// Box integrals along both axes. Multiple passes give a soft falloff around bright threads.
function diffuse(src, n, radius) {
  const temp = new Float32Array(n * n),
    out = new Float32Array(n * n);
  const k = 1 / (radius * 2 + 1);
  function pass(a, b) {
    for (let y = 0; y < n; y++) {
      let total = 0;
      const row = y * n;
      for (let x = -radius; x < n; x++) {
        if (x + radius < n) total += a[row + x + radius];
        if (x > radius) total -= a[row + x - radius - 1];
        if (x >= 0) b[x * n + y] = total * k;
      }
    }
  }
  pass(src, temp);
  pass(temp, out);
  pass(out, temp);
  pass(temp, out);
  return out;
}

// Looking straight into the bell. Sixteen scallops in the rim, refracted folds
// drawing in to the dark pupil and the seventy lights from the opening.
function iris(n, scale, full) {
  const light = new Float32Array(n * n);
  let seed = 127;
  const rand = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296;
  function dot(x, y, power) {
    const u = n * 0.5 + x * scale - 0.5,
      v = n * 0.5 + y * scale - 0.5;
    if (u < 0 || v < 0 || u >= n - 1 || v >= n - 1) return;
    const i = u | 0,
      j = v | 0,
      a = u - i,
      b = v - j,
      k = j * n + i;
    light[k] += (1 - a) * (1 - b) * power;
    light[k + 1] += a * (1 - b) * power;
    light[k + n] += (1 - a) * b * power;
    light[k + n + 1] += a * b * power;
  }
  const radius = full ? 0.413 : 0.41;
  const tilt = full ? -0.29 : 0.052;
  const rim = (t) =>
    radius +
    0.014 * cos(16 * t + tilt + 0.45 * cos(5 * t)) +
    0.005 * cos(32 * t + 0.8 * cos(5 * t)) +
    0.008 * sin(3 * t + 0.7);
  const energy = (t) =>
    (0.26 + 0.78 * sq(cos(t + tilt))) * (0.33 + 0.58 * sq(sin(3 * t + 0.35)) + 0.27 * sq(cos(7 * t - 0.85)));
  const density = max(128, scale);
  const strength = (scale * scale) / (density * 530);
  const points = Math.ceil(density * 4.4);
  for (let j = 0; j < points; j++) {
    const t = (tau * j) / points,
      cr = cos(t),
      sr = sin(t),
      r0 = rim(t),
      e0 = energy(t);
    for (let i = 0; i < 48; i++) {
      const f = i / 47;
      const r =
        r0 + 0.01 * sin(t * 9 + 2.6 * f) * f + 0.007 * cos(5 * t + 6 * f) * f - 0.042 * f + 0.005 * sin(15 * t + 9 * f) * f;
      const e = e0 * (0.7 + 0.3 * sin(16 * t + 3 * f + 0.5));
      dot(r * cr, r * sr, strength * e * (i === 0 ? 2.05 : i < 3 ? 0.63 : 0.045));
    }
  }
  // Bent radial fibres, some in pairs like the ribs of the bell.
  for (let i = 0; i < 464; i++) {
    const a = (tau * (i + 0.58 * rand())) / 464;
    const r0 = rim(a);
    const major = i % 29 === 0;
    const phase = tau * rand(),
      length = (0.059 + 0.094 * rand()) * (major ? 1.38 : 1);
    const e = (major ? 2.45 : 0.062 + 1.36 * rand() ** 3) * energy(a);
    const count = Math.ceil(density * length * 2);
    for (let j = 0; j <= count; j++) {
      const f = j / count;
      const t =
        a +
        (0.24 + 0.09 * sin(a * 5)) * f +
        0.044 * f * sin(a * 16 + 5.4 * f) +
        f * 0.043 * sin(phase + 12 * f) +
        0.012 * sin(10 * f + a * 19);
      const r = r0 - length * f + 0.008 * sin(9 * f + phase) * f;
      const glow = e * (1 - f * f) * (0.54 + 0.46 * sq(sin(phase + 6 * f)));
      dot(r * cos(t), r * sin(t), strength * glow * (full ? 1.24 : 0.94));
    }
  }
  for (let i = 0; i < 144; i++) {
    const a = (tau * i) / 144;
    const length = 0.031 + rand() ** 3 * (full ? 0.235 : 0.134),
      start = rim(a);
    const e = (0.09 + 0.64 * rand() ** 3) * energy(a);
    const steps = Math.ceil(density * length * 2);
    for (let j = 0; j < steps; j++) {
      const f = j / steps;
      const t = a - length * f * (1.15 + 0.62 * sin(6 * f + i) + 0.22 * cos(14 * f - i));
      const r = start + length * f;
      dot(r * cos(t), r * sin(t), strength * e * sq(1 - f));
    }
  }
  for (let i = 0; i < 70; i++) {
    const a = (tau * (i + 0.32 * rand())) / 70;
    const r = rim(a) - 0.132 * rand() + 0.024;
    const e = 0.6 + rand() ** 2 * 5;
    dot(r * cos(a), r * sin(a), e * sq(scale / 450));
  }
  for (let i = 0; i < 1700; i++) {
    const x = rand() - 0.5,
      y = rand() - 0.5;
    dot(x, y, rand() ** 7 * sq(scale / 550) * (0.21 + 1.74 * clamp((sqrt(x * x + y * y) - 0.11) * 4)));
  }

  if (full) {
    // Longer filaments trail past the edge of the tile.
    for (let i = 0; i < 32; i++) {
      const angle = (tau * (i + 0.1)) / 32,
        start = rim(angle);
      const run = 0.1 + 0.19 * rand(),
        swing = 0.33 + 0.22 * rand();
      for (let m = 0; m < 8; m++) {
        const count = Math.ceil(density * run * 4);
        for (let j = 0; j < count; j++) {
          const f = j / count;
          const t = angle - swing * f + 0.095 * sin(f * 8 + i) * f + 0.007 * m * sin(f * 5);
          const r = start + f * run + 0.018 * sin(9 * f + i) * f;
          dot(r * cos(t), r * sin(t), strength * (1 - f) * (0.12 + 0.096 * sin(i)) * (m === 0 ? 1.55 : 0.4));
        }
      }
    }
  }
  const spread = (f) => diffuse(light, n, max(1, Math.round(scale * f)));
  const soft = spread(0.0027),
    bloom = spread(0.016);
  return { light, soft, bloom };
}

// The title's 30 stem lights, two branches of 11 and two of 9 (render/deep/seventy.ts).
// Work on the right half and mirror it. The two joints already belong to the stem.
function seventyLights(n, scale) {
  const mask = new Float32Array(n * n);
  const pulses = new Float32Array(n * n);
  // Separate the upper tips and widen each stroke when the whole sign spans just a few columns.
  const compact = clamp((80 / scale - 1) / 4);
  const height = mix(0.534, 0.675, compact);
  const step = height / 29;
  const foot = mix(0.293, 0.344, compact);
  function line(from, angle, count) {
    const dx = sin(angle) * (1 + 0.49 * compact + 0.12 * clamp((16 - scale) / 3));
    const dy = -cos(angle) * (1 + (angle ? 0.1 * compact : 0));
    return {
      y: foot - (from - (from ? compact : 0)) * step,
      dx,
      dy,
      stepLength: count * step,
      projection: 1 / (dx * dx + dy * dy),
      width: max(0.01015, ((angle ? 0.74 : 0.91) - 0.09 * compact) / scale),
    };
  }
  const strokes = [line(0, 0, 29), line(19, 0.65, 11), line(10, 0.8, 9)];
  for (let j = 0; j < n; j++) {
    const y = (j + 0.5 - n * 0.5) / scale;
    if (abs(y) > 0.45) continue;
    for (let i = 0; i < n; i++) {
      const x = abs(i + 0.5 - n * 0.5) / scale;
      if (x > 0.34) continue;
      let edge = 1,
        distance = 1,
        spot = 1;
      for (const s of strokes) {
        const dy = y - s.y;
        const t = max(0, min(s.stepLength, (x * s.dx + dy * s.dy) * s.projection));
        const d = sq(x - t * s.dx) + sq(dy - t * s.dy);
        distance = min(distance, d);
        edge = min(edge, sqrt(d) - s.width);
        const q = Math.round(t / step) * step;
        spot = min(spot, sq(x - q * s.dx) + sq(dy - q * s.dy));
      }
      const k = j * n + i;
      const p = exp(-spot / sq(0.0064));
      const coverage = clamp(0.5 - edge * scale * (1 + 0.32 * compact));
      mask[k] = mix(0.86 * coverage + 0.14 * exp(-distance / sq(0.0126)), coverage, compact);
      pulses[k] = mix(0.3 * p + 0.7 * exp(-distance / sq(0.0075)), 0.96, clamp((132 - scale) / 105));
    }
  }
  const spread = (f) => diffuse(mask, n, Math.round(scale * f));
  const near = spread(0.014),
    far = spread(0.047),
    core = spread(0.005);
  // Reuse the broadest blur to hold the combined light spilling into the water.
  const gain = 0.135 + 0.865 * clamp(scale / 88);
  for (let i = 0; i < n * n; i++) {
    far[i] = gain * (2.14 * far[i] + 0.78 * near[i] + 0.48 * core[i]);
  }
  return { mask, pulses, glow: far };
}

function flare(x, y, size) {
  if (abs(x) > size * 2.7 || abs(y) > size * 2.7) return 0;
  const u = x / size,
    v = y / size;
  return 50 * exp(-2.56 * (u * u + v * v)) + 145 * (bell(u * 17) * bell(v) + bell(v * 22) * bell(u * 1.35));
}

function box(x, y) {
  const u = abs(x) - 0.275,
    v = abs(y) - 0.275;
  return sqrt(sq(max(0, u)) + sq(max(0, v))) + min(0, max(u, v)) - 0.225;
}

/** Render the whole tile at its target resolution, including the Dock inset and shadow on macOS. */
export function tilePixels(size, mac) {
  const scale = size * (mac ? 0.805 : 1);
  const small = clamp((74 - scale) / 58);
  // Omit the longest filaments only where they would crowd the sign.
  const { light, soft, bloom } = iris(size, scale, scale >= 84);
  const lights = seventyLights(size, scale);
  const out = new Uint8ClampedArray(size * size * 4);
  for (let j = 0; j < size; j++)
    for (let i = 0; i < size; i++) {
      const k = j * size + i;
      const x = (i + 0.5 - size * 0.5) / scale,
        y = (j + 0.5 - size * 0.5) / scale;
      const r = sqrt(x * x + y * y);
      const edge = box(x, y);
      const inside = clamp(0.5 - edge * scale);
      const shadow = mac ? 0.45 * bell(max(0, box(x, y - 0.015)) / 0.02) : 0;
      const alpha = inside + (1 - inside) * shadow;
      out[k * 4 + 3] = 255 * alpha;
      if (!inside) continue;

      const mist = bell((r - 0.365) / 0.117);
      const direct = light[k],
        near = soft[k],
        far = bloom[k];
      const power = (0.88 * direct + 1.08 * near + 1.68 * far) * (1 - 0.34 * small);
      const hot = 1 - exp(-power);
      const hue = 0.5 + 0.39 * sin(x * 17 + y * 11 + 0.5) + 0.1 * cos(y * 31 - x * 8);
      const lip = bell((edge + 0.0026) / 0.0021) * (0.78 - 1.11 * y);
      let red = 4 + 9 * mist + hot * (55 + 132 * hue) + 50 * power + lip * 59;
      let green = 5 + 9 * mist + hot * (90 - 61 * hue) + power * 37 + lip * 52;
      let blue = 15 + 45 * mist + 224 * (1 - exp(-power * 1.9)) + lip * 97;

      const f = clamp((0.38 - r) / 0.05);
      const spill = lights.glow[k] * f * f * (3 - 2 * f);
      const shine = 0.18 + 0.82 * lights.pulses[k];
      const a = lights.mask[k];
      red = mix(red + 109 * spill, 213 + 47 * shine, a);
      green = mix(green + 38 * spill, 153 + 104 * shine, a);
      blue = mix(blue + 226 * spill, 255, a);

      if (scale > 120) {
        const sparkle =
          flare(x + 0.319, y - 0.23, 0.03) +
          flare(x - 0.341, y - 0.205, 0.034) +
          flare(x + 0.361, y + 0.186, 0.034) +
          flare(x - 0.297, y + 0.282, 0.021);
        red += sparkle * 0.83;
        green += sparkle * 0.63;
        blue += sparkle;
      }
      out[k * 4] = (red * inside) / alpha;
      out[k * 4 + 1] = (green * inside) / alpha;
      out[k * 4 + 2] = (blue * inside) / alpha;
    }
  return new Uint8Array(out.buffer);
}
