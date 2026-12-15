import { useFrame } from '@react-three/fiber'
import { setShaderTime } from './shaderTime.js'

// Avanza el reloj de los shaders GLSL. Va una sola vez dentro del Canvas.
export default function ShaderClock() {
  useFrame(({ clock }) => setShaderTime(clock.elapsedTime))
  return null
}
