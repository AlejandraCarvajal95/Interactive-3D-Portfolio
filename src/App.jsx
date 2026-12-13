import { Suspense, useCallback, useState } from 'react'
import { Canvas } from '@react-three/fiber'
import { KeyboardControls, Stats } from '@react-three/drei'
import { Physics } from '@react-three/rapier'
import DebugControls from './components/common/DebugControls/DebugControls.jsx'
import MatcapBeads from './components/decor/MatcapBeads/MatcapBeads.jsx'
import PortfolioTitle from './components/decor/PortfolioTitle/PortfolioTitle.jsx'
import Fog from './components/environment/Fog/Fog.jsx'
import Road from './components/environment/Road/Road.jsx'
import Sky from './components/environment/Sky/Sky.jsx'
import ShadowCatcher from './components/environment/ShadowCatcher/ShadowCatcher.jsx'
import SkyDome from './components/environment/SkyDome/SkyDome.jsx'
import SkyReflection from './components/environment/SkyReflection/SkyReflection.jsx'
import SunDisc from './components/environment/SunDisc/SunDisc.jsx'
import Water from './components/environment/Water/Water.jsx'
import GlassBubbles from './components/glass/GlassBubbles/GlassBubbles.jsx'
import GlassFrames from './components/glass/GlassFrames/GlassFrames.jsx'
import SoftAmbient from './components/lights/SoftAmbient/SoftAmbient.jsx'
import SunLight from './components/lights/SunLight/SunLight.jsx'
import MiniCities from './components/mini-cities/MiniCities/MiniCities.jsx'
import CityColliders from './components/physics/CityColliders/CityColliders.jsx'
import RoadColliders from './components/physics/RoadColliders/RoadColliders.jsx'
import StationSensors from './components/physics/StationSensors/StationSensors.jsx'
import Walker from './components/physics/Walker/Walker.jsx'
import HelpCard from './components/ui/HelpCard/HelpCard.jsx'
import { KEYBOARD_MAP } from './data/controls.js'
import { PROJECT_BY_ID } from './data/projects.js'
import { IS_DEBUG, SHOW_PHYSICS, SHOW_STATS } from './utils/debug.js'
import './App.css'

const CAMERA_POSITION = [0, 3.5, 0]
const CAMERA_TARGET = [0, 1.3, -30]

export default function App() {
  // Estación en la que está el visitante (la detectan los sensores).
  const [activeId, setActiveId] = useState(null)
  const handleEnter = useCallback((id) => setActiveId(id), [])
  const handleExit = useCallback(
    (id) => setActiveId((current) => (current === id ? null : current)),
    [],
  )
  // Panel que la cámara está enfocando (clic en el cristal). Un clic más o
  // moverse lo suelta y la cámara vuelve sola.
  const [focusedId, setFocusedId] = useState(null)
  const handleToggle = useCallback(
    (id) => setFocusedId((current) => (current === id ? null : id)),
    [],
  )
  const handleLeaveFocus = useCallback(() => setFocusedId(null), [])

  return (
    <div className="app">
      <Sky />
      <KeyboardControls map={KEYBOARD_MAP}>
        <Canvas
          shadows="variance"
          // dpr limita la resolución interna: en pantallas de alta densidad
          // (4K, retina) no se renderiza más de 1.5 píxeles por píxel de CSS.
          dpr={[1, 1.5]}
          gl={{ antialias: true, powerPreference: 'high-performance' }}
          // El cristal de los paneles dibuja la escena a una textura para
          // refractarla; a la mitad de resolución cuesta una cuarta parte y,
          // como el cristal es difuso, casi no se nota.
          onCreated={({ gl }) => {
            gl.transmissionResolutionScale = 0.5
          }}
          camera={{ position: CAMERA_POSITION, fov: 60, near: 0.1, far: 1000 }}
        >
          {IS_DEBUG && <DebugControls target={CAMERA_TARGET} />}
          {SHOW_STATS && <Stats />}
          <Fog />
          <SkyDome />
          <SunDisc />
          <SunLight />
          <SoftAmbient />
          <Suspense fallback={null}>
            <SkyReflection />
          </Suspense>
          <Water />
          <ShadowCatcher />
          <Road />
          <MiniCities />
          <Suspense fallback={null}>
            <GlassFrames activeId={activeId} onToggle={handleToggle} />
            <GlassBubbles />
            <MatcapBeads />
            <PortfolioTitle />
          </Suspense>
          {/* La física carga su motor (WebAssembly) de forma asíncrona. */}
          <Suspense fallback={null}>
            <Physics debug={SHOW_PHYSICS}>
              <RoadColliders />
              <CityColliders />
              <StationSensors onEnter={handleEnter} onExit={handleExit} />
              <Walker
                followCamera={!IS_DEBUG}
                focusProject={focusedId ? PROJECT_BY_ID[focusedId] : null}
                onLeaveFocus={handleLeaveFocus}
              />
            </Physics>
          </Suspense>
        </Canvas>
      </KeyboardControls>
      <HelpCard />
    </div>
  )
}
