import { timeUniform } from './shaderTime.js'
import { WG } from './webgpu.js'

// Hojas que se mecen como algas bajo el agua (nivel 5 de la clase: mover los
// vértices con una onda). La parte de abajo del modelo queda quieta y el
// movimiento crece hacia arriba; cada copia del modelo se mece a destiempo
// porque la fase sale de su posición en el mundo.
//
//   minY / maxY  alto del modelo, en sus propias medidas
//   amplitude    cuánto se mueve la punta, como fracción del alto
//   speed        vueltas de la onda por segundo (en radianes)
//   time         uniform de tiempo propio (por defecto, el reloj general)
export function makeSway(material, { minY, maxY, amplitude = 0.07, speed = 1.3, time = timeUniform }) {
  const height = maxY - minY
  return WG
    ? createWithNodes(material, { minY, height, amp: height * amplitude, speed })
    : createWithGlsl(material, { minY, height, amp: height * amplitude, speed, time })
}

function createWithGlsl(material, { minY, height, amp, speed, time }) {
  material.onBeforeCompile = (shader) => {
    shader.uniforms.uTime = time
    shader.uniforms.uSwayMinY = { value: minY }
    shader.uniforms.uSwayHeight = { value: height }
    shader.uniforms.uSwayAmp = { value: amp }
    shader.uniforms.uSwaySpeed = { value: speed }
    shader.vertexShader = shader.vertexShader
      .replace(
        '#include <common>',
        '#include <common>\nuniform float uTime;\nuniform float uSwayMinY;\nuniform float uSwayHeight;\nuniform float uSwayAmp;\nuniform float uSwaySpeed;',
      )
      .replace(
        '#include <begin_vertex>',
        `#include <begin_vertex>
  {
    // 0 at the base, 1 at the tip; squared so the base barely moves
    float sw = clamp((position.y - uSwayMinY) / uSwayHeight, 0.0, 1.0);
    sw = sw * sw;
    vec3 origin = (modelMatrix * vec4(0.0, 0.0, 0.0, 1.0)).xyz;
    float phase = origin.x * 0.6 + origin.z * 0.45;
    transformed.x += sin(uTime * uSwaySpeed + phase + position.y * 1.5) * uSwayAmp * sw;
    transformed.z += cos(uTime * uSwaySpeed * 0.8 + phase) * uSwayAmp * 0.6 * sw;
  }`,
      )
  }
  material.customProgramCacheKey = () => 'sway-v1'
  return material
}

const COPIED = [
  'color',
  'roughness',
  'metalness',
  'map',
  'flatShading',
  'side',
  'alphaTest',
  'transparent',
  'opacity',
  'emissive',
  'emissiveIntensity',
  'emissiveMap',
  'envMapIntensity',
]

function createWithNodes(material, { minY, height, amp, speed }) {
  const { positionLocal, modelWorldMatrix, time, sin, cos, clamp, vec3, vec4 } = WG.TSL
  const node = new WG.THREE.MeshStandardNodeMaterial()
  COPIED.forEach((key) => {
    const value = material[key]
    if (value === undefined || value === null) return
    if (value.isColor) node[key].copy(value)
    else node[key] = value
  })
  const sw = clamp(positionLocal.y.sub(minY).div(height), 0, 1)
  const weight = sw.mul(sw)
  const origin = modelWorldMatrix.mul(vec4(0, 0, 0, 1)).xyz
  const phase = origin.x.mul(0.6).add(origin.z.mul(0.45))
  const dx = sin(time.mul(speed).add(phase).add(positionLocal.y.mul(1.5))).mul(amp).mul(weight)
  const dz = cos(time.mul(speed * 0.8).add(phase)).mul(amp * 0.6).mul(weight)
  node.positionNode = positionLocal.add(vec3(dx, 0, dz))
  return node
}
