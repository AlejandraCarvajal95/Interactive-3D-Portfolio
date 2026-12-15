import { useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import { useGLTF } from '@react-three/drei'
import {
  AdditiveBlending,
  CanvasTexture,
  Color,
  MeshBasicMaterial,
  MeshPhysicalMaterial,
} from 'three'
import { readCssVar } from '../../../utils/cssVar.js'
import Floating from '../../common/Floating/Floating.jsx'
import { domeClock, domeDelta } from '../ConductoresDecor/domeClock.js'
import './Car.css'

const MODEL_FILE = '/models/auto.glb'
// El modelo mide unos 6.6 de largo. Con esta escala (dentro de la ciudad, que ya
// va a 0.8) el auto mide cerca de 7: el visitante lo ve del tamaño de un auto.
const MODEL_SCALE = 1.3
const SPIN_SPEED = 0.35 // radianes por segundo
const WHEEL_BOTTOM = 0.367 // lo que baja el modelo bajo su origen (las llantas)

// Cromo: metal liso que refleja el cielo, con brillo iridiscente rosa y azul.
const chrome = (color) =>
  new MeshPhysicalMaterial({
    color: new Color(color),
    metalness: 1,
    roughness: 0.04,
    iridescence: 1,
    iridescenceIOR: 1.6,
    envMapIntensity: 3,
  })

// Pintura metalizada con laca, apenas iridiscente.
const paint = (color) =>
  new MeshPhysicalMaterial({
    color: new Color(color),
    // Laca brillante como los sofás verdes de la referencia: poco metal (manda
    // el color, no el reflejo del cielo), una capa de laca muy lisa encima y un
    // viso azul que aparece al girar (sheen).
    metalness: 0.2,
    roughness: 0.12,
    clearcoat: 1,
    clearcoatRoughness: 0.02,
    sheen: 0.25,
    sheenColor: new Color('#4aa8ff'),
    sheenRoughness: 0.3,
    // poco reflejo del cielo de afuera (rosado): si no, lava el verde
    envMapIntensity: 0.45,
  })

// Vidrio de color, liso y con un poco de brillo propio para que se vea claro.
const tintedGlass = (color) =>
  new MeshPhysicalMaterial({
    color: new Color(color),
    emissive: new Color(color),
    emissiveIntensity: 0.35,
    metalness: 0.2,
    roughness: 0.05,
    clearcoat: 1,
  })

// Mancha de luz redonda que se desvanece hacia el borde (para la luz de abajo).
const glowTexture = () => {
  const canvas = document.createElement('canvas')
  canvas.width = 64
  canvas.height = 64
  const ctx = canvas.getContext('2d')
  const gradient = ctx.createRadialGradient(32, 32, 0, 32, 32, 32)
  gradient.addColorStop(0, 'rgba(255,255,255,1)')
  gradient.addColorStop(0.5, 'rgba(255,255,255,0.45)')
  gradient.addColorStop(1, 'rgba(255,255,255,0)')
  ctx.fillStyle = gradient
  ctx.fillRect(0, 0, 64, 64)
  return new CanvasTexture(canvas)
}

// Pone el auto de Sketchfab (David Sirera, "Dodge Charger") con el estilo de la
// web: el modelo viene con colores lisos y se cambian por nombre de material.
export default function Car({ position }) {
  const { scene } = useGLTF(MODEL_FILE)

  const model = useMemo(() => {
    const body = paint(readCssVar('--car-body-color'))
    const trim = chrome(readCssVar('--car-trim-color'))
    const glow = new MeshBasicMaterial({
      color: readCssVar('--car-glow-color'),
      toneMapped: false,
    })
    const lights = new MeshBasicMaterial({
      color: readCssVar('--car-light-color'),
      toneMapped: false,
    })
    const glass = tintedGlass(readCssVar('--car-glass-color'))
    const byName = {
      Red_Chasis: body,
      Roof_Black: body,
      Metalic: trim,
      grey: glow,
      red_light: lights,
      glass,
    }

    const copy = scene.clone()
    copy.traverse((node) => {
      if (!node.isMesh) return
      node.castShadow = true
      node.material = byName[node.material.name] ?? node.material
    })
    return copy
  }, [scene])

  const underglow = useMemo(
    () =>
      new MeshBasicMaterial({
        color: readCssVar('--car-underglow-color'),
        map: glowTexture(),
        transparent: true,
        blending: AdditiveBlending,
        depthWrite: false,
        toneMapped: false,
      }),
    [],
  )

  // Gira despacio sobre el pedestal, solo dentro del domo (domeClock); se
  // toca la referencia, sin setState.
  const turntable = useRef(null)
  useFrame((_, delta) => {
    turntable.current.rotation.y += domeDelta(delta) * SPIN_SPEED
  })

  const [x, y, z] = position
  return (
    <Floating
      position={[x, y + WHEEL_BOTTOM * MODEL_SCALE + 0.15, z]}
      amplitude={0.08}
      speed={0.9}
      clock={domeClock}
    >
      <group ref={turntable}>
        <primitive object={model} scale={MODEL_SCALE} />
        {/* Neón bajo el auto, sobre la tapa de la base */}
        <mesh
          position={[0, -(WHEEL_BOTTOM * MODEL_SCALE + 0.15) + 0.06, 0]}
          rotation={[-Math.PI / 2, 0, 0]}
          material={underglow}
        >
          <planeGeometry args={[10, 5]} />
        </mesh>
      </group>
    </Floating>
  )
}

useGLTF.preload(MODEL_FILE)
