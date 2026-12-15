// Carga de three/webgpu y three/tsl, solo cuando la URL trae ?webgpu. Son
// módulos grandes, así que no entran en la carga normal de la página.
//
// WG queda en null si no se pidió WebGPU o si el navegador no lo tiene; en ese
// caso todo sigue con WebGL y los shaders GLSL. Quien necesite una u otra
// versión pregunta `WG`: { THREE, TSL } cuando WebGPU está activo.
export let WG = null

export async function loadWebGPU() {
  if (!navigator.gpu) {
    console.warn('[webgpu] Este navegador no tiene WebGPU: se sigue con WebGL.')
    return
  }
  try {
    const [THREE, TSL] = await Promise.all([import('three/webgpu'), import('three/tsl')])
    WG = { THREE, TSL }
  } catch (error) {
    console.warn('[webgpu] No se pudo cargar WebGPU: se sigue con WebGL.', error)
  }
}
