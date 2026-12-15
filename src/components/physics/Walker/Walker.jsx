import { useEffect, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import { useKeyboardControls } from '@react-three/drei'
import { CapsuleCollider, RigidBody } from '@react-three/rapier'
import { MathUtils } from 'three'
import {
  EYE_HEIGHT,
  FOCUS_MARGIN,
  FOCUS_SMOOTHING,
  FRAME_HEIGHT,
  FRAME_WIDTH,
  JUMP_IMPULSE,
  DRAG_SENSITIVITY,
  LOOK_MAX_PITCH,
  LOOK_SMOOTHING,
  LOOK_START_PITCH,
  NAV_ACCEL,
  NAV_EDGE_MARGIN,
  NAV_MAX_DELTA,
  NAV_MAX_Z,
  NAV_MIN_Z,
  NAV_SMOOTHING,
  NAV_SPEED,
  NAV_START_Z,
  NAV_STRAFE_SPEED,
  ROAD_THICKNESS,
  ROAD_WIDTH,
  ROAD_Y,
  TURN_SPEED,
  WALKER_HALF_HEIGHT,
  WALKER_RADIUS,
  WALKWAY_HALF_WIDTH,
} from '../../../constants.js'
import { PROJECTS, sideSign } from '../../../data/projects.js'
import { useNavigationInput } from '../../../hooks/useNavigationInput.js'

// Altura del centro del cuerpo cuando está parado sobre la carretera.
const REST_Y = ROAD_Y + ROAD_THICKNESS / 2 + WALKER_HALF_HEIGHT + WALKER_RADIUS
// La cámara va por encima del cuerpo, a la altura de los ojos.
const EYE_OFFSET = EYE_HEIGHT - REST_Y

// Hasta dónde puede llegar el centro del cuerpo antes de detenerse solo, a un
// margen de las paredes.
const MIN_Z = NAV_MIN_Z + WALKER_RADIUS + NAV_EDGE_MARGIN
const MAX_Z = NAV_MAX_Z - WALKER_RADIUS - NAV_EDGE_MARGIN
const MAX_X = ROAD_WIDTH / 2 - WALKER_RADIUS - NAV_EDGE_MARGIN
// Si el cuerpo baja tanto por debajo de la carretera, se cayó del mapa.
const FALL_LIMIT = 3

// ¿El visitante está frente a la entrada del camino de una ciudad, en el lado
// `sign` (-1 izquierda, +1 derecha)? Ahí la pared de la carretera está abierta.
const atWalkway = (sign, z) =>
  PROJECTS.some(
    (project) =>
      sideSign(project.side) === sign &&
      Math.abs(z - project.z) < WALKWAY_HALF_WIDTH - WALKER_RADIUS,
  )

// El visitante: un cuerpo físico (RigidBody dinámico) con una cápsula. Las
// paredes de RoadColliders no lo dejan salir de la carretera. La cámara sigue
// al cuerpo con suavizado (lerp).
//
// Regla de la física (Sesión 7): nunca se cambia la posición del cuerpo a mano;
// se le da una velocidad (setLinvel) o un impulso (applyImpulse).
//
// focusProject: el proyecto cuyo panel se está enfocando, o null. Mientras hay
// uno, el cuerpo se queda quieto y la cámara va frente a su panel. Si el
// visitante intenta moverse, avisa con onLeaveFocus; al soltar el enfoque, la
// cámara vuelve sola al cuerpo y a la vista que tenía.
export default function Walker({
  followCamera = true,
  focusProject = null,
  onLeaveFocus,
}) {
  const body = useRef(null)
  const velocity = useRef({ x: 0, z: 0 })
  // Hacia dónde se mira: giro a los lados (yaw) e inclinación (pitch), en
  // radianes. `view` es el giro que muestra la cámara; sigue a `look` con
  // suavizado.
  // Último punto firme sobre la carretera, para volver si algo falla.
  const lastSafe = useRef([0, REST_Y + 0.02, NAV_START_Z])
  const look = useRef({ yaw: 0, pitch: LOOK_START_PITCH })
  const view = useRef({ yaw: 0, pitch: LOOK_START_PITCH })
  const readInput = useNavigationInput()
  const [subscribeKeys] = useKeyboardControls()

  // Salto: solo si está apoyado (no sube ni baja). El `true` despierta el
  // cuerpo si Rapier lo había dormido.
  useEffect(
    () =>
      subscribeKeys(
        (state) => state.jump,
        (pressed) => {
          const rigidBody = body.current
          if (pressed && rigidBody && Math.abs(rigidBody.linvel().y) < 0.1) {
            rigidBody.applyImpulse({ x: 0, y: JUMP_IMPULSE, z: 0 }, true)
          }
        },
      ),
    [subscribeKeys],
  )

  useFrame((state, frameDelta) => {
    const rigidBody = body.current
    if (!rigidBody) return

    // Si el navegador pausó la animación (otra pestaña, un tirón), el tiempo
    // entre fotogramas puede ser enorme: se limita para que nada salte.
    const delta = Math.min(frameDelta, NAV_MAX_DELTA)

    // La entrada se lee siempre (así la rueda y el arrastre no se acumulan),
    // pero mientras se enfoca un panel no mueve ni gira nada: moverse suelta
    // el enfoque.
    const input = readInput(delta)
    if (
      focusProject &&
      (input.forward || input.strafe || input.turn || Math.abs(input.wheel) > 0.5)
    ) {
      onLeaveFocus?.()
    }
    const { forward, strafe, turn, dragX, dragY, wheel } = focusProject
      ? { forward: 0, strafe: 0, turn: 0, dragX: 0, dragY: 0, wheel: 0 }
      : input

    // 1. Giro: Q/E o flechas laterales, y arrastre con el clic presionado.
    look.current.yaw -= turn * TURN_SPEED * delta + dragX * DRAG_SENSITIVITY
    look.current.pitch = MathUtils.clamp(
      look.current.pitch - dragY * DRAG_SENSITIVITY,
      -LOOK_MAX_PITCH,
      LOOK_MAX_PITCH,
    )

    // 2. Velocidad pedida según hacia dónde se mira: W/S y la rueda van al
    // frente, A/D de lado. Mirando al frente, "adelante" es -Z.
    const { yaw } = look.current
    const ahead = forward * NAV_SPEED + wheel
    const side = strafe * NAV_STRAFE_SPEED
    const targetX = -Math.sin(yaw) * ahead + Math.cos(yaw) * side
    const targetZ = -Math.cos(yaw) * ahead - Math.sin(yaw) * side

    // 3. Se acerca a esa velocidad poco a poco (arranca y frena suave).
    velocity.current.z = MathUtils.damp(velocity.current.z, targetZ, NAV_ACCEL, delta)
    velocity.current.x = MathUtils.damp(velocity.current.x, targetX, NAV_ACCEL, delta)

    // 3b. Cerca de un límite se frena solo, en vez de empujar contra la pared
    // (empujar y rebotar hacía que la cámara temblara).
    const { x, y, z } = rigidBody.translation()
    const speed = velocity.current

    // Red de seguridad: si el cuerpo se cae del mapa por algún hueco, vuelve al
    // último punto de la carretera en vez de seguir cayendo.
    if (y < REST_Y - FALL_LIMIT) {
      const [safeX, safeY, safeZ] = lastSafe.current
      rigidBody.setTranslation({ x: safeX, y: safeY, z: safeZ }, true)
      rigidBody.setLinvel({ x: 0, y: 0, z: 0 }, true)
      speed.x = 0
      speed.z = 0
      return
    }
    if (Math.abs(x) < ROAD_WIDTH / 2 && Math.abs(y - REST_Y) < 0.5) lastSafe.current = [x, y, z]
    if ((z <= MIN_Z && speed.z < 0) || (z >= MAX_Z && speed.z > 0)) speed.z = 0
    // A los lados solo se frena sobre la carretera y fuera de la entrada de un
    // camino: por ahí se sale hacia la ciudad.
    const onRoad = Math.abs(x) < ROAD_WIDTH / 2
    if (onRoad && x <= -MAX_X && speed.x < 0 && !atWalkway(-1, z)) speed.x = 0
    if (onRoad && x >= MAX_X && speed.x > 0 && !atWalkway(1, z)) speed.x = 0

    rigidBody.setLinvel({ x: speed.x, y: rigidBody.linvel().y, z: speed.z }, true)

    if (!followCamera) return

    // 4. La cámara persigue al cuerpo o, con una tarjeta abierta, va frente a
    // su panel. damp es un lerp independiente de los FPS.
    const { camera } = state
    const shown = view.current
    let target = [x, y + EYE_OFFSET, z]
    let targetYaw = look.current.yaw
    let targetPitch = look.current.pitch
    let smoothing = NAV_SMOOTHING
    let lookSmoothing = LOOK_SMOOTHING
    if (focusProject) {
      const { framePosition, frameNormal } = focusProject
      // Distancia a la que el panel entero cabe en la pantalla, a lo alto y a
      // lo ancho, según el campo de visión y la proporción de la ventana.
      const tanHalf = Math.tan(MathUtils.degToRad(camera.fov / 2))
      const distance =
        FOCUS_MARGIN *
        Math.max(FRAME_HEIGHT / 2 / tanHalf, FRAME_WIDTH / 2 / (tanHalf * camera.aspect))
      target = framePosition.map((value, i) => value + frameNormal[i] * distance)
      // Mirar de frente al panel: en contra de su normal. Con yaw 0 se mira
      // hacia -Z, de ahí los signos de atan2.
      const facing = Math.atan2(frameNormal[0], frameNormal[2])
      // Se toma el giro más corto desde la vista actual (sin dar la vuelta).
      targetYaw = shown.yaw + MathUtils.euclideanModulo(facing - shown.yaw + Math.PI, Math.PI * 2) - Math.PI
      targetPitch = 0
      smoothing = FOCUS_SMOOTHING
      lookSmoothing = FOCUS_SMOOTHING
    }
    camera.position.x = MathUtils.damp(camera.position.x, target[0], smoothing, delta)
    camera.position.y = MathUtils.damp(camera.position.y, target[1], smoothing, delta)
    camera.position.z = MathUtils.damp(camera.position.z, target[2], smoothing, delta)

    // 5. La vista sigue el giro pedido, con suavizado. El orden 'YXZ' gira
    // primero a los lados y después inclina, como una cabeza.
    shown.yaw = MathUtils.damp(shown.yaw, targetYaw, lookSmoothing, delta)
    shown.pitch = MathUtils.damp(shown.pitch, targetPitch, lookSmoothing, delta)
    camera.rotation.set(shown.pitch, shown.yaw, 0, 'YXZ')
  })

  return (
    <RigidBody
      ref={body}
      position={[0, REST_Y + 0.02, NAV_START_Z]}
      enabledRotations={[false, false, false]}
      colliders={false}
    >
      <CapsuleCollider args={[WALKER_HALF_HEIGHT, WALKER_RADIUS]} />
    </RigidBody>
  )
}
