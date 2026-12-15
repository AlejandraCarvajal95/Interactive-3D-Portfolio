// Modos de revisión, con banderas en la URL:
//
//   ?debug    cámara libre (OrbitControls) y helpers de la luz del sol
//   ?stats    panel de FPS
//   ?webgpu   usa el renderizador WebGPU y los shaders escritos en TSL (si el
//             navegador no lo permite, la página sigue con WebGL y GLSL)
const params = new URLSearchParams(window.location.search)

export const IS_DEBUG = params.has('debug')
export const SHOW_STATS = params.has('stats')
export const WANTS_WEBGPU = params.has('webgpu')
