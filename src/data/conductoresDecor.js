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

// Plaza (Plaza.jsx): terraza, agua del borde, baranda, escalones y arcos.
const DOME_RADIUS = PLATFORM_RADIUS - 0.2
export const PLAZA = {
  floor: DOME_RADIUS - 2.2, // radio de la terraza blanca
  rail: DOME_RADIUS - 0.6, // la baranda, al borde del agua
  railHeight: 1.1,
  railGap: 0.35, // media abertura de la baranda frente a la entrada (radianes)
  steps: [
    [PAD_RADIUS + 1.4, 0.14],
    [PAD_RADIUS + 0.7, 0.27],
  ], // [radio, alto] de los escalones alrededor de la base del auto
  archX: -10.8, // los arcos, detrás de los pedestales
  arches: [7, -7],
  archRadius: 4,
}

// Jardineras curvas a los lados (ángulos en radianes; 90° = izquierda de quien
// entra) y las plantas que van encima.
const deg = (d) => (d * Math.PI) / 180
export const PLANTERS = {
  inner: 9.4,
  outer: 12.4,
  height: 0.5,
  arcs: [
    [deg(55), deg(125)],
    [deg(235), deg(305)],
  ],
  plants: [
    { kind: 'tropical', angle: deg(70), r: 11, height: 3.6, turn: 0.4 },
    { kind: 'fern', angle: deg(88), r: 10.4, height: 1.3, turn: 1.2 },
    { kind: 'tropical', angle: deg(108), r: 11.3, height: 2.8, turn: 2.1 },
    { kind: 'fern', angle: deg(120), r: 10.2, height: 1.1, turn: 0.2 },
    { kind: 'tropical', angle: deg(250), r: 11.2, height: 3.2, turn: 1.6 },
    { kind: 'fern', angle: deg(268), r: 10.4, height: 1.2, turn: 2.6 },
    { kind: 'tropical', angle: deg(290), r: 11, height: 3.8, turn: 0.9 },
    { kind: 'fern', angle: deg(240), r: 10.3, height: 1.0, turn: 1.9 },
  ],
}

export const PEDESTAL_RADIUS = 1.3
export const PEDESTAL_HEIGHT = 0.8

// Piezas solo para la física (hidden: no se dibujan, ver MiniCityBase).
const PEDESTAL_COLLIDERS = ['phone', 'pin', 'wheel'].map((key) => ({
  id: `decor-${key}`,
  shape: 'cylinder',
  position: [DECOR[key].x, T + PEDESTAL_HEIGHT / 2, DECOR[key].z],
  rotation: [0, 0, 0],
  scale: [PEDESTAL_RADIUS, PEDESTAL_HEIGHT / 2, PEDESTAL_RADIUS],
  solid: true,
  hidden: true,
}))

// Jardineras: un cilindro sólido por planta grande, para no atravesarlas.
const PLANTER_COLLIDERS = PLANTERS.plants
  .filter((p) => p.kind === 'tropical')
  .map((p, i) => ({
    id: `planter-${i}`,
    shape: 'cylinder',
    position: [Math.cos(p.angle) * p.r, T + 0.5, Math.sin(p.angle) * p.r],
    rotation: [0, 0, 0],
    scale: [1.2, 0.5, 1.2],
    solid: true,
    hidden: true,
  }))

export const DECOR_COLLIDERS = [...PEDESTAL_COLLIDERS, ...PLANTER_COLLIDERS]
