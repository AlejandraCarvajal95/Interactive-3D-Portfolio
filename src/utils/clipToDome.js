import { Vector3 } from 'three'
import { CITY_PLATFORM_TOP, CITY_SCALE } from '../constants.js'
import { PLATFORM_RADIUS } from '../data/conductoresDecor.js'
import { PROJECT_BY_ID } from '../data/projects.js'

// Recorta un material a la forma del domo de un proyecto: lo que quede fuera
// del vidrio no se dibuja (los bordes del estacionamiento, las puntas de los
// arcos...). El domo es media elipse: radio R y alto R * HEIGHT_SCALE.
const RADIUS = (PLATFORM_RADIUS - 0.2 - 0.1) * CITY_SCALE // un poco por dentro del vidrio
const HEIGHT_SCALE = 0.78 // el mismo de Dome.jsx

export function clipToDome(material, projectId) {
  const [x, y, z] = PROJECT_BY_ID[projectId].position
  const center = new Vector3(x, y + CITY_PLATFORM_TOP * CITY_SCALE, z)
  const previous = material.onBeforeCompile
  material.onBeforeCompile = (shader, renderer) => {
    previous?.call(material, shader, renderer)
    shader.uniforms.uDomeC = { value: center }
    shader.uniforms.uDomeR = { value: RADIUS }
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vDomeP;')
      .replace(
        '#include <project_vertex>',
        '#include <project_vertex>\nvDomeP = (modelMatrix * vec4(transformed, 1.0)).xyz;',
      )
    shader.fragmentShader = shader.fragmentShader
      .replace(
        '#include <common>',
        '#include <common>\nvarying vec3 vDomeP;\nuniform vec3 uDomeC;\nuniform float uDomeR;',
      )
      .replace(
        '#include <clipping_planes_fragment>',
        `#include <clipping_planes_fragment>
        vec3 domeD = vDomeP - uDomeC;
        domeD.y = max(domeD.y, 0.0) / ${HEIGHT_SCALE.toFixed(2)};
        if (dot(domeD, domeD) > uDomeR * uDomeR) discard;`,
      )
  }
  const key = material.customProgramCacheKey?.bind(material)
  material.customProgramCacheKey = () => `${key ? key() : ''}dome-${projectId}`
  material.needsUpdate = true
  return material
}
