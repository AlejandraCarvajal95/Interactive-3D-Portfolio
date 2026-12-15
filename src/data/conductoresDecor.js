// Dónde va cada figura dentro de la ciudad de App Conductores (PLIS), con las
// medidas de la ciudad sin escalar. La puerta mira a +X: quien entra mira hacia
// -X, así que su izquierda es +Z y su derecha -Z. Las usan ConductoresDecor.jsx
// y Dome.jsx (para dibujarlas) y cityParts.js (para la física).
//
// Todo va dentro del domo: el auto al centro sobre su base y tres pedestales
// en semicírculo detrás, sobre el pasto.
import { CITY_PLATFORM_TOP as T, CITY_SCALE, CONDUCTORES_RADIUS } from '../constants.js'

export const PLATFORM_RADIUS = CONDUCTORES_RADIUS / CITY_SCALE
export const PAD_RADIUS = 4.6 // base del auto (el auto mide 8.6 de largo)
export const GROUND_TOP = T + 0.02 // el pasto, apenas sobre la plataforma

// Los tres pedestales, en semicírculo detrás del auto.
const PEDESTAL_RING = 7.8
const atAngle = (degrees) => {
  const a = (degrees * Math.PI) / 180
  return { x: Math.cos(a) * PEDESTAL_RING, z: Math.sin(a) * PEDESTAL_RING }
}

export const DECOR = {
  phone: { ...atAngle(140), label: 'App Móvil' }, // izquierda
  pin: { ...atAngle(180), label: 'Rutas & GPS' }, // centro
  wheel: { ...atAngle(220), label: 'Viajes Compartidos' }, // derecha
}

export const PEDESTAL_RADIUS = 1.3
export const PEDESTAL_HEIGHT = 0.8

// Piezas solo para la física (hidden: no se dibujan, ver MiniCityBase).
export const DECOR_COLLIDERS = ['phone', 'pin', 'wheel'].map((key) => ({
  id: `decor-${key}`,
  shape: 'cylinder',
  position: [DECOR[key].x, T + PEDESTAL_HEIGHT / 2, DECOR[key].z],
  rotation: [0, 0, 0],
  scale: [PEDESTAL_RADIUS, PEDESTAL_HEIGHT / 2, PEDESTAL_RADIUS],
  solid: true,
  hidden: true,
}))
