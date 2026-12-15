import { Text } from '@react-three/drei'
import { WG } from '../../../shaders/webgpu.js'

// `Text` de Drei (troika) con un resguardo para ?webgpu.
//
// Troika dibuja las letras con un shader GLSL y empieza con la geometría en
// "infinitas instancias" hasta que termina de componer el texto. WebGPU no
// ejecuta ese shader y se detiene con `drawIndexed: Value is infinite`, lo que
// congela toda la escena. Con ?webgpu el texto 3D simplemente no se dibuja;
// en WebGL (lo normal) es el mismo `Text` de siempre.
export default function SafeText(props) {
  if (WG) return null
  return <Text {...props} />
}
