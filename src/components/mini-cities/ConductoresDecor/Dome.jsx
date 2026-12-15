import { useMemo, useRef, useState } from 'react'
import { useFrame } from '@react-three/fiber'
import {
  DoubleSide,
  Color,
  InstancedMesh,
  MeshBasicMaterial,
  MeshPhysicalMaterial,
  MeshStandardMaterial,
  Object3D,
  Vector3,
} from 'three'
import { CITY_PLATFORM_TOP as T, CITY_SCALE } from '../../../constants.js'
import { GROUND_TOP, PAD_RADIUS, PLATFORM_RADIUS } from '../../../data/conductoresDecor.js'
import { readCssVar } from '../../../utils/cssVar.js'
import { makeSway } from '../../../shaders/sway.js'
import { domeClock, domeTimeUniform } from './domeClock.js'
import DaySky from './DaySky.jsx'

// Domo de la ciudad de App Conductores. Por fuera es vidrio esmerilado azul:
// translúcido, difumina el auto y las piezas de adentro para que no compitan
// con la escena, con el borde azul que brilla. No tiene puerta: se entra
// atravesándolo, como a una burbuja. Por dentro no se dibuja (solo tiene cara
// exterior), así que adentro todo se ve claro.
// Al entrar, la niebla rosada de la escena se aleja para no teñir el interior,
// y empieza a correr el reloj del domo: lo de adentro solo se mueve con la
// cámara adentro (desde afuera, detrás del vidrio, parpadeaba).

const RADIUS = PLATFORM_RADIUS - 0.2 // radio del domo, en medidas de la ciudad
const GRASS_TOP = GROUND_TOP
const BLADES = 1400
const HEIGHT_SCALE = 0.78 // el domo es más bajo que una media esfera

// ---- Briznas de pasto (un InstancedMesh) ----

// Azar con semilla: el pasto sale igual en cada carga.
const seeded = (seed) => () => {
  seed = (seed * 16807) % 2147483647
  return (seed - 1) / 2147483646
}

function createBlades(color) {
  // Las briznas se mecen con shaders/sway.js (GLSL, o TSL con ?webgpu). El
  // cono va de -0.25 a 0.25 de alto: la mitad de abajo queda bajo el pasto.
  const material = makeSway(new MeshStandardMaterial({ color, roughness: 0.6, side: DoubleSide }), {
    minY: -0.25,
    maxY: 0.25,
    amplitude: 0.35,
    speed: 1.6,
    time: domeTimeUniform, // solo se mece dentro del domo
  })
  const mesh = new InstancedMesh(undefined, material, BLADES)
  const random = seeded(7)
  const dummy = new Object3D()
  const inner = PAD_RADIUS + 0.6
  const outer = RADIUS - 0.8
  for (let i = 0; i < BLADES; i++) {
    const angle = random() * Math.PI * 2
    const r = Math.sqrt(inner * inner + random() * (outer * outer - inner * inner))
    const size = 0.6 + random() * 0.8
    dummy.position.set(Math.cos(angle) * r, GRASS_TOP, Math.sin(angle) * r)
    dummy.rotation.set(0, random() * Math.PI, 0)
    dummy.scale.set(size, size * (0.8 + random() * 0.7), size)
    dummy.updateMatrix()
    mesh.setMatrixAt(i, dummy.matrix)
  }
  mesh.frustumCulled = false
  mesh.receiveShadow = true
  return mesh
}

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
      <sphereGeometry args={[RADIUS + 0.12, 64, 32, 0, Math.PI * 2, 0, Math.PI / 2]} />
    </mesh>
  )
}

// ---- Niebla: se aleja al entrar al domo ------------------------------------

function FogSwitch({ center }) {
  const original = useRef(null)
  const world = useMemo(() => new Vector3(), [])
  useFrame(({ scene, camera }, delta) => {
    if (!center.current) return
    center.current.getWorldPosition(world)
    const dx = camera.position.x - world.x
    const dz = camera.position.z - world.z
    const inside = Math.hypot(dx, dz) < RADIUS * CITY_SCALE * 0.92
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

export default function Dome() {
  const center = useRef(null)
  const m = useMemo(() => {
    const css = readCssVar
    return {
      shell: createFrosted(css('--dome-glass-tint'), css('--dome-glass-rim')),
      grass: new MeshStandardMaterial({ color: css('--dome-grass'), roughness: 0.9 }),
      pad: new MeshPhysicalMaterial({ color: css('--dome-pad'), roughness: 0.12, clearcoat: 1 }),
      padRing: new MeshBasicMaterial({ color: css('--dome-pad-ring'), toneMapped: false }),
      blades: createBlades(css('--dome-blade')),
    }
  }, [])

  return (
    <group ref={center} name="conductores-dome">
      <FogSwitch center={center} />
      <DaySky />

      <Shell center={center} material={m.shell} />
      {/* Pasto: el disco y las briznas */}
      <mesh position={[0, GRASS_TOP, 0]} rotation={[-Math.PI / 2, 0, 0]} material={m.grass} receiveShadow>
        <circleGeometry args={[RADIUS + 0.15, 64]} />
      </mesh>
      <primitive object={m.blades}>
        <coneGeometry attach="geometry" args={[0.06, 0.5, 3]} />
      </primitive>

      {/* Base del auto: perla con un aro cian */}
      <mesh position={[0, GRASS_TOP + 0.2, 0]} material={m.pad} castShadow receiveShadow>
        <cylinderGeometry args={[PAD_RADIUS, PAD_RADIUS + 0.2, 0.4, 56]} />
      </mesh>
      <mesh position={[0, GRASS_TOP + 0.42, 0]} rotation={[Math.PI / 2, 0, 0]} material={m.padRing}>
        <torusGeometry args={[PAD_RADIUS - 0.25, 0.05, 6, 64]} />
      </mesh>

    </group>
  )
}
