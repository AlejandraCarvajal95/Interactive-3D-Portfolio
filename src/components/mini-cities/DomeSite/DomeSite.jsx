import { Suspense } from 'react'
import { DOME_SITES } from '../../../data/domeSites.js'
import { PROJECT_BY_ID } from '../../../data/projects.js'
import Dome from '../ConductoresDecor/Dome.jsx'
import DomeInterior from '../ConductoresDecor/DomeInterior.jsx'
import MiniCityBase from '../MiniCityBase/MiniCityBase.jsx'
import DomeModels from './DomeModels.jsx'

// Domo de Collections Voice Agent o de Conteo Vehicular: la misma burbuja y
// la misma plaza que el de App Conductores, con sus propios modelos adentro.
export default function DomeSite({ projectId }) {
  const { id, position, accentVar } = PROJECT_BY_ID[projectId]
  const { pad, planters = true, models } = DOME_SITES[projectId]
  return (
    <MiniCityBase name={id} position={position} accentVar={accentVar}>
      <Suspense fallback={null}>
        <Dome id={id} pad={pad} planters={planters} />
      </Suspense>
      <DomeInterior id={id}>
        <Suspense fallback={null}>
          <DomeModels domeId={id} models={models} />
        </Suspense>
      </DomeInterior>
    </MiniCityBase>
  )
}
