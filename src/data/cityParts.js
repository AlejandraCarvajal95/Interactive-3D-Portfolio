// Piezas de una mini-ciudad, con las medidas de index2.html (plataforma de
// radio 10). Todo son primitivas: la base de cada una mide 2 (el cilindro tiene
// radio 1 y alto 2), así que la escala es la mitad de la medida que se quiere.
// La ciudad entera se reduce con CITY_SCALE al colocarla.
//
// color: 'platform' | 'building' | 'accent' | 'orb' | 'red' | 'yellow' | 'green'
// (ver MiniCityBase.css)
// solid: true = el visitante choca con la pieza (ver CityColliders).
import { CITY_PLATFORM_TOP as PLATFORM_TOP } from '../constants.js'

const ZERO = [0, 0, 0]

// [ancho, alto, fondo, x, z]
const BUILDINGS = [
  [2.0, 8, 2.0, 2, -1],
  [1.5, 12, 1.5, -2, 1],
  [1.8, 6.5, 1.8, 4.5, 3],
  [1.2, 9.5, 1.2, -4, -2.5],
  [2.2, 5, 1.5, 1, 4],
  [1.0, 7, 1.0, -5, 2.5],
  [1.3, 11, 1.3, 3.5, -3.5],
]

// [radio, x, z]
const DOMES = [
  [1.8, -3, -5.5],
  [1.4, 5, 0],
]

// [x, z]. La altura sube de a 1.5 en grupos de tres.
const PILLARS = [
  [0, -6.5],
  [5.5, -5],
  [-5, 5.5],
  [0, 6],
  [6, 2],
]

const buildings = BUILDINGS.map(([w, h, d, x, z], i) => ({
  id: `building-${i}`,
  shape: 'box',
  color: 'building',
  position: [x, PLATFORM_TOP + h / 2, z],
  rotation: ZERO,
  scale: [w / 2, h / 2, d / 2],
  solid: true,
}))

// Antena sobre los edificios altos (9 o más).
const antennas = BUILDINGS.filter(([, h]) => h >= 9).map(([, h, , x, z], i) => ({
  id: `antenna-${i}`,
  shape: 'cylinder',
  color: 'accent',
  position: [x, PLATFORM_TOP + h + 1, z],
  rotation: ZERO,
  scale: [0.06, 1, 0.06],
}))

const domes = DOMES.map(([r, x, z], i) => ({
  id: `dome-${i}`,
  shape: 'sphere',
  color: 'accent',
  position: [x, PLATFORM_TOP, z],
  rotation: ZERO,
  scale: [r, r, r],
  solid: true,
}))

const pillars = PILLARS.flatMap(([x, z], i) => {
  const height = 3 + (i % 3) * 1.5
  return [
    {
      id: `pillar-${i}`,
      shape: 'cylinder',
      color: 'accent',
      position: [x, PLATFORM_TOP + height / 2, z],
      rotation: ZERO,
      scale: [0.1, height / 2, 0.1],
      solid: true,
    },
    {
      id: `orb-${i}`,
      shape: 'sphere',
      color: 'orb',
      position: [x, PLATFORM_TOP + height + 0.2, z],
      rotation: ZERO,
      scale: [0.18, 0.18, 0.18],
    },
  ]
})

export const CITY_PARTS = [
  // Plataforma: cilindro plano de radio 10 y 0.3 de alto
  {
    id: 'platform',
    shape: 'cylinder',
    color: 'platform',
    position: [0, PLATFORM_TOP / 2, 0],
    rotation: ZERO,
    scale: [10, PLATFORM_TOP / 2, 10],
  },
  ...buildings,
  ...antennas,
  ...domes,
  ...pillars,
  // Torre central: base, columna y esfera arriba
  {
    id: 'landmark-base',
    shape: 'cylinder',
    color: 'platform',
    position: [0, PLATFORM_TOP + 0.25, 0],
    rotation: ZERO,
    scale: [1.2, 0.25, 1.2],
    solid: true,
  },
  {
    id: 'landmark-column',
    shape: 'cylinder',
    color: 'accent',
    position: [0, PLATFORM_TOP + 0.5 + 1.5, 0],
    rotation: ZERO,
    scale: [0.5, 1.5, 0.5],
    solid: true,
  },
  {
    id: 'landmark-top',
    shape: 'sphere',
    color: 'accent',
    position: [0, PLATFORM_TOP + 0.5 + 3 + 0.6, 0],
    rotation: ZERO,
    scale: [0.6, 0.6, 0.6],
  },
]

// Lo propio de cada ciudad, encima de la base compartida. `skip` quita piezas de
// la base (por id) y `parts` agrega las nuevas. Las medidas son las de la ciudad
// de la izquierda, cuya entrada queda hacia +X.
const T = PLATFORM_TOP

// App Conductores: un pin de mapa como torre central, monedas de la billetera,
// un teléfono, dos faroles en la entrada y el lugar donde va estacionado el auto.
const coins = (id, [x, z], radius, count) =>
  Array.from({ length: count }, (_, i) => ({
    id: `${id}-${i}`,
    shape: 'cylinder',
    color: i % 2 ? 'platform' : 'accent',
    position: [x, T + 0.15 + i * 0.3, z],
    rotation: ZERO,
    scale: [radius, 0.15, radius],
    solid: true,
  }))

const lamp = (id, [x, z]) => [
  {
    id: `${id}-pole`,
    shape: 'cylinder',
    color: 'building',
    position: [x, T + 1.2, z],
    rotation: ZERO,
    scale: [0.07, 1.2, 0.07],
  },
  {
    id: `${id}-bulb`,
    shape: 'sphere',
    color: 'orb',
    position: [x, T + 2.5, z],
    rotation: ZERO,
    scale: [0.24, 0.24, 0.24],
  },
]

const PIN_HEAD_Y = 13 // sobre los edificios, para que se vea desde lejos

const CONDUCTORES = {
  // La torre central y la cúpula que taparía la entrada.
  skip: ['landmark-base', 'landmark-column', 'landmark-top', 'dome-1'],
  parts: [
    // Pin de mapa: base, columna, cabeza redonda, punta (cono al revés) y un
    // punto blanco hacia la entrada.
    {
      id: 'pin-base',
      shape: 'cylinder',
      color: 'platform',
      position: [0, T + 0.25, 0],
      rotation: ZERO,
      scale: [1.4, 0.25, 1.4],
      solid: true,
    },
    {
      id: 'pin-column',
      shape: 'cylinder',
      color: 'accent',
      position: [0, 5.85, 0],
      rotation: ZERO,
      scale: [0.22, 5.05, 0.22],
      solid: true,
    },
    {
      id: 'pin-head',
      shape: 'sphere',
      color: 'accent',
      position: [0, PIN_HEAD_Y, 0],
      rotation: ZERO,
      scale: [1.3, 1.3, 1.3],
    },
    {
      id: 'pin-tip',
      shape: 'cone',
      color: 'accent',
      position: [0, PIN_HEAD_Y - 0.9, 0],
      rotation: [Math.PI, 0, 0],
      scale: [1.2, 1.2, 1.2],
    },
    {
      id: 'pin-dot',
      shape: 'sphere',
      color: 'orb',
      position: [0.8, PIN_HEAD_Y, 0],
      rotation: ZERO,
      scale: [0.55, 0.55, 0.55],
    },
    // Billetera: dos pilas de monedas de distinto tamaño.
    ...coins('coins-a', [7, -3], 0.8, 5),
    ...coins('coins-b', [7.8, -4.6], 0.55, 3),
    // Teléfono: cuerpo oscuro y pantalla de acento, de cara a la entrada.
    {
      id: 'phone-body',
      shape: 'box',
      color: 'platform',
      position: [-7, T + 1.7, 0.5],
      rotation: ZERO,
      scale: [0.15, 1.7, 0.8],
      solid: true,
    },
    {
      id: 'phone-screen',
      shape: 'box',
      color: 'accent',
      position: [-6.84, T + 1.7, 0.5],
      rotation: ZERO,
      scale: [0.02, 1.5, 0.65],
    },
    // Faroles a los lados de la entrada.
    ...lamp('lamp-a', [8.6, 2.5]),
    ...lamp('lamp-b', [8.6, -2.5]),
    // Estacionamiento del auto: una marca de acento con un fondo oscuro encima.
    {
      id: 'parking-line',
      shape: 'box',
      color: 'accent',
      position: [5.6, T + 0.02, 0.4],
      rotation: ZERO,
      scale: [2, 0.02, 1.15],
    },
    {
      id: 'parking-floor',
      shape: 'box',
      color: 'platform',
      position: [5.6, T + 0.04, 0.4],
      rotation: ZERO,
      scale: [1.9, 0.02, 1.05],
    },
  ],
}

// Collections Voice Agent (a la derecha: su entrada queda hacia -X): un micrófono
// como torre central, un edificio de banco, burbujas de voz y dos faroles.
const bubble = (id, x, y, z, radius) => ({
  id,
  shape: 'sphere',
  color: 'orb',
  position: [x, y, z],
  rotation: ZERO,
  scale: [radius, radius, radius],
})

const VOICE_AGENT = {
  // La torre central y lo que estorba al banco (un edificio, su antena y un pilar).
  skip: [
    'landmark-base',
    'landmark-column',
    'landmark-top',
    'building-6',
    'antenna-2',
    'pillar-1',
    'orb-1',
  ],
  parts: [
    // Micrófono: base, pie, cuerpo con una banda y cabeza redonda.
    {
      id: 'mic-base',
      shape: 'cylinder',
      color: 'platform',
      position: [0, T + 0.25, 0],
      rotation: ZERO,
      scale: [1.4, 0.25, 1.4],
      solid: true,
    },
    {
      id: 'mic-stand',
      shape: 'cylinder',
      color: 'building',
      position: [0, 5.1, 0],
      rotation: ZERO,
      scale: [0.2, 4.3, 0.2],
      solid: true,
    },
    {
      id: 'mic-body',
      shape: 'cylinder',
      color: 'accent',
      position: [0, 11, 0],
      rotation: ZERO,
      scale: [0.8, 1.6, 0.8],
    },
    {
      id: 'mic-band',
      shape: 'cylinder',
      color: 'platform',
      position: [0, 10.4, 0],
      rotation: ZERO,
      scale: [0.86, 0.14, 0.86],
    },
    {
      id: 'mic-head',
      shape: 'sphere',
      color: 'accent',
      position: [0, 12.6, 0],
      rotation: ZERO,
      scale: [0.8, 0.8, 0.8],
    },
    // Burbujas de voz que salen del micrófono hacia la entrada.
    bubble('voice-a', -1.7, 11.6, 0.4, 0.3),
    bubble('voice-b', -2.7, 12.6, -0.5, 0.2),
    bubble('voice-c', -3.5, 11.4, 0.7, 0.14),
    // Banco: escalones, cuerpo, columnas al frente, techo y letrero.
    {
      id: 'bank-steps',
      shape: 'box',
      color: 'platform',
      position: [5.5, T + 0.15, -4],
      rotation: ZERO,
      scale: [2.1, 0.15, 1.5],
    },
    {
      id: 'bank-body',
      shape: 'box',
      color: 'building',
      position: [5.7, T + 0.3 + 1, -4],
      rotation: ZERO,
      scale: [1.6, 1, 1.2],
      solid: true,
    },
    ...[-0.9, -0.3, 0.3, 0.9].map((dz, i) => ({
      id: `bank-column-${i}`,
      shape: 'cylinder',
      color: 'orb',
      position: [4.0, T + 0.3 + 1, -4 + dz],
      rotation: ZERO,
      scale: [0.14, 1, 0.14],
    })),
    {
      id: 'bank-roof',
      shape: 'box',
      color: 'platform',
      position: [5.5, T + 0.3 + 2.15, -4],
      rotation: ZERO,
      scale: [2.1, 0.15, 1.5],
    },
    {
      id: 'bank-sign',
      shape: 'box',
      color: 'accent',
      position: [3.4, T + 0.3 + 2.15, -4],
      rotation: ZERO,
      scale: [0.06, 0.3, 1.2],
    },
    // Faroles a los lados de la entrada.
    ...lamp('lamp-a', [-8.6, 2.5]),
    ...lamp('lamp-b', [-8.6, -2.5]),
  ],
}

// Reporte Conteo Vehicular AI (a la izquierda, entrada hacia +X): una cámara
// alta como torre central, y cerca de la entrada una intersección con
// semáforo, cruce peatonal y autos, cada uno dentro de su recuadro de detección.
const flat = (id, color, [x, z], [halfX, halfZ], y = 0.02) => ({
  id,
  shape: 'box',
  color,
  position: [x, T + y, z],
  rotation: ZERO,
  scale: [halfX, 0.02, halfZ],
})

// Auto visto desde arriba: cuerpo, cabina y un recuadro de detección en el piso.
// `along` = 'x' o 'z' según hacia dónde mira.
const car = (id, color, [x, z], along) => {
  const turn = along === 'z' ? [0, Math.PI / 2, 0] : ZERO
  const [hx, hz] = along === 'z' ? [0.5, 0.75] : [0.75, 0.5]
  const edge = 0.025
  return [
    {
      id: `${id}-body`,
      shape: 'box',
      color,
      position: [x, T + 0.27, z],
      rotation: turn,
      scale: [0.55, 0.15, 0.28],
    },
    {
      id: `${id}-cabin`,
      shape: 'box',
      color: 'orb',
      position: [x + (along === 'x' ? -0.05 : 0), T + 0.49, z + (along === 'z' ? 0.05 : 0)],
      rotation: turn,
      scale: [0.28, 0.08, 0.22],
    },
    flat(`${id}-box-n`, 'accent', [x, z - hz], [hx, edge], 0.05),
    flat(`${id}-box-s`, 'accent', [x, z + hz], [hx, edge], 0.05),
    flat(`${id}-box-w`, 'accent', [x - hx, z], [edge, hz], 0.05),
    flat(`${id}-box-e`, 'accent', [x + hx, z], [edge, hz], 0.05),
  ]
}

const TRAFFIC = {
  skip: [
    'landmark-base',
    'landmark-column',
    'landmark-top',
    'dome-1',
    'building-2',
    'pillar-4',
    'orb-4',
  ],
  parts: [
    // Cámara: base, poste alto, cuerpo que mira hacia la intersección y lente.
    {
      id: 'cam-base',
      shape: 'cylinder',
      color: 'platform',
      position: [0, T + 0.25, 0],
      rotation: ZERO,
      scale: [1.4, 0.25, 1.4],
      solid: true,
    },
    {
      id: 'cam-pole',
      shape: 'cylinder',
      color: 'building',
      position: [0, 5.85, 0],
      rotation: ZERO,
      scale: [0.2, 5.05, 0.2],
      solid: true,
    },
    {
      id: 'cam-body',
      shape: 'box',
      color: 'accent',
      position: [0.4, 11.3, 0],
      rotation: ZERO,
      scale: [1.1, 0.55, 0.6],
    },
    {
      id: 'cam-lens',
      shape: 'cylinder',
      color: 'platform',
      position: [1.6, 11.3, 0],
      rotation: [0, 0, Math.PI / 2],
      scale: [0.4, 0.2, 0.4],
    },
    {
      id: 'cam-eye',
      shape: 'sphere',
      color: 'orb',
      position: [1.85, 11.3, 0],
      rotation: ZERO,
      scale: [0.22, 0.22, 0.22],
    },
    // Intersección: calle de la entrada, calle que la cruza, rayas y cruce peatonal.
    flat('road-x', 'building', [5.9, 0], [4.1, 1.2]),
    flat('road-z', 'building', [5.5, 0], [1.2, 4]),
    ...[9.2, 8.2, 3.6, 2.8].map((x) => flat(`dash-x-${x}`, 'orb', [x, 0], [0.25, 0.04], 0.05)),
    ...[-3.2, -2.2, 2.2, 3.2].map((z) => flat(`dash-z-${z}`, 'orb', [5.5, z], [0.04, 0.25], 0.05)),
    ...[-0.8, -0.4, 0, 0.4, 0.8].map((z) => flat(`zebra-${z}`, 'orb', [7.9, z], [0.15, 0.1], 0.05)),
    // Semáforo en una esquina: poste, caja y tres luces.
    {
      id: 'light-pole',
      shape: 'cylinder',
      color: 'building',
      position: [6.9, T + 1.6, -1.8],
      rotation: ZERO,
      scale: [0.08, 1.6, 0.08],
      solid: true,
    },
    {
      id: 'light-box',
      shape: 'box',
      color: 'platform',
      position: [6.9, T + 3.5, -1.8],
      rotation: ZERO,
      scale: [0.22, 0.6, 0.22],
    },
    ...[
      ['red', 3.8],
      ['yellow', 3.5],
      ['green', 3.2],
    ].map(([name, y]) => ({
      id: `light-${name}`,
      shape: 'sphere',
      color: name,
      position: [7.1, T + y, -1.8],
      rotation: ZERO,
      scale: [0.14, 0.14, 0.14],
    })),
    // Autos: uno en la calle de la entrada, uno cruzando y uno más lejos.
    ...car('car-a', 'accent', [8.6, -0.5], 'x'),
    ...car('car-b', 'orb', [5.5, 2.3], 'z'),
    ...car('car-c', 'accent', [3.1, 0.5], 'x'),
  ],
}

const CITY_EXTRAS = {
  'app-conductores': CONDUCTORES,
  'conteo-vehicular': TRAFFIC,
  'collections-voice-agent': VOICE_AGENT,
}

// Todas las piezas de una ciudad: la base compartida más lo propio del proyecto.
export function partsFor(projectId) {
  const { skip = [], parts = [] } = CITY_EXTRAS[projectId] ?? {}
  return [...CITY_PARTS.filter(({ id }) => !skip.includes(id)), ...parts]
}
