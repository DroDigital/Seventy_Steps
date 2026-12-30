// A WebGL2 that does nothing: every call answers at once, as if all went well. What is left is the page's own work. It keeps, by the
// text of its shaders, each program linked, and when (window.nullgl).
(() => {
  const proto = WebGL2RenderingContext.prototype;
  const was = HTMLCanvasElement.prototype.getContext;
  const probe = was.call(document.createElement('canvas'), 'webgl2');
  const known = new Map();
  const ASK = 'VERSION SHADING_LANGUAGE_VERSION VENDOR RENDERER MAX_TEXTURE_SIZE MAX_CUBE_MAP_TEXTURE_SIZE MAX_TEXTURE_IMAGE_UNITS MAX_VERTEX_TEXTURE_IMAGE_UNITS MAX_COMBINED_TEXTURE_IMAGE_UNITS MAX_VERTEX_ATTRIBS MAX_VERTEX_UNIFORM_VECTORS MAX_FRAGMENT_UNIFORM_VECTORS MAX_VARYING_VECTORS MAX_VIEWPORT_DIMS MAX_RENDERBUFFER_SIZE MAX_SAMPLES MAX_DRAW_BUFFERS MAX_COLOR_ATTACHMENTS MAX_ARRAY_TEXTURE_LAYERS MAX_3D_TEXTURE_SIZE MAX_UNIFORM_BUFFER_BINDINGS MAX_UNIFORM_BLOCK_SIZE MAX_ELEMENTS_INDICES MAX_ELEMENTS_VERTICES ALIASED_LINE_WIDTH_RANGE ALIASED_POINT_SIZE_RANGE SCISSOR_BOX VIEWPORT IMPLEMENTATION_COLOR_READ_FORMAT IMPLEMENTATION_COLOR_READ_TYPE UNPACK_ALIGNMENT MAX_VERTEX_UNIFORM_COMPONENTS MAX_FRAGMENT_UNIFORM_COMPONENTS MAX_VARYING_COMPONENTS DEPTH_BITS STENCIL_BITS'.split(' ');
  for (const k of ASK) known.set(proto[k], probe.getParameter(proto[k]));
  const exts = new Map((probe.getSupportedExtensions() ?? []).map((n) => [n, probe.getExtension(n)]));
  const stat = (globalThis.nullgl = { programs: [], calls: 0, marks: [], t0: performance.now() });
  const hash = (s) => { let h = 2166136261; for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619); return (h >>> 0).toString(36); };
  const special = {
    getParameter: (p) => (known.has(p) ? known.get(p) : 0),
    getExtension: (n) => (n === 'KHR_parallel_shader_compile' ? { COMPLETION_STATUS_KHR: 0x91b1 } : ext(n)),
    getSupportedExtensions: () => [...exts.keys()],
    getContextAttributes: () => ({ alpha: true, depth: true, stencil: false, antialias: false, premultipliedAlpha: true, preserveDrawingBuffer: false, powerPreference: 'default' }),
    getShaderPrecisionFormat: () => ({ rangeMin: 127, rangeMax: 127, precision: 23 }),
    createShader: (type) => ({ type, src: '' }),
    shaderSource: (s, src) => void (s.src = src),
    getShaderSource: (s) => s.src,
    createProgram: () => ({ shaders: [] }),
    attachShader: (p, s) => void p.shaders.push(s),
    linkProgram: (p) => { const [v, f] = p.shaders; const name = (f?.src.match(/#define SHADER_NAME (\S+)/) ?? [])[1] ?? ''; stat.programs.push({ at: Math.round(performance.now()), key: `${hash(v?.src ?? '')}.${hash(f?.src ?? '')}`, name, v: v?.src.length, f: f?.src.length, defs: [...(f?.src.slice(0, 4000).matchAll(/#define ([A-Z][A-Z0-9_]+)(?=\s*\n|\s+\S+\s*\n)/g) ?? [])].map((m) => m[1]).filter((d) => !/^(SHADER_|USE_|GLSL|STANDARD_|varying|HIGH_|LN2|PI|RECIP|EPS)/.test(d)).join(' '), text: globalThis.nullglKeep ? [v?.src, f?.src] : undefined, stack: globalThis.nullglStacks ? new Error().stack : undefined }); },
    getShaderParameter: () => true,
    getProgramParameter: (p, w) => (w === proto.ACTIVE_UNIFORMS || w === proto.ACTIVE_ATTRIBUTES || w === proto.ACTIVE_UNIFORM_BLOCKS || w === proto.ATTACHED_SHADERS ? 0 : true),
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
    getBufferSubData: () => undefined,
    readPixels: () => undefined,
  };
  function ext(n) {
    const e = exts.get(n);
    if (!e) return null;
    const o = {};
    for (const k in e) o[k] = typeof e[k] === 'function' ? () => undefined : e[k];
    return o;
  }
  const names = new Set();
  for (let p = proto; p && p !== Object.prototype; p = Object.getPrototypeOf(p)) for (const n of Object.getOwnPropertyNames(p)) { const d = Object.getOwnPropertyDescriptor(p, n); if (typeof d.value === 'function' && n !== 'constructor') names.add(n); }
  HTMLCanvasElement.prototype.getContext = function (kind, ...a) {
    if (kind !== 'webgl2' || globalThis.realgl) return was.call(this, kind, ...a);
    if (this.nullgl) return this.nullgl;
    const gl = Object.create(proto);
    const put = (n, value) => Object.defineProperty(gl, n, { value, writable: true, configurable: true });
    for (const n of names) put(n, special[n] ?? (/^create/.test(n) || n === 'fenceSync' ? () => ({}) : () => undefined));
    put('canvas', this);
    for (let p = proto; p && p !== Object.prototype; p = Object.getPrototypeOf(p)) for (const n of Object.getOwnPropertyNames(p)) if (Object.getOwnPropertyDescriptor(p, n).get && !Object.hasOwn(gl, n)) put(n, n.endsWith('ColorSpace') ? 'srgb' : 0);
    delete gl.drawingBufferWidth;
    delete gl.drawingBufferHeight;
    Object.defineProperty(gl, 'drawingBufferWidth', { get: () => this.width });
    Object.defineProperty(gl, 'drawingBufferHeight', { get: () => this.height });
    return (this.nullgl = gl);
  };
})();
