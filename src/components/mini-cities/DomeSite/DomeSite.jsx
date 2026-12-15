import { Suspense } from 'react'
import { PROJECT_BY_ID } from '../../../data/projects.js'
import Dome from '../ConductoresDecor/Dome.jsx'
import MiniCityBase from '../MiniCityBase/MiniCityBase.jsx'

// Domo de un proyecto sin piezas propias todavía: la misma burbuja de vidrio y
// la misma plaza que el de App Conductores, pero vacío (sin el auto, el
// celular, el pin ni el volante).
export default function DomeSite({ projectId }) {
  const { id, position, accentVar } = PROJECT_BY_ID[projectId]
  return (
    <MiniCityBase name={id} position={position} accentVar={accentVar}>
      <Suspense fallback={null}>
        <Dome id={id} />
      </Suspense>
    </MiniCityBase>
  )
}
