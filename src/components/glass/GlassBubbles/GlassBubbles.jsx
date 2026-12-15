import { useMemo } from 'react'
import { SphereGeometry } from 'three'
import { ORBS } from '../../../data/orbs.js'
import Floating from '../../common/Floating/Floating.jsx'
import { makeGlass } from '../GlassMaterial/glassVariants.js'

// Una sola geometría para todas las burbujas (antes cada una creaba la suya).
const SPHERE = new SphereGeometry(1, 24, 16)

// Burbujas de vidrio de varios tamaños alrededor de la carretera. Cada una
// flota con su propio ritmo; las grandes se mueven más. Todas comparten la
// misma geometría y el mismo material.
export default function GlassBubbles() {
  const material = useMemo(() => makeGlass('bubble'), [])
  return (
    <group name="glass-bubbles">
      {ORBS.map(([x, y, z, radius], i) => (
        <Floating
          key={i}
          position={[x, y, z]}
          amplitude={0.1 + radius * 0.3}
          sway={0.05 + radius * 0.2}
          speed={0.5 + ((i * 37) % 10) / 12}
          phase={i * 1.3}
        >
          <mesh scale={radius} geometry={SPHERE} material={material} />
        </Floating>
      ))}
    </group>
  )
}
