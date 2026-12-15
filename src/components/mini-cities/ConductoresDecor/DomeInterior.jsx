import { useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import { domeClock } from './domeClock.js'

// Lo que hay dentro de un domo. Desde lejos el vidrio esmerilado lo deja como
// una mancha borrosa diminuta, así que solo se dibuja cuando la cámara está
// cerca (DOME_NEAR, en domeClock.js). El vidrio no cambia.
export default function DomeInterior({ id, children }) {
  const group = useRef(null)
  useFrame(() => {
    if (group.current) group.current.visible = domeClock.near[id] !== false
  })
  return <group ref={group}>{children}</group>
}
