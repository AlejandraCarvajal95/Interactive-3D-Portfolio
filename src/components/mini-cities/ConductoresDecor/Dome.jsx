import { useMemo, useRef, useState } from 'react'
import { useFrame } from '@react-three/fiber'
import {
  Color,
  MeshPhysicalMaterial,
  Vector3,
} from 'three'
import { CITY_PLATFORM_TOP as T, CITY_SCALE } from '../../../constants.js'
import { PLATFORM_RADIUS } from '../../../data/conductoresDecor.js'
import { readCssVar } from '../../../utils/cssVar.js'
import { DOME_NEAR, domeClock, domeTimeUniform } from './domeClock.js'
import DomeInterior from './DomeInterior.jsx'
import DaySky from './DaySky.jsx'
import Plaza from './Plaza.jsx'

// Domo de la ciudad de App Conductores. Por fuera es vidrio esmerilado azul:
// translúcido, difumina el auto y las piezas de adentro para que no compitan
// con la escena, con el borde azul que brilla. No tiene puerta: se entra
// atravesándolo, como a una burbuja. Por dentro no se dibuja (solo tiene cara
// exterior), así que adentro todo se ve claro.
// Al entrar, la niebla rosada de la escena se aleja para no teñir el interior,
// y empieza a correr el reloj del domo: lo de adentro solo se mueve con la
// cámara adentro (desde afuera, detrás del vidrio, parpadeaba).

const RADIUS = PLATFORM_RADIUS - 0.2 // radio del domo, en medidas de la ciudad
const HEIGHT_SCALE = 0.78 // el domo es más bajo que una media esfera

// ---- Vidrio esmerilado -----------------------------------------------------

// Si la cámara está dentro del domo. Solo
// cambia el estado de React cuando cambia la zona, no en cada cuadro.
function useInside(center) {
  const [inside, setInside] = useState(false)
  const world = useMemo(() => new Vector3(), [])
  useFrame(({ camera }) => {
    if (!center.current) return
    center.current.getWorldPosition(world)
    const d = Math.hypot(camera.position.x - world.x, camera.position.z - world.z)
    const next = d < RADIUS * CITY_SCALE * 0.95
    if (next !== inside) setInside(next)
  })
  return inside
}

// Vidrio esmerilado azul (transmission de Three.js): translúcido, deja ver lo
// de adentro difuminado. Three dibuja la escena una vez en una imagen y saca
// copias cada vez más suaves (mipmaps); la rugosidad elige cuál leer. Sin
// azar, así que no parpadea al moverse. Tinte azul por el grosor del vidrio y
// un borde azul que brilla hacia la silueta, como el acrílico de la referencia.
function createFrosted(tint, rim) {
  const material = new MeshPhysicalMaterial({
    color: tint,
    transmission: 1,
    roughness: 0.85, // cuánto difumina
    thickness: 3,
    ior: 1.3,
    attenuationColor: rim,
    attenuationDistance: 6,
    metalness: 0,
    specularIntensity: 0.15,
    envMapIntensity: 0.2,
  })
  const rimColor = new Color(rim)
  material.onBeforeCompile = (shader) => {
    shader.uniforms.uRim = { value: rimColor }
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', '#include <common>\nuniform vec3 uRim;')
      .replace(
        '#include <emissivemap_fragment>',
        `#include <emissivemap_fragment>
        float rimF = pow(1.0 - abs(dot(normalize(vNormal), normalize(vViewPosition))), 2.2);
        totalEmissiveRadiance += uRim * rimF * 1.2;`,
      )
  }
  return material
}

function Shell({ center, material }) {
  const inside = useInside(center)
  if (inside) return null
  return (
    <mesh position={[0, T, 0]} scale={[1, HEIGHT_SCALE, 1]} material={material}>
      <sphereGeometry args={[RADIUS + 0.12, 48, 24, 0, Math.PI * 2, 0, Math.PI / 2]} />
    </mesh>
  )
}

// ---- Niebla: se aleja al entrar al domo ------------------------------------

// Cada domo anota si la cámara está adentro; el domo "líder" (uno solo) junta
// las zonas y mueve el reloj, el cielo de día y la niebla.
function FogSwitch({ center, id, leader }) {
  const original = useRef(null)
  const world = useMemo(() => new Vector3(), [])
  useFrame(({ scene, camera }, delta) => {
    if (!center.current) return
    center.current.getWorldPosition(world)
    const dx = camera.position.x - world.x
    const dz = camera.position.z - world.z
    const distance = Math.hypot(dx, dz)
    const here = distance < RADIUS * CITY_SCALE * 0.92
    domeClock.zones[id] = here
    domeClock.near[id] = distance < DOME_NEAR
    if (here) domeClock.center = center.current
    if (!leader) return
    const inside = Object.values(domeClock.zones).some(Boolean)
    // el reloj del domo: avanza solo adentro (ver domeClock.js)
    domeClock.inside = inside
    if (inside) domeClock.time += delta
    domeTimeUniform.value = domeClock.time
    domeClock.day += ((inside ? 1 : 0) - domeClock.day) * Math.min(1, delta * 2.5)
    if (!scene.fog) return
    if (!original.current) original.current = { near: scene.fog.near, far: scene.fog.far }
    const target = inside ? { near: 200, far: 600 } : original.current
    const k = Math.min(1, delta * 4)
    scene.fog.near += (target.near - scene.fog.near) * k
    scene.fog.far += (target.far - scene.fog.far) * k
  })
  return null
}

export default function Dome({ id = 'app-conductores', leader = false, pad = true, planters = true }) {
  const center = useRef(null)
  const m = useMemo(() => {
    const css = readCssVar
    return {
      shell: createFrosted(css('--dome-glass-tint'), css('--dome-glass-rim')),
    }
  }, [])

  return (
    <group ref={center} name={`${id}-dome`}>
      <FogSwitch center={center} id={id} leader={leader} />
      {leader && <DaySky />}

      <Shell center={center} material={m.shell} />
      <DomeInterior id={id}>
        <Plaza id={id} pad={pad} planters={planters} />
      </DomeInterior>
    </group>
  )
}
