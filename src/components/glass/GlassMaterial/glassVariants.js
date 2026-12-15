import { AdditiveBlending, MeshPhysicalMaterial } from 'three'
import { readCssVar } from '../../../utils/cssVar.js'

export const VARIANTS = {
  panel: {
    transmission: 0.95,
    roughness: 0.1,
    thickness: 1.5,
    ior: 1.5,
    iridescence: 1,
    iridescenceIOR: 1.3,
    iridescenceThicknessMinimum: 100,
    iridescenceThicknessMaximum: 500,
    clearcoat: 1,
    clearcoatRoughness: 0.05,
    envMapIntensity: 2,
  },
  bubble: {
    // Mezcla aditiva con color negro: no tiene relleno, solo suma el brillo de
    // los reflejos y la iridiscencia, como el borde de una burbuja.
    color: '#000000',
    transparent: true,
    blending: AdditiveBlending,
    depthWrite: false,
    roughness: 0,
    iridescence: 1,
    iridescenceIOR: 1.4,
    iridescenceThicknessMinimum: 150,
    iridescenceThicknessMaximum: 450,
    clearcoat: 1,
    envMapIntensity: 3,
  },
}

// El mismo vidrio como objeto, para compartirlo entre muchas mallas (las
// burbujas usan uno solo para todas).
export function makeGlass(variant = 'panel') {
  return new MeshPhysicalMaterial({
    color: readCssVar('--glass-color'),
    attenuationColor: readCssVar('--glass-attenuation'),
    attenuationDistance: 4,
    ...VARIANTS[variant],
  })
}

