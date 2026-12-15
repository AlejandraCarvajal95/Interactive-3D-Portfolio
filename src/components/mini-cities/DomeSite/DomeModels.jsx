import { useMemo } from 'react'
import { useGLTF } from '@react-three/drei'
import { Box3, Group, Vector3 } from 'three'
import Floating from '../../common/Floating/Floating.jsx'
import { domeClock } from '../ConductoresDecor/domeClock.js'
import { clipToDome } from '../../../utils/clipToDome.js'

// Ajusta un modelo a `size` de alto (o de ancho), con la base en y = 0 y
// centrado en x y z.
function fit(scene, size, by, domeId) {
  const inner = scene.clone()
  inner.traverse((o) => {
    if (o.isMesh) {
      o.castShadow = true
      o.receiveShadow = true
      // lo que se salga del vidrio no se dibuja
      o.material = clipToDome(o.material.clone(), domeId)
    }
  })
  const box = new Box3().setFromObject(inner)
  const dims = box.getSize(new Vector3())
  const center = box.getCenter(new Vector3())
  const scale = size / (by === 'width' ? Math.max(dims.x, dims.z) : dims.y)
  inner.scale.multiplyScalar(scale)
  inner.position.set(-center.x * scale, -box.min.y * scale, -center.z * scale)
  const wrapper = new Group()
  wrapper.add(inner)
  return wrapper
}

function Model({ domeId, file, size, fit: by, at, y, turn = 0, float = false }) {
  const { scene } = useGLTF(file)
  const object = useMemo(() => fit(scene, size, by, domeId), [scene, size, by, domeId])
  const model = <primitive object={object} rotation={[0, turn, 0]} />
  return float ? (
    <Floating position={[at[0], y, at[1]]} amplitude={0.15} speed={0.8} clock={domeClock}>
      {model}
    </Floating>
  ) : (
    <group position={[at[0], y, at[1]]}>{model}</group>
  )
}

// Los modelos GLB de un domo (ver data/domeSites.js).
export default function DomeModels({ domeId, models }) {
  return models.map((model) => <Model key={model.file} domeId={domeId} {...model} />)
}

for (const file of ['/models/telefono.glb', '/models/banco.glb', '/models/parking.glb', '/models/semaforo.glb'])
  useGLTF.preload(file)
