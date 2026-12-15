import { useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import { Billboard, RoundedBox, useGLTF } from '@react-three/drei'
import { Box3, DoubleSide, Group, Matrix4, MeshBasicMaterial, MeshPhysicalMaterial, Vector3 } from 'three'
import {
  DECOR,
  GROUND_TOP,
  PEDESTAL_HEIGHT,
  PEDESTAL_RADIUS,
} from '../../../data/conductoresDecor.js'
import { readCssVar } from '../../../utils/cssVar.js'
import { makeJelly } from '../../../shaders/jelly.js'
import Floating from '../../common/Floating/Floating.jsx'
import { domeClock } from './domeClock.js'
import Text from '../../common/SafeText/SafeText.jsx'
import Dome from './Dome.jsx'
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
const CORE_SCALE = 0.62 // tamaño del pin brillante de adentro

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
const fitPin = (scene, shell, coreMaterial) => {
  const pin = scene.clone()
  pin.traverse((o) => {
    if (!o.isMesh) return
    o.material = shell
    o.castShadow = false
  })
  // Gelatina: un pin más pequeño y brillante dentro del de vidrio verde, que
  // da la sensación de profundidad sin pagar un material de transmisión.
  const center = new Box3().setFromObject(pin).getCenter(new Vector3())
  const core = scene.clone()
  core.traverse((o) => {
    if (o.isMesh) o.material = coreMaterial
  })
  core.scale.setScalar(CORE_SCALE)
  core.position.copy(center).multiplyScalar(1 - CORE_SCALE)
  const thick = new Group()
  thick.add(pin, core)
  thick.scale.set(1, 1, PIN.thickness)
  return fitToHeight(thick, PIN.height)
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
  const width = text.length * 0.27 + 0.9
  return (
    <Billboard position={position}>
      <RoundedBox args={[width, 0.75, 0.06]} radius={0.03} smoothness={2} material={m.labelPill} />
      <Text font={FONT_FILE} fontSize={0.38} color={m.labelText} position={[0, 0, 0.05]} anchorX="center" anchorY="middle">
        {text}
      </Text>
    </Billboard>
  )
}

// Pedestal perla bajo con una tapa de vidrio aqua; encima flota la pieza,
// con su etiqueta. Al pasar el mouse la pieza crece un poco.
function Pedestal({ spot, m, labelHeight, phase, children, extra }) {
  const { x, z, label } = spot
  const top = PEDESTAL_HEIGHT
  return (
    <group position={[x, GROUND_TOP, z]}>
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

// Volante deportivo: aro grueso perla con la marca cian de las 12, tres rayos
// cian que bajan hacia el centro (como un plato) y el centro con el logo de
// PLIS que brilla.
function Wheel({ m }) {
  const spokes = [0, Math.PI, -Math.PI / 2] // derecha, izquierda y abajo
  return (
    <group>
      <mesh material={m.glossWhite} castShadow>
        <torusGeometry args={[1.5, 0.3, 16, 48]} />
      </mesh>
      <mesh position={[0, 1.5, 0]} material={m.wheelAccent}>
        <boxGeometry args={[0.3, 0.66, 0.66]} />
      </mesh>
      {spokes.map((angle) => (
        <group key={angle} rotation={[0, 0, angle]}>
          <mesh position={[0.82, 0, -0.18]} rotation={[0, 0.35, 0]} material={m.wheelAccent} castShadow>
            <boxGeometry args={[1.25, angle === -Math.PI / 2 ? 0.42 : 0.32, 0.16]} />
          </mesh>
        </group>
      ))}
      <mesh position={[0, 0, -0.32]} rotation={[Math.PI / 2, 0, 0]} material={m.glossWhite}>
        <cylinderGeometry args={[0.62, 0.62, 0.36, 32]} />
      </mesh>
      <mesh position={[0, 0, -0.12]} rotation={[Math.PI / 2, 0, 0]} material={m.routePink}>
        <cylinderGeometry args={[0.42, 0.42, 0.04, 32]} />
      </mesh>
      <Text font={FONT_FILE} fontSize={0.42} color="#ffffff" position={[0, 0.01, -0.09]} anchorX="center" anchorY="middle">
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
    const glow = (color, extra = {}) => new MeshBasicMaterial({ color: css(color), toneMapped: false, ...extra })
    const materials = {
      pearl: glossy('--decor-pearl-color', { roughness: 0.15 }),
      glassCap: glossy('--decor-glass-cap', { transparent: true, opacity: 0.55, roughness: 0.05 }),
      pinShell: makeJelly(
        glossy('--decor-pin-color', {
          transparent: true,
          opacity: 0.6,
          roughness: 0.04,
          metalness: 0,
          clearcoatRoughness: 0.03,
          ior: 1.45,
          emissive: css('--decor-pin-color'),
          emissiveIntensity: 0.3,
          envMapIntensity: 2.4,
          side: DoubleSide,
          depthWrite: false,
        }),
        { rim: css('--decor-pin-rim') },
      ),
      pinCore: glow('--decor-pin-core'),
      glossWhite: glossy('--decor-pearl-color', { roughness: 0.1 }),
      wheelAccent: glossy('--decor-wheel-accent', { roughness: 0.1, metalness: 0.3 }),
      routePink: glow('--decor-logo-color'),
      labelPill: new MeshPhysicalMaterial({ color: '#ffffff', transparent: true, opacity: 0.85, roughness: 0.3 }),
      labelText: css('--decor-label-text'),
      pinRipple: css('--decor-pin-color'),
    }
    return {
      ...materials,
      phone: fitPhone(phoneScene),
      pin: fitPin(pinScene, materials.pinShell, materials.pinCore),
    }
  }, [phoneScene, pinScene])

  const { phone, pin, wheel } = DECOR

  return (
    <group name="conductores-decor">
      <Dome />

      <Pedestal spot={phone} m={m} labelHeight={2.7} phase={0}>
        <primitive object={m.phone} />
      </Pedestal>
      <Pedestal spot={pin} m={m} labelHeight={2.3} phase={1} extra={<Ripple color={m.pinRipple} />}>
        <primitive object={m.pin} />
      </Pedestal>
      <Pedestal spot={wheel} m={m} labelHeight={2.6} phase={2}>
        <Wheel m={m} />
      </Pedestal>
    </group>
  )
}

for (const { file } of [PHONE, PIN]) useGLTF.preload(file)
