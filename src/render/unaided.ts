/**
 * Whether pictures are drawn by the processor, there being no graphics card for them (or none that will do): what is asked of it then is less. No Three.js here, for the worker of the deep asks as well.
 */
export function unaided(gl: WebGLRenderingContext | WebGL2RenderingContext): boolean {
  const names = gl.getExtension('WEBGL_debug_renderer_info');
  return /swiftshader|llvmpipe|softpipe|basic render|software/i.test(String(gl.getParameter(names ? names.UNMASKED_RENDERER_WEBGL : gl.RENDERER)));
}
