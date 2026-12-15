// Lo que va dentro de los domos de Collections Voice Agent y Conteo Vehicular
// (modelos GLB), con medidas de la ciudad sin escalar. `size` es el alto del
// modelo (o su ancho, con fit: 'width'); `at` es [x, z] desde el centro.
// `back` y `front` dependen del lado: la puerta mira hacia la carretera.
import { CITY_PLATFORM_TOP as T } from '../constants.js'
import { GROUND_TOP, PAD_RADIUS } from './conductoresDecor.js'

const PAD_TOP = T + 0.4 // arriba de la base central

export const DOME_SITES = {
  // Derecha de la carretera: la puerta mira a -X, el fondo es +X.
  'collections-voice-agent': {
    pad: true,
    models: [
      // Teléfono grande flotando sobre la base central.
      { file: '/models/telefono.glb', size: 1.6, at: [0, 0], y: PAD_TOP + 0.5, turn: Math.PI, float: true },
      // Banco al fondo.
      { file: '/models/banco.glb', size: 7.5, at: [8.6, 0], y: GROUND_TOP, turn: Math.PI },
    ],
    colliders: [
      { id: 'voice-pad', shape: 'cylinder', position: [0, T + 0.2, 0], scale: [PAD_RADIUS, 0.2, PAD_RADIUS] },
      { id: 'voice-bank', shape: 'box', position: [8.6, T + 3.7, 0], scale: [3.6, 3.7, 4.4] },
    ],
  },
  // Izquierda de la carretera: la puerta mira a +X.
  'conteo-vehicular': {
    pad: false,
    planters: false,
    models: [
      // El estacionamiento a escala real: ocupa casi toda la plaza y se camina
      // por dentro, entre los autos y los postes.
      { file: '/models/parking.glb', size: 26, fit: 'width', at: [-1, 0], y: GROUND_TOP, turn: Math.PI / 2 },
      // Semáforo en la punta del andén central, donde la calle cruza: parte
      // del estacionamiento, mirando hacia quien entra.
      { file: '/models/semaforo.glb', size: 5.5, at: [3.4, -0.4], y: GROUND_TOP, turn: Math.PI / 2 },
    ],
    colliders: [
      { id: 'conteo-light', shape: 'cylinder', position: [3.4, T + 2.7, -0.4], scale: [0.35, 2.7, 0.35] },
    ],
  },
}
