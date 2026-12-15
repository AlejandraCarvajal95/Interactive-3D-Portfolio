// Los tres proyectos del portafolio. Cada uno tiene su mini-ciudad, su marco de
// cristal y su sensor de estación; todos leen la posición de aquí.
//
// side: 'left' | 'right' (lado de la carretera)
// radius: radio de la plataforma (opcional).
// z: distancia a lo largo de la carretera (negativo = hacia el fondo)
// description: texto provisional, se completa en el Sprint 3.
// stack: tecnologías principales (etiquetas de la tarjeta; opcional).
// repo: enlace al repositorio en GitHub (null = la tarjeta no muestra el botón).
import {
  CITY_RADIUS,
  CITY_Y,
  CONDUCTORES_RADIUS,
  ROAD_WIDTH,
  WALKWAY_LENGTH,
  FRAME_TURN,
  FRAME_X,
  FRAME_Y,
  FRAME_Z_OFFSET,
} from '../constants.js'

const PROJECT_LIST = [
  {
    id: 'app-conductores',
    name: 'App Conductores',
    side: 'left',
    z: -18,
    radius: CONDUCTORES_RADIUS, // radio de su plataforma (si no se dice, CITY_RADIUS)
    // El panel va un poco más hacia afuera de la carretera, para no tapar la
    // isla desde el inicio: [hacia afuera, hacia el camino].
    frameShift: [1.2, 0],
    accentVar: '--city-app-conductores-accent',
    description:
      'App móvil (Android/iOS) para los conductores de Plis, una plataforma de carpooling intermunicipal. Rutas en tiempo real con Google Maps, billetera digital con pagos por Wompi y registro con verificación de documentos. Hecha para un cliente real en un equipo de 3; lideré la app de conductores.',
    stack: ['Flutter', 'Dart', 'Firebase', 'Google Maps', 'Wompi'],
    repo: 'https://github.com/AlejandraCarvajal95/app_conductores_plis',
  },
  {
    id: 'collections-voice-agent',
    name: 'Collections Voice Agent',
    side: 'right',
    z: -40,
    accentVar: '--city-collections-voice-agent-accent',
    description:
      'Agente de voz con IA para cobranza preventiva: llama a clientes con cuentas de tarjeta vencidas, verifica su identidad, lee el aviso Mini-Miranda y cierra la llamada con un pago, una promesa de pago o una salida que cumple la norma. Aplica en tiempo real las reglas FDCPA y Reg F, y tiene un tablero de demostración en vivo.',
    stack: ['Vapi', 'FastAPI', 'Python', 'Render'],
    repo: 'https://github.com/AlejandraCarvajal95/collections-voice-agent',
  },
  {
    id: 'conteo-vehicular',
    name: 'Reporte Conteo Vehicular AI',
    side: 'left',
    z: -64,
    accentVar: '--city-conteo-vehicular-accent',
    description:
      'Sistema de visión por computador que detecta, sigue, clasifica y cuenta vehículos en videos de tráfico, y convierte el resultado en bases de datos y reportes para estudios de movilidad. Desarrollado durante mi trabajo en Grupo Vial S.A.S.',
    stack: ['Python', 'YOLO', 'DeepSORT', 'OpenCV', 'Pandas', 'Plotly'],
    repo: 'https://github.com/AlejandraCarvajal95/reporte-conteo-vehicular-AI',
  },
]

// Signo según el lado: -1 izquierda, +1 derecha.
export const sideSign = (side) => (side === 'left' ? -1 : 1)

// El panel de cristal: al lado de su ciudad, corrido hacia quien viene por la
// carretera y girado hacia ella (el de la izquierda hacia +X, el de la derecha
// hacia -X).
const framePose = (side, z, [out, back] = [0, 0]) => {
  const sign = sideSign(side)
  const turn = -sign * FRAME_TURN
  const position = [sign * (FRAME_X + out), FRAME_Y, z + FRAME_Z_OFFSET - back]
  // Hacia dónde mira el frente del panel (su +Z local, girado `turn` alrededor
  // de Y). La cámara se pone sobre esta línea para leerlo (ver Walker).
  const normal = [Math.sin(turn), 0, Math.cos(turn)]
  return { framePosition: position, frameRotation: [0, turn, 0], frameNormal: normal }
}

// El camino va del borde de la carretera al borde de la plataforma, así que el
// centro de la ciudad queda a un radio más allá.
export const PROJECTS = PROJECT_LIST.map((project) => {
  const radius = project.radius ?? CITY_RADIUS
  const x = ROAD_WIDTH / 2 + WALKWAY_LENGTH + radius
  return {
    ...project,
    radius,
    position: [sideSign(project.side) * x, CITY_Y, project.z],
    ...framePose(project.side, project.z, project.frameShift),
  }
})

export const PROJECT_BY_ID = Object.fromEntries(
  PROJECTS.map((project) => [project.id, project]),
)
