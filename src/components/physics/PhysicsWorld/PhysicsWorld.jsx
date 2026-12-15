import { Physics } from '@react-three/rapier'
import { IS_DEBUG } from '../../../utils/debug.js'
import CityColliders from '../CityColliders/CityColliders.jsx'
import RoadColliders from '../RoadColliders/RoadColliders.jsx'
import StationSensors from '../StationSensors/StationSensors.jsx'
import Walker from '../Walker/Walker.jsx'

// Toda la física junta: es lo único que usa el motor Rapier (unos 2 MB). App la
// carga con React.lazy, así el mar, el cielo y las ciudades aparecen antes de
// que termine de bajar.
export default function PhysicsWorld({ onEnter, onExit, focusProject, onLeaveFocus }) {
  return (
    <Physics>
      <RoadColliders />
      <CityColliders />
      <StationSensors onEnter={onEnter} onExit={onExit} />
      <Walker
        followCamera={!IS_DEBUG}
        focusProject={focusProject}
        onLeaveFocus={onLeaveFocus}
      />
    </Physics>
  )
}
