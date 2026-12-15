import { useMemo } from 'react'
import { makeSway } from '../../../shaders/sway.js'
import { WG } from '../../../shaders/webgpu.js'
import { useGLTF } from '@react-three/drei'
import {
  Box3,
  CanvasTexture,
  DoubleSide,
  Group,
  MeshBasicMaterial,
  MeshPhysicalMaterial,
  MeshStandardMaterial,
  RepeatWrapping,
  Shape,
  SRGBColorSpace,
  Vector3,
} from 'three'
import { GROUND_TOP, PAD_RADIUS, PLANTERS, PLAZA } from '../../../data/conductoresDecor.js'
import { clipToDome } from '../../../utils/clipToDome.js'
import { readCssVar } from '../../../utils/cssVar.js'

// Plaza Frutiger Aero dentro del domo de App Conductores: terraza blanca
// brillante con baldosas, la base del auto con escalones, dos jardineras curvas
// con plantas y dos arcos blancos detrás de los pedestales.
//
// Plantas (Sketchfab, CC-BY-4.0, piden crédito): "Tropical Plant" de alint y
// "fern grass 02" de Digital screen official.
const TROPICAL = '/models/planta-tropical.glb'
const FERN = '/models/helecho.glb'

const T = GROUND_TOP

// Baldosas: líneas grises muy suaves sobre blanco, repetidas en el piso.
function tileTexture() {
  const size = 128
  const canvas = document.createElement('canvas')
  canvas.width = size
  canvas.height = size
  const ctx = canvas.getContext('2d')
  ctx.fillStyle = '#ffffff'
  ctx.fillRect(0, 0, size, size)
  ctx.strokeStyle = '#c2c8d0'
  ctx.lineWidth = 3
  ctx.strokeRect(0, 0, size, size)
  const texture = new CanvasTexture(canvas)
  texture.colorSpace = SRGBColorSpace
  texture.wrapS = RepeatWrapping
  texture.wrapT = RepeatWrapping
  texture.repeat.set(PLAZA.floor / 1.6, PLAZA.floor / 1.6)
  texture.anisotropy = 4
  return texture
}

// Sector de anillo (vista desde arriba), para las jardineras curvas.
function ringSector(inner, outer, from, to) {
  const shape = new Shape()
  shape.absarc(0, 0, outer, from, to, false)
  shape.absarc(0, 0, inner, to, from, true)
  shape.closePath()
  return shape
}

// Una copia ajustada de cada material de planta, compartida por todas las
// plantas de todos los domos (antes cada planta tenía la suya).
const PLANT_MATERIALS = new Map()
const plantMaterial = (source, geometry) => {
  if (!PLANT_MATERIALS.has(source)) {
    let material = source.clone()
    material.side = DoubleSide
    material.alphaTest = 0.4 // hojas recortadas, sin bordes transparentes que parpadeen
    material.transparent = false
    // Con ?webgpu las hojas se mecen con un shader TSL (tema de la semana 14).
    if (WG) {
      if (!geometry.boundingBox) geometry.computeBoundingBox()
      const { min, max } = geometry.boundingBox
      material = makeSway(material, { minY: min.y, maxY: max.y, amplitude: 0.05 })
    }
    PLANT_MATERIALS.set(source, material)
  }
  return PLANT_MATERIALS.get(source)
}

// Escala una planta a `height` de alto, con la base en y = 0.
function fitPlant(scene, height) {
  const inner = scene.clone()
  inner.traverse((o) => {
    if (o.isMesh) {
      o.castShadow = true
      o.material = plantMaterial(o.material, o.geometry)
    }
  })
  const box = new Box3().setFromObject(inner)
  const size = box.getSize(new Vector3())
  const center = box.getCenter(new Vector3())
  const scale = height / size.y
  inner.scale.multiplyScalar(scale)
  inner.position.set(-center.x * scale, -box.min.y * scale, -center.z * scale)
  const wrapper = new Group()
  wrapper.add(inner)
  return wrapper
}

// Las plantas de las jardineras: cada una en su ángulo y radio, con su tamaño.
function Plants() {
  const tropical = useGLTF(TROPICAL)
  const fern = useGLTF(FERN)
  const plants = useMemo(
    () =>
      PLANTERS.plants.map((p) => {
        const object = fitPlant(p.kind === 'tropical' ? tropical.scene : fern.scene, p.height)
        object.position.set(Math.cos(p.angle) * p.r, T + PLANTERS.height, Math.sin(p.angle) * p.r)
        object.rotation.y = p.turn
        return object
      }),
    [tropical, fern],
  )
  return plants.map((object, i) => <primitive key={i} object={object} />)
}

// pad: la base central con sus escalones; planters: las jardineras con
// plantas (el domo de Conteo no lleva ninguna de las dos).
export default function Plaza({ id, pad = true, planters = true }) {
  const m = useMemo(() => {
    const css = readCssVar
    return {
      floor: new MeshPhysicalMaterial({
        map: tileTexture(),
        color: css('--plaza-tile'),
        // mate: casi sin laca, para que no deslumbre ni refleje el cielo
        roughness: 0.45,
        clearcoat: 0.2,
        clearcoatRoughness: 0.4,
      }),
      // recortado al domo: las puntas de los arcos no se salen del vidrio
      white: clipToDome(new MeshPhysicalMaterial({ color: css('--plaza-floor'), roughness: 0.35, clearcoat: 0.35 }), id),
      grass: new MeshStandardMaterial({ color: css('--plaza-grass'), roughness: 0.9 }),
      glowAqua: new MeshBasicMaterial({ color: css('--plaza-glow-aqua'), toneMapped: false }),
      glowLime: new MeshBasicMaterial({ color: css('--plaza-glow-lime'), toneMapped: false }),
    }
  }, [id])

  const planterShapes = useMemo(
    () => PLANTERS.arcs.map(([from, to]) => ringSector(PLANTERS.inner, PLANTERS.outer, from, to)),
    [],
  )

  return (
    <group>
      {/* Terraza blanca con baldosas */}
      <mesh position={[0, T, 0]} rotation={[-Math.PI / 2, 0, 0]} material={m.floor} receiveShadow>
        <circleGeometry args={[PLAZA.floor, 96]} />
      </mesh>
      {/* Borde de la terraza, que baja hacia el agua */}
      <mesh position={[0, T - 0.08, 0]} material={m.white} receiveShadow>
        <cylinderGeometry args={[PLAZA.floor, PLAZA.floor, 0.18, 96, 1, true]} />
      </mesh>

      {/* Base del auto: dos escalones bajos y la base con aros aqua y lima */}
      {pad && (
      <>
      {PLAZA.steps.map(([radius, height]) => (
        <mesh key={radius} position={[0, T + height / 2, 0]} material={m.white} castShadow receiveShadow>
          <cylinderGeometry args={[radius, radius, height, 72]} />
        </mesh>
      ))}
      <mesh position={[0, T + 0.2, 0]} material={m.white} castShadow receiveShadow>
        <cylinderGeometry args={[PAD_RADIUS, PAD_RADIUS, 0.4, 72]} />
      </mesh>
      <mesh position={[0, T + 0.41, 0]} rotation={[Math.PI / 2, 0, 0]} material={m.glowAqua}>
        <torusGeometry args={[PAD_RADIUS - 0.3, 0.05, 6, 72]} />
      </mesh>
      <mesh position={[0, T + 0.25, 0]} rotation={[Math.PI / 2, 0, 0]} material={m.glowLime}>
        <torusGeometry args={[PAD_RADIUS + 0.02, 0.04, 6, 72]} />
      </mesh>
      </>
      )}

      {/* Jardineras curvas: borde blanco y pasto encima */}
      {planters && planterShapes.map((shape, i) => (
        <group key={i} rotation={[-Math.PI / 2, 0, 0]} position={[0, T, 0]}>
          <mesh material={m.white} castShadow receiveShadow>
            <extrudeGeometry
              args={[shape, { depth: PLANTERS.height, bevelEnabled: true, bevelSize: 0.08, bevelThickness: 0.08, bevelSegments: 2, curveSegments: 32 }]}
            />
          </mesh>
          <mesh position={[0, 0, PLANTERS.height + 0.09]} material={m.grass} receiveShadow>
            <shapeGeometry args={[ringSector(PLANTERS.inner + 0.2, PLANTERS.outer - 0.2, PLANTERS.arcs[i][0] + 0.02, PLANTERS.arcs[i][1] - 0.02), 32]} />
          </mesh>
        </group>
      ))}
      {planters && <Plants />}

      {/* Dos arcos blancos detrás de los pedestales, de cara a la entrada */}
      {PLAZA.arches.map((z) => (
        <mesh key={z} position={[PLAZA.archX, T, z]} rotation={[0, Math.PI / 2, 0]} material={m.white} castShadow>
          <torusGeometry args={[PLAZA.archRadius, 0.28, 12, 48, Math.PI]} />
        </mesh>
      ))}
    </group>
  )
}

useGLTF.preload(TROPICAL)
useGLTF.preload(FERN)
