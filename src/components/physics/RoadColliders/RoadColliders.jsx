import { CuboidCollider, RigidBody } from '@react-three/rapier'
import {
  NAV_MAX_Z,
  NAV_MIN_Z,
  ROAD_LENGTH,
  ROAD_START_Z,
  ROAD_THICKNESS,
  ROAD_WIDTH,
  ROAD_Y,
  WALKWAY_HALF_WIDTH,
} from '../../../constants.js'
import { PROJECTS, sideSign } from '../../../data/projects.js'

const WALL = 0.5 // grosor de las paredes
const WALL_HALF_HEIGHT = 2

// Tramos [desde z, hasta z] de la pared de un costado: todo el recorrido menos
// la entrada de cada camino que sale hacia ese lado.
function wallSegments(sign) {
  const gaps = PROJECTS.filter(({ side }) => sideSign(side) === sign)
    .map(({ z }) => [z - WALKWAY_HALF_WIDTH, z + WALKWAY_HALF_WIDTH])
    .sort((a, b) => a[0] - b[0])
  const segments = []
  let from = NAV_MIN_Z
  gaps.forEach(([gapStart, gapEnd]) => {
    segments.push([from, gapStart])
    from = gapEnd
  })
  segments.push([from, NAV_MAX_Z])
  return segments.filter(([a, b]) => b > a)
}

// Colliders fijos (RigidBody type="fixed"): no se mueven nunca. Son invisibles;
// con ?physics se ven en verde. Los args de un CuboidCollider son la MITAD de
// cada medida.
//   - el suelo: la carretera
//   - las paredes a los costados de la carretera, abiertas donde sale el
//     camino a cada ciudad (el camino y la ciudad están en CityColliders)
//   - dos paredes en los extremos del recorrido
export default function RoadColliders() {
  const side = ROAD_WIDTH / 2 + WALL

  return (
    <RigidBody type="fixed" colliders={false}>
      <CuboidCollider
        args={[ROAD_WIDTH / 2, ROAD_THICKNESS / 2, ROAD_LENGTH / 2]}
        position={[0, ROAD_Y, ROAD_START_Z - ROAD_LENGTH / 2]}
      />
      {[-1, 1].flatMap((sign) =>
        wallSegments(sign).map(([from, to]) => (
          <CuboidCollider
            key={`${sign}:${from}`}
            args={[WALL, WALL_HALF_HEIGHT, (to - from) / 2]}
            position={[sign * side, WALL_HALF_HEIGHT, (from + to) / 2]}
          />
        )),
      )}
      <CuboidCollider
        args={[ROAD_WIDTH / 2 + WALL * 2, WALL_HALF_HEIGHT, WALL]}
        position={[0, WALL_HALF_HEIGHT, NAV_MAX_Z + WALL]}
      />
      <CuboidCollider
        args={[ROAD_WIDTH / 2 + WALL * 2, WALL_HALF_HEIGHT, WALL]}
        position={[0, WALL_HALF_HEIGHT, NAV_MIN_Z - WALL]}
      />
    </RigidBody>
  )
}
