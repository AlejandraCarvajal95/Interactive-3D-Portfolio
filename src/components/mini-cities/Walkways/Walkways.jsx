import { useMemo } from 'react'
import {
  ROAD_TOP,
  ROAD_WIDTH,
  WALKWAY_HALF_WIDTH,
  WALKWAY_LENGTH,
} from '../../../constants.js'
import { PROJECTS, sideSign } from '../../../data/projects.js'
import { readCssVar } from '../../../utils/cssVar.js'
import './Walkways.css'

const THICKNESS = 0.1
const RAIL = { width: 0.08, height: 0.12 }
// Entra un poco en la plataforma para que no quede una rendija.
const LENGTH = WALKWAY_LENGTH + 0.15 // entra apenas en la plataforma: tapa la curva del borde sin montarse encima
const CENTER = ROAD_WIDTH / 2 + LENGTH / 2

// El camino de entrada de cada ciudad: sale del borde de la carretera, a su
// misma altura, hasta la plataforma. Lleva dos bordes que brillan con el color
// de la ciudad. Su física está en CityColliders.
export default function Walkways() {
  const floorColor = useMemo(() => readCssVar('--walkway-color'), [])
  const accents = useMemo(
    () => Object.fromEntries(PROJECTS.map(({ id, accentVar }) => [id, readCssVar(accentVar)])),
    [],
  )

  return (
    <group name="walkways">
      {PROJECTS.map(({ id, side, z }) => (
        <group key={id} position={[sideSign(side) * CENTER, ROAD_TOP, z]}>
          <mesh position={[0, -THICKNESS / 2, 0]} receiveShadow>
            <boxGeometry args={[LENGTH, THICKNESS, WALKWAY_HALF_WIDTH * 2]} />
            <meshStandardMaterial color={floorColor} roughness={0.5} />
          </mesh>
          {[-1, 1].map((edge) => (
            <mesh
              key={edge}
              position={[0, RAIL.height / 2, edge * (WALKWAY_HALF_WIDTH - RAIL.width / 2)]}
            >
              <boxGeometry args={[LENGTH, RAIL.height, RAIL.width]} />
              <meshBasicMaterial color={accents[id]} toneMapped={false} />
            </mesh>
          ))}
        </group>
      ))}
    </group>
  )
}
