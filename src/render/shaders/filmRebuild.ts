/**
 * The film's picture rebuilt at twice the size it was drawn (2026-12-27, asked for: "image upscaling & AI reconstruction"): a small network of our own (data/filmNet.ts; taught by
 * tools/film/net/train.py on the films' own frames, each drawn at one size and at twice that), in passes over the picture. It reads the light of the pixels about a place, and says what the four
 * finer ones in it differ by from a smooth enlargement (after Dong, Loy and Tang's FSRCNN; each layer reads what lies over nothing and what lies under it, after Shang and others' CReLU, so that
 * few sheets hold much). Its numbers are written into the shaders. GLSL and what makes it alone.
 */

/** A layer of the network: from `from` channels to `to`, over `wide` × `wide` pixels; its numbers by the channel it makes, the one it reads, up and across; then what each begins at. */
export interface NetLayer {
  from: number;
  to: number;
  wide: number;
  weights: ArrayLike<number>;
  bias: ArrayLike<number>;
}

const told = (x: number): string => {
  const s = x.toFixed(4);
  return s.includes('.') ? s : `${s}.0`;
};

/** Four of a layer's channels from four it reads, at one of the pixels it looks at: a matrix, its columns the ones read. */
function matrix(l: NetLayer, to: number, from: number, tap: number): string {
  const numbers: string[] = [];
  for (let c = 0; c < 4; c++) for (let r = 0; r < 4; r++) numbers.push(told(l.weights[((to + r) * l.from + from + c) * l.wide * l.wide + tap] ?? 0));
  return `mat4(${numbers.join(',')})`;
}

const OUT = ['gl_FragColor', 'oOne', 'oTwo', 'oThree'];
const outs = (n: number): string => OUT.slice(1, n).map((name, i) => `layout(location = ${i + 1}) out highp vec4 ${name};`).join('\n');
const begins = (l: NetLayer, to: number): string => `vec4(${[0, 1, 2, 3].map((r) => told(l.bias[to + r] ?? 0)).join(', ')})`;

/** Every pixel a layer looks at, from below and the left. */
function taps(l: NetLayer, each: (x: number, y: number, tap: number) => string): string {
  const half = (l.wide - 1) / 2;
  const lines: string[] = [];
  for (let y = 0; y < l.wide; y++) for (let x = 0; x < l.wide; x++) lines.push(each(x - half, y - half, y * l.wide + x));
  return lines.join('\n');
}

/** The first: it reads the picture's light (its alpha) and nothing else. */
export function firstLayer(l: NetLayer): string {
  const sheets = l.to / 4;
  return /* glsl */ `
uniform sampler2D tPrint;
${outs(sheets)}
void main() {
  ivec2 at = ivec2(gl_FragCoord.xy), most = textureSize(tPrint, 0) - 1;
  float v;
${Array.from({ length: sheets }, (_, s) => `  vec4 s${s} = ${begins(l, s * 4)};`).join('\n')}
${taps(l, (x, y, tap) => `  v = texelFetch(tPrint, clamp(at + ivec2(${x}, ${y}), ivec2(0), most), 0).a;\n${Array.from({ length: sheets }, (_, s) => `  s${s} += v * vec4(${[0, 1, 2, 3].map((r) => told(l.weights[(s * 4 + r) * l.wide * l.wide + tap])).join(', ')});`).join('\n')}`)}
${Array.from({ length: sheets }, (_, s) => `  ${OUT[s]} = s${s};`).join('\n')}
}
`;
}

/** One further in: it reads the sheets of the one before it, what lies over nothing and what lies under it as two. */
export function nextLayer(l: NetLayer): string {
  const [sheets, read] = [Math.ceil(l.to / 4), l.from / 8];
  return /* glsl */ `
${Array.from({ length: read }, (_, i) => `uniform sampler2D tSheet${i};`).join('\n')}
${outs(sheets)}
void main() {
  ivec2 at = ivec2(gl_FragCoord.xy), most = textureSize(tSheet0, 0) - 1, i;
  vec4 v, over, under;
${Array.from({ length: sheets }, (_, s) => `  vec4 s${s} = ${begins(l, s * 4)};`).join('\n')}
${taps(l, (x, y, tap) => `  i = clamp(at + ivec2(${x}, ${y}), ivec2(0), most);\n${Array.from({ length: read }, (_, t) => `  v = texelFetch(tSheet${t}, i, 0); over = max(v, 0.0); under = max(-v, 0.0);\n${Array.from({ length: sheets }, (_x, s) => `  s${s} += ${matrix(l, s * 4, t * 4, tap)} * over + ${matrix(l, s * 4, (read + t) * 4, tap)} * under;`).join('\n')}`).join('\n')}`)}
${Array.from({ length: sheets }, (_, s) => `  ${OUT[s]} = s${s};`).join('\n')}
}
`;
}

/** The smooth enlargement (Catmull and Rom's cubic), and on it what the network says of each of the four finer pixels. */
export const REBUILT_FRAG = /* glsl */ `
uniform sampler2D tPrint;
uniform sampler2D tRest;
uniform float uMuch;
void main() {
  ivec2 o = ivec2(gl_FragCoord.xy), q = o & 1, i = o >> 1, most = textureSize(tPrint, 0) - 1;
  const vec4 LATE = vec4(-0.0703125, 0.8671875, 0.2265625, -0.0234375); // the four about a place a quarter of a pixel past the second of them
  vec4 wx = q.x == 1 ? LATE : LATE.wzyx, wy = q.y == 1 ? LATE : LATE.wzyx;
  ivec2 from = i - 2 + q; // (the first of the four either way)
  vec4 sum = vec4(0.0);
  vec4 low = vec4(1e3), high = vec4(-1e3);
  for (int y = 0; y < 4; y++) for (int x = 0; x < 4; x++) {
    vec4 c = texelFetch(tPrint, clamp(from + ivec2(x, y), ivec2(0), most), 0);
    sum += c * wx[x] * wy[y];
    if ((x == 1 || x == 2) && (y == 1 || y == 2)) {
      low = min(low, c);
      high = max(high, c);
    }
  }
  vec4 room = 0.35 * (high - low) + 0.012; // (it may be sharper than what is about it, and not by any measure)
  float rest = texelFetch(tRest, i, 0)[q.x + 2 * q.y] * uMuch;
  vec4 c = clamp(sum + rest, low - room, high + room);
  gl_FragColor = max(c, 0.0);
}
`;
