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

// Gel brillante estilo ícono de los 2000 (como los muñequitos del Messenger):
// verde lima claro arriba y al centro, verde profundo hacia los bordes y abajo,
// un brillo blanco marcado arriba a la izquierda y una luz interior suave.
// Opaco: el "vidrio" lo hacen el degradado y el brillo, no la transparencia.
// `box` es la caja de la geometría (Box3): el degradado se calcula con la
// posición dentro de la pieza, porque el frente del pin es casi plano. `up` es
// el eje que apunta hacia arriba en la geometría ('y', 'z' o '-z').
export function makeGel(material, { light, deep, glow, box, up = 'y', bar = false }) {
  const center = box.getCenter(box.min.clone())
  const half = box.getSize(box.min.clone()).multiplyScalar(0.5)
  if (WG) return gelWithNodes(material, { light, deep, glow, center, half, up, bar })
  material.onBeforeCompile = (shader) => {
    shader.uniforms.uGelLight = { value: new Color(light) }
    shader.uniforms.uGelDeep = { value: new Color(deep) }
    shader.uniforms.uGelGlow = { value: new Color(glow) }
    shader.uniforms.uGelCenter = { value: center }
    shader.uniforms.uGelHalf = { value: half }
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vGelP;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvGelP = position;')
    shader.fragmentShader = shader.fragmentShader
      .replace(
        '#include <common>',
        '#include <common>\nuniform vec3 uGelLight;\nuniform vec3 uGelDeep;\nuniform vec3 uGelGlow;\nuniform vec3 uGelCenter;\nuniform vec3 uGelHalf;\nvarying vec3 vGelP;',
      )
      .replace(
        '#include <emissivemap_fragment>',
        `#include <emissivemap_fragment>
  {
    vec3 p3 = (vGelP - uGelCenter) / uGelHalf; // -1..1 dentro de la pieza
    vec2 q = vec2(p3.x, ${up.startsWith('-') ? '-' : ''}p3.${up.replace('-', '')}); // (horizontal, vertical)
    vec3 n = normalize(normal);
    float facing = saturate(dot(n, normalize(vViewPosition)));
    // claro arriba y al centro; profundo hacia los lados, abajo y en el canto
    float lightness = (1.0 - smoothstep(0.2, 1.0, abs(q.x))) * smoothstep(-1.0, 0.7, q.y);
    lightness *= mix(0.55, 1.0, facing);
    ${bar ? `// barrita: degradado solo de arriba a abajo (sin oscurecer las puntas)
    lightness = smoothstep(-0.9, 0.95, q.y) * mix(0.75, 1.0, facing);` : ''}
    vec3 gel = mix(uGelDeep, uGelLight, lightness);
    // el color sale sobre todo del gel (luz propia) y poco de la luz de la
    // escena: así no se lava y queda verde intenso, como el ícono
    diffuseColor.rgb = gel * 0.3;
    totalEmissiveRadiance += gel * 0.7 + uGelGlow * 0.12 * lightness;
    // brillo blanco arriba a la izquierda
    float spot = 1.0 - smoothstep(0.0, 0.4, length((q - vec2(-0.3, 0.5)) * vec2(1.0, 1.5)));
    ${bar ? `// barrita: franja de brillo a lo largo de la mitad de arriba, como un botón
    spot = smoothstep(0.25, 0.45, q.y) * (1.0 - smoothstep(0.7, 0.9, q.y)) * (1.0 - smoothstep(0.75, 0.95, abs(q.x)));
    spot *= 0.35;` : ''}
    totalEmissiveRadiance += vec3(1.0) * spot * 0.9 * facing;
  }`,
      )
  }
  material.customProgramCacheKey = () => `gel-v6${up}${bar ? 'bar' : ''}`
  return material
}

// La misma gelatina escrita en TSL, para ?webgpu: mismas cuentas que el GLSL.
function gelWithNodes(material, { light, deep, glow, center, half, up, bar }) {
  const { positionLocal, normalView, positionViewDirection, vec2, vec3, color, abs, length, saturate, dot, smoothstep, mix } =
    WG.TSL
  const node = new WG.THREE.MeshPhysicalNodeMaterial()
  ;['roughness', 'metalness', 'envMapIntensity', 'clearcoat', 'clearcoatRoughness', 'side'].forEach((key) => {
    if (material[key] !== undefined) node[key] = material[key]
  })
  const p3 = positionLocal.sub(vec3(center.x, center.y, center.z)).div(vec3(half.x, half.y, half.z))
  const vertical = up === 'y' ? p3.y : up === 'z' ? p3.z : p3.z.negate()
  const q = vec2(p3.x, vertical)
  const facing = saturate(dot(normalView, positionViewDirection))
  let lightness = smoothstep(0.2, 1.0, abs(q.x)).oneMinus().mul(smoothstep(-1.0, 0.7, q.y)).mul(mix(0.55, 1.0, facing))
  if (bar) lightness = smoothstep(-0.9, 0.95, q.y).mul(mix(0.75, 1.0, facing))
  const gel = mix(color(new Color(deep)), color(new Color(light)), lightness)
  let spot = smoothstep(0.0, 0.4, length(q.sub(vec2(-0.3, 0.5)).mul(vec2(1.0, 1.5)))).oneMinus()
  if (bar) {
    spot = smoothstep(0.25, 0.45, q.y)
      .mul(smoothstep(0.7, 0.9, q.y).oneMinus())
      .mul(smoothstep(0.75, 0.95, abs(q.x)).oneMinus())
      .mul(0.35)
  }
  node.colorNode = gel.mul(0.3)
  node.emissiveNode = gel.mul(0.7).add(color(new Color(glow)).mul(lightness.mul(0.12))).add(spot.mul(facing).mul(0.9))
  return node
}
