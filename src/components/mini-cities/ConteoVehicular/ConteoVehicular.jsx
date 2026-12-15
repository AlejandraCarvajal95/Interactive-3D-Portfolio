import { CITY_BY_ID } from '../../../data/projects.js'
import MiniCityBase from '../MiniCityBase/MiniCityBase.jsx'
import './ConteoVehicular.css'

// Mini-ciudad decorativa del tráfico: cámara, intersección y semáforo (de
// Reporte Conteo Vehicular AI).
const { id, position, accentVar } = CITY_BY_ID['city-conteo']

export default function ConteoVehicular() {
  return <MiniCityBase name={id} position={position} accentVar={accentVar} />
}
