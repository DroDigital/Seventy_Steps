/**
 * What a program made of one of the game's long shaders asks of a device (2026-12-24): the uniforms it declares, once its preprocessor has been run
 * over the text with the defines its material sets. Every WebGL2 device gives a fragment stage 224 uniform vectors and 16 samplers, a vertex stage 256
 * vectors; the world shader's text holds the numbers of all it draws (the land's, the figures', each strange body's own), and no program has them all.
 */

/** The least any WebGL2 device gives (GLES 3.0, table 6.32 and on). */
export const LEAST = { vertexVectors: 256, fragmentVectors: 224, samplers: 16 } as const;

const SLOTS: Readonly<Record<string, number>> = { float: 1, int: 1, uint: 1, bool: 1, vec2: 1, vec3: 1, vec4: 1, ivec2: 1, mat2: 2, mat3: 3, mat4: 4 };
export const UNIFORM = /uniform\s+(?:(?:lowp|mediump|highp)\s+)?(\w+)\s+(\w+)(?:\[(\w+)\])?\s*;/g;

/** Whether a condition of names defined or not holds (`defined(A) && !defined(B) || defined(C)`). */
function holds(condition: string, defines: ReadonlySet<string>): boolean {
  return condition.split('||').some((any) => any.split('&&').every((t) => {
    const m = /^\s*(!?)\s*defined\s*\(\s*(\w+)\s*\)\s*$/.exec(t);
    if (!m) throw new Error(`a condition this does not read: ${condition}`);
    return defines.has(m[2]) !== (m[1] === '!');
  }));
}

/** The lines of `shader` that are left with `defines` set. */
export function linesLeft(shader: string, defines: ReadonlySet<string>): string[] {
  const out: string[] = [];
  const open: { on: boolean; been: boolean }[] = [];
  for (const line of shader.split('\n')) {
    const m = /^\s*#\s*(ifdef|ifndef|if|elif|else|endif)\b\s*([^/]*)/.exec(line);
    if (!m) {
      if (open.every((o) => o.on)) out.push(line);
      continue;
    }
    const [kind, what] = [m[1], m[2].trim()];
    const last = open[open.length - 1];
    if (kind === 'endif') open.pop();
    else if (kind === 'else' || kind === 'elif') {
      last.on = !last.been && (kind === 'else' || holds(what, defines));
      last.been ||= last.on;
    } else {
      const on = kind === 'if' ? holds(what, defines) : defines.has(what) === (kind === 'ifdef');
      open.push({ on, been: on });
    }
  }
  if (open.length) throw new Error('a condition is left open');
  return out;
}

/** The uniforms `shader` declares with `defines` set: name, type, and how many. */
export function declared(shader: string, defines: ReadonlySet<string>): Map<string, { type: string; size: number }> {
  const out = new Map<string, { type: string; size: number }>();
  for (const line of linesLeft(shader, defines)) for (const u of line.matchAll(UNIFORM)) out.set(u[2], { type: u[1], size: u[3] === undefined ? 1 : Number(u[3]) });
  return out;
}

/** How many vectors and samplers those are, with the three three.js declares for itself (viewMatrix, cameraPosition, isOrthographic). */
export function asks(shader: string, defines: ReadonlySet<string>): { vectors: number; samplers: number } {
  let [vectors, samplers] = [4 + 1 + 1, 0];
  for (const [name, { type, size }] of declared(shader, defines)) {
    if (type.includes('ampler')) samplers += size;
    else if (type in SLOTS && Number.isFinite(size)) vectors += SLOTS[type] * size;
    else throw new Error(`a uniform this does not count: ${type} ${name}`);
  }
  return { vectors, samplers };
}
