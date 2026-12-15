import { useMemo } from 'react'
import { ROAD_TOP, ROAD_WIDTH } from '../../../constants.js'
import { SITES, sideSign } from '../../../data/projects.js'
import { readCssVar } from '../../../utils/cssVar.js'
import './Walkways.css'

const THICKNESS = 0.1
const RAIL = { width: 0.08, height: 0.12 }
// Entra apenas en la plataforma: tapa la curva del borde sin montarse encima.
const OVERLAP = 0.15

// El camino de entrada de cada ciudad: sale del borde de la carretera, a su
// misma altura, hasta la plataforma. Lleva dos bordes que brillan con el color
// de la ciudad. Su física está en CityColliders.
export default function Walkways() {
  const floorColor = useMemo(() => readCssVar('--walkway-color'), [])
  const accents = useMemo(
    () => Object.fromEntries(SITES.map(({ id, accentVar }) => [id, readCssVar(accentVar)])),
    [],
  )

  return (
    <group name="walkways">
      {SITES.map(({ id, side, z, walkwayLength, walkwayHalfWidth }) => {
        const length = walkwayLength + OVERLAP
        const center = ROAD_WIDTH / 2 + length / 2
        return (
        <group key={id} position={[sideSign(side) * center, ROAD_TOP, z]}>
          <mesh position={[0, -THICKNESS / 2, 0]} receiveShadow>
            <boxGeometry args={[length, THICKNESS, walkwayHalfWidth * 2]} />
            <meshStandardMaterial color={floorColor} roughness={0.5} />
          </mesh>
          {[-1, 1].map((edge) => (
            <mesh
              key={edge}
              position={[0, RAIL.height / 2, edge * (walkwayHalfWidth - RAIL.width / 2)]}
            >
              <boxGeometry args={[length, RAIL.height, RAIL.width]} />
              <meshBasicMaterial color={accents[id]} toneMapped={false} />
            </mesh>
          ))}
        </group>
        )
      })}
    </group>
  )
}
