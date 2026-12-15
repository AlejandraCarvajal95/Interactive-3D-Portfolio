import { CITY_BY_ID } from '../../../data/projects.js'
import AppConductores from '../AppConductores/AppConductores.jsx'
import CollectionsVoiceAgent from '../CollectionsVoiceAgent/CollectionsVoiceAgent.jsx'
import ConteoVehicular from '../ConteoVehicular/ConteoVehicular.jsx'
import DomeSite from '../DomeSite/DomeSite.jsx'
import MiniCityBase from '../MiniCityBase/MiniCityBase.jsx'
import Walkways from '../Walkways/Walkways.jsx'

const baseCity = CITY_BY_ID['city-conductores']

// A cada lado de la carretera se alternan domos (uno por proyecto, junto a la
// carretera) y mini-ciudades decorativas (más lejos, con un camino delgado).
export default function MiniCities() {
  return (
    <group name="mini-cities">
      {/* domos */}
      <AppConductores />
      <DomeSite projectId="collections-voice-agent" />
      <DomeSite projectId="conteo-vehicular" />
      {/* mini-ciudades */}
      <MiniCityBase name={baseCity.id} position={baseCity.position} accentVar={baseCity.accentVar} />
      <CollectionsVoiceAgent />
      <ConteoVehicular />
      <Walkways />
    </group>
  )
}
