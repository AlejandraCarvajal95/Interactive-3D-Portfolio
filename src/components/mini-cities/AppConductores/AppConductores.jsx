import { PROJECT_BY_ID } from '../../../data/projects.js'
import { Suspense } from 'react'
import { CONDUCTORES_PLINTH_TOP } from '../../../data/cityParts.js'
import Car from '../Car/Car.jsx'
import ConductoresDecor from '../ConductoresDecor/ConductoresDecor.jsx'
import DomeInterior from '../ConductoresDecor/DomeInterior.jsx'
import MiniCityBase from '../MiniCityBase/MiniCityBase.jsx'
import './AppConductores.css'

// Proyecto: App Conductores (izquierda)
const { id, position, accentVar } = PROJECT_BY_ID['app-conductores']

export default function AppConductores() {
  return (
    <MiniCityBase
      name={id}
      position={position}
      accentVar={accentVar}
    >
      <Suspense fallback={null}>
        <ConductoresDecor />
      </Suspense>
      {/* En el centro, sobre el pedestal (ver cityParts.js) */}
      <DomeInterior id={id}>
        <Suspense fallback={null}>
          <Car position={[0, CONDUCTORES_PLINTH_TOP, 0]} />
        </Suspense>
      </DomeInterior>
    </MiniCityBase>
  )
}
