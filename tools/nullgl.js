/**
 * A WebGL 2 that does nothing (2026-12-28; docs/TITLE.md): every call answers at once, as if all had gone well. What is left is the page's own work,
 * and which programs it asks for: tools/programs.mjs puts it in a page before anything else runs there. `realgl` set on the window lets a context
 * through to the real one.
 */
(() => {
  const proto = WebGL2RenderingContext.prototype;
  const was = HTMLCanvasElement.prototype.getContext;
  const probe = was.call(document.createElement('canvas'), 'webgl2');
  const ASKED = 'VERSION SHADING_LANGUAGE_VERSION VENDOR RENDERER MAX_TEXTURE_SIZE MAX_CUBE_MAP_TEXTURE_SIZE MAX_TEXTURE_IMAGE_UNITS MAX_VERTEX_TEXTURE_IMAGE_UNITS MAX_COMBINED_TEXTURE_IMAGE_UNITS MAX_VERTEX_ATTRIBS MAX_VERTEX_UNIFORM_VECTORS MAX_FRAGMENT_UNIFORM_VECTORS MAX_VARYING_VECTORS MAX_VIEWPORT_DIMS MAX_RENDERBUFFER_SIZE MAX_SAMPLES MAX_DRAW_BUFFERS MAX_COLOR_ATTACHMENTS MAX_ARRAY_TEXTURE_LAYERS MAX_3D_TEXTURE_SIZE MAX_UNIFORM_BUFFER_BINDINGS MAX_UNIFORM_BLOCK_SIZE MAX_ELEMENTS_INDICES MAX_ELEMENTS_VERTICES ALIASED_LINE_WIDTH_RANGE ALIASED_POINT_SIZE_RANGE SCISSOR_BOX VIEWPORT IMPLEMENTATION_COLOR_READ_FORMAT IMPLEMENTATION_COLOR_READ_TYPE UNPACK_ALIGNMENT MAX_VERTEX_UNIFORM_COMPONENTS MAX_FRAGMENT_UNIFORM_COMPONENTS MAX_VARYING_COMPONENTS DEPTH_BITS STENCIL_BITS'.split(' ');
  const known = new Map(ASKED.map((k) => [proto[k], probe.getParameter(proto[k])]));
  const extensions = new Map((probe.getSupportedExtensions() ?? []).map((n) => [n, probe.getExtension(n)]));
  const extension = (name) => {
    const real = extensions.get(name);
    if (!real) return null;
    const out = {};
    for (const k in real) out[k] = typeof real[k] === 'function' ? () => undefined : real[k];
    return out;
  };
  const NONE = new Set([proto.ACTIVE_UNIFORMS, proto.ACTIVE_ATTRIBUTES, proto.ACTIVE_UNIFORM_BLOCKS, proto.ATTACHED_SHADERS]);
  const answers = {
    getParameter: (p) => (known.has(p) ? known.get(p) : 0),
    getExtension: (n) => (n === 'KHR_parallel_shader_compile' ? { COMPLETION_STATUS_KHR: 0x91b1 } : extension(n)),
    getSupportedExtensions: () => [...extensions.keys()],
    getContextAttributes: () => ({ alpha: true, depth: true, stencil: false, antialias: false, premultipliedAlpha: true, preserveDrawingBuffer: false, powerPreference: 'default' }),
    getShaderPrecisionFormat: () => ({ rangeMin: 127, rangeMax: 127, precision: 23 }),
    createShader: (type) => ({ type, src: '' }),
    shaderSource: (s, src) => void (s.src = src),
    getShaderSource: (s) => s.src,
    getShaderParameter: () => true,
    getProgramParameter: (p, what) => (NONE.has(what) ? 0 : true),
    getShaderInfoLog: () => '',
    getProgramInfoLog: () => '',
    getUniformLocation: () => null,
    getAttribLocation: () => -1,
    getActiveUniform: () => null,
    getActiveAttrib: () => null,
    getError: () => 0,
    isContextLost: () => false,
    checkFramebufferStatus: () => proto.FRAMEBUFFER_COMPLETE,
    clientWaitSync: () => proto.ALREADY_SIGNALED,
    getSyncParameter: () => proto.SIGNALED,
    getUniformBlockIndex: () => 0,
  };
  const calls = new Set();
  for (let p = proto; p && p !== Object.prototype; p = Object.getPrototypeOf(p)) {
    for (const n of Object.getOwnPropertyNames(p)) if (n !== 'constructor' && typeof Object.getOwnPropertyDescriptor(p, n).value === 'function') calls.add(n);
  }
  const makes = (n) => /^create/.test(n) || n === 'fenceSync';
  HTMLCanvasElement.prototype.getContext = function (kind, ...more) {
    if (kind !== 'webgl2' || window.realgl) return was.call(this, kind, ...more);
    if (this.nullgl) return this.nullgl;
    const gl = Object.create(proto);
    const put = (n, value) => Object.defineProperty(gl, n, { value, writable: true, configurable: true });
    for (const n of calls) put(n, answers[n] ?? (makes(n) ? () => ({}) : () => undefined));
    put('canvas', this);
    for (const n of ['drawingBufferColorSpace', 'unpackColorSpace']) put(n, 'srgb');
    Object.defineProperty(gl, 'drawingBufferWidth', { get: () => this.width });
    Object.defineProperty(gl, 'drawingBufferHeight', { get: () => this.height });
    return (this.nullgl = gl);
  };
})();
