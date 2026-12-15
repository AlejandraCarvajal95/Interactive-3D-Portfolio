import {
  BoxGeometry,
  ConeGeometry,
  CylinderGeometry,
  MeshStandardMaterial,
  SphereGeometry,
} from 'three'

// Una geometría de cada forma para toda la escena: las tres mini-ciudades tienen
// cientos de piezas y antes cada una creaba la suya.
const GEOMETRIES = {
  sphere: new SphereGeometry(1, 24, 16),
  cylinder: new CylinderGeometry(1, 1, 2, 32),
  box: new BoxGeometry(2, 2, 2),
  cone: new ConeGeometry(1, 2, 24),
}

// Un material por color, compartido entre todas las piezas de ese color.
const MATERIALS = new Map()
const materialFor = (color) => {
  if (!MATERIALS.has(color)) {
    MATERIALS.set(color, new MeshStandardMaterial({ color, roughness: 0.4, metalness: 0.1 }))
  }
  return MATERIALS.get(color)
}

export default function Primitive({
  shape,
  color,
  position = [0, 0, 0],
  rotation = [0, 0, 0],
  scale = [1, 1, 1],
}) {
  return (
    <mesh
      geometry={GEOMETRIES[shape]}
      material={materialFor(color)}
      position={position}
      rotation={rotation}
      scale={scale}
      castShadow
      receiveShadow
    />
  )
}
