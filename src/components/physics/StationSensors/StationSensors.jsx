import { CuboidCollider } from '@react-three/rapier'
import { STATION_Z_OFFSET } from '../../../constants.js'
import { PROJECTS } from '../../../data/projects.js'

// Un sensor por estación. Un sensor (`sensor`) detecta cuándo entra o sale un
// cuerpo pero no lo frena. La zona cubre la carretera, el panel y la ciudad
// entera, para que siga activa mientras se camina por dentro.
export default function StationSensors({ onEnter, onExit }) {
  return (
    <>
      {PROJECTS.map(({ id, z, position, radius }) => (
        <CuboidCollider
          key={id}
          sensor
          args={[Math.abs(position[0]) + radius, 3, radius + 1]}
          position={[0, 2, z + STATION_Z_OFFSET]}
          onIntersectionEnter={() => onEnter(id)}
          onIntersectionExit={() => onExit(id)}
        />
      ))}
    </>
  )
}
