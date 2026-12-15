import { useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import { Billboard, useGLTF } from '@react-three/drei'
import {
  Box3,
  CapsuleGeometry,
  Group,
  Matrix4,
  MeshBasicMaterial,
  MeshPhysicalMaterial,
  Vector3,
} from 'three'
import {
  DECOR,
  GROUND_TOP,
  PEDESTAL_HEIGHT,
  PEDESTAL_RADIUS,
} from '../../../data/conductoresDecor.js'
import { softShadowMaterial } from '../../../utils/softShadow.js'
import { readCssVar } from '../../../utils/cssVar.js'
import { makeGel } from '../../../shaders/jelly.js'
import Floating from '../../common/Floating/Floating.jsx'
import { domeClock } from './domeClock.js'
import Text from '../../common/SafeText/SafeText.jsx'
import Dome from './Dome.jsx'
import DomeInterior from './DomeInterior.jsx'
import './ConductoresDecor.css'

// Ciudad de PLIS (App Conductores): un domo que por dentro es un mundo
// Frutiger Aero (ver Dome.jsx), con el auto al centro y tres piezas que flotan
// sobre pedestales perla detrás de él: el celular, el pin de mapa de gelatina
// y el volante. Pocos elementos, para que cada uno se luzca.

const FLOAT_HEIGHT = 4.6 // altura a la que flotan las piezas, sobre el pedestal
const HOVER_SCALE = 1.08
const FONT_FILE = '/fonts/poppins-600.woff'

// Modelos: el celular (PSX Style Flip Phone, wooolvie, CC-BY-4.0) y el pin de
// mapa (maherqassem87, Sketchfab).
const PHONE = { file: '/models/celular.glb', height: 4 }
const PIN = { file: '/models/pin.glb', height: 3.4, thickness: 2.8 }

// El celular viene inclinado. Estos ejes (sacados de la tapa del modelo) lo
// enderezan: el largo de la tapa queda vertical y la pantalla mira hacia +Z.
const PHONE_BASIS = new Matrix4()
  .makeBasis(
    new Vector3(-0.806, 0.277, -0.523),
    new Vector3(0.04, 0.907, 0.419),
    new Vector3(0.59, 0.317, -0.742),
  )
  .transpose()

// Escala un objeto para que mida `height` de alto y lo centra en su origen.
const fitToHeight = (object, height) => {
  const box = new Box3().setFromObject(object)
  const size = box.getSize(new Vector3())
  const center = box.getCenter(new Vector3())
  const scale = height / size.y
  object.scale.multiplyScalar(scale)
  object.position.copy(center).multiplyScalar(-scale)
  const wrapper = new Group()
  wrapper.add(object)
  return wrapper
}

// Copia el celular, lo endereza, lo escala a PHONE.height y lo centra en su origen.
const fitPhone = (scene) => {
  const inner = scene.clone()
  // El archivo trae dos celulares; solo se deja el abierto (Top y Bottom). Al
  // cargarlo, three quita los puntos de los nombres: "Top.001" queda "Top001".
  inner.getObjectByName('Top001')?.removeFromParent()
  inner.getObjectByName('Bottom001')?.removeFromParent()
  inner.traverse((o) => {
    if (o.isMesh) o.castShadow = true
  })
  const upright = new Group()
  upright.quaternion.setFromRotationMatrix(PHONE_BASIS)
  upright.add(inner)
  return fitToHeight(upright, PHONE.height)
}

// Pin de mapa (modelo de maherqassem87, Sketchfab): viene de pie, de frente a
// +Z y muy delgado; se engruesa (escala en Z) para que se vea macizo y se pinta
// de verde gelatina.
const fitPin = (scene, shell) => {
  const pin = scene.clone()
  pin.traverse((o) => {
    if (!o.isMesh) return
    o.material = shell
    o.castShadow = true
  })
  const thick = new Group()
  thick.add(pin)
  thick.scale.set(1, 1, PIN.thickness)
  return fitToHeight(thick, PIN.height)
}

// Caja de la geometría del pin, en sus propias medidas (para el degradado).
const pinBox = (scene) => {
  const box = new Box3()
  scene.traverse((o) => {
    if (!o.isMesh) return
    o.geometry.computeBoundingBox()
    box.union(o.geometry.boundingBox)
  })
  return box
}

// Hacia dónde girar algo en (x, z) para que su +Z mire al centro.
const faceCenter = (x, z) => Math.atan2(-x, -z)
const flat = [Math.PI / 2, 0, 0] // para acostar un anillo en el piso

// Agranda un poco lo que tiene adentro cuando el mouse pasa por encima.
function HoverScale({ children }) {
  const ref = useRef(null)
  const hovered = useRef(false)
  useFrame((_, delta) => {
    const target = hovered.current ? HOVER_SCALE : 1
    const s = ref.current.scale.x + (target - ref.current.scale.x) * Math.min(1, delta * 10)
    ref.current.scale.setScalar(s)
  })
  return (
    <group
      ref={ref}
      onPointerOver={(e) => {
        e.stopPropagation()
        hovered.current = true
      }}
      onPointerOut={() => {
        hovered.current = false
      }}
    >
      {children}
    </group>
  )
}

// Luz que sale del piso: una mancha redonda aditiva apoyada sobre él.
function Label({ text, m, position }) {
  const length = text.length * 0.25 + 0.4 // largo del tramo recto de la barrita
  // Barrita de gel aqua, como el ícono de burbuja de chat: cápsula redonda,
  // aqua claro arriba y al centro, más profundo en los bordes y un brillo
  // blanco arriba. Cada etiqueta tiene su propio material porque el degradado
  // se calcula con el tamaño de la barrita.
  const { geometry, material } = useMemo(() => {
    const geo = new CapsuleGeometry(BAR_RADIUS, length, 8, 24)
    geo.rotateZ(Math.PI / 2) // acostada
    geo.computeBoundingBox()
    const mat = makeGel(
      // sin laca ni reflejo del cielo: eso dejaba manchas oscuras
      new MeshPhysicalMaterial({ roughness: 0.35, envMapIntensity: 0.15 }),
      { light: m.barLight, deep: m.barDeep, glow: m.barGlow, box: geo.boundingBox.clone(), up: 'y', bar: true },
    )
    return { geometry: geo, material: mat }
  }, [length, m])
  return (
    <Billboard position={position}>
      {/* aplanada al frente, para que se lea como botón */}
      <mesh geometry={geometry} material={material} scale={[1, 1, 0.45]} />
      <Text
        font={FONT_FILE}
        fontSize={0.36}
        color="#ffffff"
        outlineWidth={0.03}
        outlineColor={m.barText}
        position={[0, -0.01, BAR_RADIUS * 0.45 + 0.02]}
        anchorX="center"
        anchorY="middle"
      >
        {text}
      </Text>
    </Billboard>
  )
}
const BAR_RADIUS = 0.4

// Pedestal perla bajo con una tapa de vidrio aqua; encima flota la pieza,
// con su etiqueta. Al pasar el mouse la pieza crece un poco.
function Pedestal({ spot, m, labelHeight, phase, children, extra }) {
  const { x, z, label } = spot
  const top = PEDESTAL_HEIGHT
  return (
    <group position={[x, GROUND_TOP, z]}>
      <mesh position={[0, 0.01, 0]} rotation={[-Math.PI / 2, 0, 0]} material={m.groundShadow}>
        <planeGeometry args={[PEDESTAL_RADIUS * 3.2, PEDESTAL_RADIUS * 3.2]} />
      </mesh>
      <mesh position={[0, top / 2, 0]} material={m.pearl} castShadow receiveShadow>
        <cylinderGeometry args={[PEDESTAL_RADIUS * 0.9, PEDESTAL_RADIUS, top, 40]} />
      </mesh>
      <mesh position={[0, top + 0.04, 0]} material={m.glassCap}>
        <cylinderGeometry args={[PEDESTAL_RADIUS * 0.9, PEDESTAL_RADIUS * 0.9, 0.08, 40]} />
      </mesh>
      {extra}
      <Floating position={[0, top + FLOAT_HEIGHT, 0]} amplitude={0.12} speed={0.8} phase={phase} clock={domeClock}>
        <HoverScale>
          <group rotation={[0, faceCenter(x, z), 0]}>{children}</group>
        </HoverScale>
      </Floating>
      <Label text={label} m={m} position={[0, top + FLOAT_HEIGHT + labelHeight, 0]} />
    </group>
  )
}

// Onda que sale de la tapa bajo el pin, cada vez más grande y transparente.
function Ripple({ color }) {
  const ref = useRef(null)
  const material = useMemo(
    () => new MeshBasicMaterial({ color, transparent: true, toneMapped: false, depthWrite: false }),
    [color],
  )
  useFrame(() => {
    const t = (domeClock.time * 0.6) % 1
    ref.current.scale.setScalar(0.6 + t * 1.6)
    ref.current.material.opacity = 0.9 * (1 - t)
  })
  return (
    <mesh ref={ref} position={[0, PEDESTAL_HEIGHT + 0.08, 0]} rotation={flat} material={material}>
      <torusGeometry args={[PEDESTAL_RADIUS * 0.6, 0.04, 6, 48]} />
    </mesh>
  )
}

// Volante: aro delgado blanco perla con dos tramos de acrílico lima a los
// lados (donde van las manos), tres rayos plateados y el centro cromado con la
// "P" de PLIS.
const RING = 1.5
const TUBE = 0.13
function Wheel({ m }) {
  const spokes = [0, Math.PI, -Math.PI / 2] // derecha, izquierda y abajo
  return (
    <group>
      <mesh material={m.glossWhite} castShadow>
        <torusGeometry args={[RING, TUBE, 16, 64]} />
      </mesh>
      {/* agarres lima: un poco más gruesos, encima del aro blanco */}
      {[0, Math.PI].map((angle) => (
        <mesh key={angle} rotation={[0, 0, angle - 0.5]} material={m.wheelGrip}>
          <torusGeometry args={[RING, TUBE * 1.25, 16, 24, 1]} />
        </mesh>
      ))}
      {spokes.map((angle) => (
        <group key={angle} rotation={[0, 0, angle]}>
          <mesh position={[0.85, 0, -0.12]} rotation={[0, 0.2, 0]} material={m.silver} castShadow>
            <boxGeometry args={[1.2, angle === -Math.PI / 2 ? 0.26 : 0.2, 0.08]} />
          </mesh>
        </group>
      ))}
      <mesh position={[0, 0, -0.22]} rotation={[Math.PI / 2, 0, 0]} material={m.silver}>
        <cylinderGeometry args={[0.5, 0.56, 0.24, 40]} />
      </mesh>
      <mesh position={[0, 0, -0.09]} rotation={[Math.PI / 2, 0, 0]} material={m.glossWhite}>
        <cylinderGeometry args={[0.32, 0.32, 0.03, 40]} />
      </mesh>
      <Text font={FONT_FILE} fontSize={0.36} color={m.logoText} position={[0, 0.01, -0.07]} anchorX="center" anchorY="middle">
        P
      </Text>
    </group>
  )
}

export default function ConductoresDecor() {
  const phoneScene = useGLTF(PHONE.file).scene
  const pinScene = useGLTF(PIN.file).scene

  const m = useMemo(() => {
    const css = readCssVar
    const glossy = (color, extra = {}) =>
      new MeshPhysicalMaterial({ color: css(color), roughness: 0.2, metalness: 0.1, clearcoat: 1, ...extra })
    const materials = {
      pearl: glossy('--decor-pearl-color', { roughness: 0.15 }),
      glassCap: glossy('--decor-glass-cap', { transparent: true, opacity: 0.55, roughness: 0.05 }),
      pinShell: makeGel(
        glossy('--decor-pin-color', { roughness: 0.15, metalness: 0, clearcoat: 1, clearcoatRoughness: 0.05, envMapIntensity: 0.4 }),
        {
          light: css('--decor-pin-light'),
          deep: css('--decor-pin-color'),
          glow: css('--decor-pin-glow'),
          box: pinBox(pinScene),
          up: '-z', // en la geometría del pin, arriba es -Z
        },
      ),
      glossWhite: glossy('--decor-pearl-color', { roughness: 0.1 }),
      // agarres del volante: acrílico lima translúcido
      wheelGrip: glossy('--decor-wheel-grip', { roughness: 0.08, metalness: 0, transparent: true, opacity: 0.8 }),
      // centro y rayos del volante: metal plateado cepillado
      silver: glossy('--decor-wheel-silver', { metalness: 0.85, roughness: 0.2 }),
      logoText: css('--decor-wheel-grip'),
      groundShadow: softShadowMaterial(css('--decor-shadow-color'), 0.42),
      barLight: css('--decor-bar-light'),
      barDeep: css('--decor-bar-deep'),
      barGlow: css('--decor-bar-glow'),
      barText: css('--decor-bar-text'),
      pinRipple: css('--decor-pin-color'),
    }
    return {
      ...materials,
      phone: fitPhone(phoneScene),
      pin: fitPin(pinScene, materials.pinShell),
    }
  }, [phoneScene, pinScene])

  const { phone, pin, wheel } = DECOR

  return (
    <group name="conductores-decor">
      <Dome id="app-conductores" leader />
      <DomeInterior id="app-conductores">

      <Pedestal spot={phone} m={m} labelHeight={2.7} phase={0}>
        <primitive object={m.phone} />
      </Pedestal>
      <Pedestal spot={pin} m={m} labelHeight={2.3} phase={1} extra={<Ripple color={m.pinRipple} />}>
        <primitive object={m.pin} />
      </Pedestal>
      <Pedestal spot={wheel} m={m} labelHeight={2.6} phase={2}>
        <Wheel m={m} />
      </Pedestal>
      </DomeInterior>
    </group>
  )
}

for (const { file } of [PHONE, PIN]) useGLTF.preload(file)
