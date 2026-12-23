import { describe, expect, it } from 'vitest';
import { instancedMountVert, MountBuilder } from '../src/render/mountKit';
import { WORLD_VERT } from '../src/render/shaders/world';

/** The text of the last `main` before `at` in a shader, from its opening to `at`. */
const mainBefore = (src: string, at: number): string => src.slice(src.lastIndexOf('void main() {', at), at);

describe("the mounts' vertex shader (2026-12-22)", () => {
  it('declares the instanced point in the very main that reads it, whatever other mains the world shader has', () => {
    const v = new MountBuilder().material().vertexShader;
    expect(v.split('void main() {').length).toBe(WORLD_VERT.split('void main() {').length);
    for (const name of ['mountPosition', 'mountNormal']) {
      const declared = [...v.matchAll(new RegExp(`vec3 ${name}\\b`, 'g'))];
      expect(declared).toHaveLength(1);
      let read = 0;
      for (const m of v.matchAll(new RegExp(name, 'g'))) {
        if (m.index <= declared[0].index + 5) continue;
        read++;
        expect(mainBefore(v, m.index), `${name} read in a main that does not declare it`).toContain(`vec3 ${name}`);
      }
      expect(read).toBeGreaterThan(1);
    }
  });

  it('throws when the world shader is rewritten under it, rather than drawing nothing', () => {
    expect(() => instancedMountVert('void main() {\n  gl_Position = vec4(0.0);\n}')).toThrow(/mountKit/);
    expect(() => instancedMountVert(WORLD_VERT + WORLD_VERT)).toThrow(/mountKit/);
  });
});
