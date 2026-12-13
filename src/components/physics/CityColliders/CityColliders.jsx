import {
  BallCollider,
  CuboidCollider,
  CylinderCollider,
  RigidBody,
} from '@react-three/rapier'
import {
  CITY_PLATFORM_TOP,
  CITY_RADIUS,
  CITY_SCALE,
  ROAD_TOP,
  ROAD_WIDTH,
  WALKWAY_HALF_WIDTH,
  WALKWAY_LENGTH,
} from '../../../constants.js'
import { partsFor } from '../../../data/cityParts.js'
import { PROJECTS, sideSign } from '../../../data/projects.js'

const WALL = 0.3 // media anchura de las paredes
const WALL_HALF_HEIGHT = 2
const RING_SEGMENTS = 32 // tramos de la pared redonda del borde de la ciudad
// Tramos del borde que se dejan abiertos frente al camino (ángulo a cada lado).
const OPENING = Math.asin(WALKWAY_HALF_WIDTH / CITY_RADIUS) + 0.05
// El camino entra un poco en la plataforma para que no quede una rendija.
const WALKWAY_OVERLAP = 1

// Lo que el visitante toca dentro de una ciudad, en medidas ya escaladas. Los
// args de los colliders son la MITAD de cada medida.
const solidPartsOf = (projectId) =>
  partsFor(projectId)
    .filter((part) => part.solid)
    .map(({ id, shape, position, scale }) => ({
      id,
      shape,
      position: position.map((value) => value * CITY_SCALE),
      scale: scale.map((value) => value * CITY_SCALE),
    }))

function PartCollider({ shape, position, scale }) {
  if (shape === 'box') return <CuboidCollider args={scale} position={position} />
  if (shape === 'sphere') return <BallCollider args={[scale[0]]} position={position} />
  // Cilindro: [mitad del alto, radio]
  return <CylinderCollider args={[scale[1], scale[0]]} position={position} />
}

// Pared redonda en el borde de la plataforma, abierta frente al camino. `toRoad`
// es el ángulo (en el plano XZ) que apunta hacia la carretera.
function RingWall({ toRoad }) {
  const segmentHalf = (Math.PI * CITY_RADIUS) / RING_SEGMENTS + 0.05
  const radius = CITY_RADIUS + WALL
  return Array.from({ length: RING_SEGMENTS }, (_, i) => {
    const angle = (i / RING_SEGMENTS) * Math.PI * 2
    const fromRoad = Math.abs(Math.atan2(Math.sin(angle - toRoad), Math.cos(angle - toRoad)))
    if (fromRoad < OPENING + Math.PI / RING_SEGMENTS) return null
    return (
      <CuboidCollider
        key={i}
        args={[WALL, WALL_HALF_HEIGHT, segmentHalf]}
        position={[Math.cos(angle) * radius, WALL_HALF_HEIGHT, Math.sin(angle) * radius]}
        rotation={[0, -angle, 0]}
      />
    )
  })
}

// La física de cada mini-ciudad y de su camino de entrada (todo fijo e
// invisible; con ?physics se ve):
//   - el suelo de la plataforma, a la altura de la carretera
//   - una pared redonda en el borde, abierta donde llega el camino
//   - los edificios, cúpulas, pilares y la torre: no se pueden atravesar
//   - el suelo del camino y sus dos barandas
// La abertura en la pared de la carretera está en RoadColliders.
export default function CityColliders() {
  const floorHalf = (CITY_PLATFORM_TOP * CITY_SCALE) / 2

  return PROJECTS.map(({ id, side, position }) => {
    const sign = sideSign(side)
    // La carretera queda hacia -X en las ciudades de la derecha y hacia +X en
    // las de la izquierda.
    const toRoad = sign > 0 ? Math.PI : 0
    const walkwayStart = ROAD_WIDTH / 2
    const walkwayEnd = ROAD_WIDTH / 2 + WALKWAY_LENGTH + WALKWAY_OVERLAP
    const walkwayCenterX = sign * (walkwayStart + walkwayEnd) / 2
    const walkwayHalfLength = (walkwayEnd - walkwayStart) / 2

    return (
      <group key={id}>
        <RigidBody type="fixed" colliders={false} position={position}>
          <CylinderCollider
            args={[floorHalf, CITY_RADIUS]}
            position={[0, floorHalf, 0]}
          />
          <RingWall toRoad={toRoad} />
          {solidPartsOf(id).map(({ id: partId, ...part }) => (
            <PartCollider key={partId} {...part} />
          ))}
        </RigidBody>
        <RigidBody type="fixed" colliders={false}>
          <CuboidCollider
            args={[walkwayHalfLength, 0.05, WALKWAY_HALF_WIDTH]}
            position={[walkwayCenterX, ROAD_TOP - 0.05, position[2]]}
          />
          {[-1, 1].map((edge) => (
            <CuboidCollider
              key={edge}
              args={[walkwayHalfLength, WALL_HALF_HEIGHT, WALL]}
              position={[
                walkwayCenterX,
                WALL_HALF_HEIGHT,
                position[2] + edge * (WALKWAY_HALF_WIDTH + WALL),
              ]}
            />
          ))}
        </RigidBody>
      </group>
    )
  })
}
