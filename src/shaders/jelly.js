import { Color } from 'three'
import { timeUniform } from './shaderTime.js'
import { WG } from './webgpu.js'

// Gelatina estilo Frutiger Aero sobre un material físico translúcido: un borde
// que brilla donde la superficie se ve de lado (fresnel), tres escalones de luz
// como en los íconos y un latido suave. Usa el producto punto de la clase (jefe
// final: dot entre la normal y la luz).
//
// Con WebGPU el material se queda como está (sin el borde): el shader está
// escrito en GLSL y esta versión no tiene traducción a TSL.
export function makeJelly(material, { rim }) {
  if (WG) return material
  material.onBeforeCompile = (shader) => {
    shader.uniforms.uTime = timeUniform
    shader.uniforms.uRim = { value: new Color(rim) }
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', '#include <common>\nuniform float uTime;\nuniform vec3 uRim;')
      .replace(
        '#include <emissivemap_fragment>',
        `#include <emissivemap_fragment>
  {
    vec3 n = normalize(normal);
    // 0 when the surface faces the camera, 1 at the silhouette
    float fres = pow(1.0 - saturate(dot(n, normalize(vViewPosition))), 2.2);
    // light cut into three steps, like an icon
    float lit = max(dot(n, normalize(vec3(0.35, 0.8, 0.5))), 0.0);
    float steps = floor(lit * 3.0) / 3.0;
    float pulse = 0.85 + 0.15 * sin(uTime * 1.6);
    totalEmissiveRadiance += uRim * (fres * 1.4 + steps * 0.22) * pulse;
    // see-through in the middle, solid at the edges
    diffuseColor.a = mix(diffuseColor.a, 1.0, fres);
  }`,
      )
  }
  material.customProgramCacheKey = () => 'jelly-v1'
  return material
}
