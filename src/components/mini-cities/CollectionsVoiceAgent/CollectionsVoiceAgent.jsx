import { CITY_BY_ID } from '../../../data/projects.js'
import MiniCityBase from '../MiniCityBase/MiniCityBase.jsx'
import './CollectionsVoiceAgent.css'

// Mini-ciudad decorativa del micrófono y el banco (de Collections Voice Agent).
const { id, position, accentVar } = CITY_BY_ID['city-voice']

export default function CollectionsVoiceAgent() {
  return <MiniCityBase name={id} position={position} accentVar={accentVar} />
}
