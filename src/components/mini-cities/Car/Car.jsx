import { useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import { useGLTF } from '@react-three/drei'
import {
  AdditiveBlending,
  Box3,
  CanvasTexture,
  Color,
  MeshBasicMaterial,
  MeshPhysicalMaterial,
  Vector2,
  Vector3,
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

// Cromo plateado, para los detalles y los rines.
const chrome = (color) =>
  new MeshPhysicalMaterial({
    color: new Color(color),
    metalness: 0.9,
    roughness: 0.15,
    envMapIntensity: 1.2,
  })

// Pintura de dos tonos, como el auto de la referencia: blanco perla arriba,
// aqua brillante abajo y una franja lima entre los dos. Laca brillante encima.
// El tono depende de la altura del punto dentro del auto: `range` es la altura
// mínima y máxima de la carrocería, medida desde el origen de cada pieza.
const twoTonePaint = ({ top, bottom, stripe, range }) => {
  const material = new MeshPhysicalMaterial({
    color: new Color(top),
    metalness: 0.2,
    roughness: 0.12,
    clearcoat: 1,
    clearcoatRoughness: 0.08,
    envMapIntensity: 0.6,
  })
  material.onBeforeCompile = (shader) => {
    shader.uniforms.uTop = { value: new Color(top) }
    shader.uniforms.uBottom = { value: new Color(bottom) }
    shader.uniforms.uStripe = { value: new Color(stripe) }
    shader.uniforms.uRange = { value: range }
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nvarying float vCarH;')
      .replace(
        '#include <begin_vertex>',
        `#include <begin_vertex>
        // altura sobre el origen de la pieza, sin la escala del mundo
        vec4 carW = modelMatrix * vec4(position, 1.0);
        float carS = length(modelMatrix[1].xyz);
        vCarH = (carW.y - modelMatrix[3].y) / carS;`,
      )
    shader.fragmentShader = shader.fragmentShader
      .replace(
        '#include <common>',
        '#include <common>\nuniform vec3 uTop;\nuniform vec3 uBottom;\nuniform vec3 uStripe;\nuniform vec2 uRange;\nvarying float vCarH;',
      )
      .replace(
        '#include <color_fragment>',
        `#include <color_fragment>
        float t = (vCarH - uRange.x) / (uRange.y - uRange.x); // 0 abajo, 1 arriba
        vec3 paint = mix(uBottom, uTop, smoothstep(0.6, 0.64, t));
        float band = smoothstep(0.56, 0.575, t) * (1.0 - smoothstep(0.61, 0.625, t));
        diffuseColor.rgb = mix(paint, uStripe, band);`,
      )
  }
  material.customProgramCacheKey = () => 'car-two-tone'
  return material
}

// Vidrio de color, liso y con un poco de brillo propio para que se vea claro.
const tintedGlass = (color) =>
  new MeshPhysicalMaterial({
    color: new Color(color),
    emissive: new Color(color),
    emissiveIntensity: 0.12,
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
    const copy = scene.clone()
    // alto de la carrocería, medido desde el origen de cada pieza (ver twoTonePaint)
    let low = Infinity
    let high = -Infinity
    copy.updateMatrixWorld(true)
    copy.traverse((node) => {
      if (!node.isMesh || node.material.name !== 'Red_Chasis') return
      const box = new Box3().setFromObject(node)
      const origin = new Vector3().setFromMatrixPosition(node.matrixWorld)
      low = Math.min(low, box.min.y - origin.y)
      high = Math.max(high, box.max.y - origin.y)
    })
    const body = twoTonePaint({
      top: readCssVar('--car-body-color'),
      bottom: readCssVar('--car-lower-color'),
      stripe: readCssVar('--car-stripe-color'),
      range: new Vector2(low, high),
    })
    const roof = twoTonePaint({
      top: readCssVar('--car-body-color'),
      bottom: readCssVar('--car-body-color'),
      stripe: readCssVar('--car-body-color'),
      range: new Vector2(low, high),
    })
    const trim = chrome(readCssVar('--car-trim-color'))
    // rines plateados, empujados un poco hacia la cámara para que no peleen
    // con la llanta en los mismos píxeles (eso hacía que parpadearan)
    const rims = chrome(readCssVar('--car-trim-color'))
    rims.polygonOffset = true
    rims.polygonOffsetFactor = -1
    rims.polygonOffsetUnits = -1
    const lights = new MeshBasicMaterial({
      color: readCssVar('--car-light-color'),
      toneMapped: false,
    })
    const glass = tintedGlass(readCssVar('--car-glass-color'))
    const byName = {
      Red_Chasis: body,
      Roof_Black: roof,
      Metalic: trim,
      grey: rims,
      red_light: lights,
      glass,
    }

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
