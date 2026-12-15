import { useMemo } from 'react'
import { readCssVar } from '../../../utils/cssVar.js'
import './GlassMaterial.css'

// Dos acabados de vidrio con el mismo material (MeshPhysicalMaterial):
//
// panel:  vidrio grueso. `transmission` deja ver lo de atrás, `roughness` lo
//         difumina un poco, `thickness` e `ior` desvían la imagen y dan el
//         borde brillante. `iridescence` agrega el arcoíris sutil y
//         `clearcoat` el brillo pulido de la superficie.
// bubble: burbuja. Transparente (sin `transmission`) y sin nada de rugosidad;
//         casi todo su aspecto viene de reflejar el cielo y de la iridiscencia.
//         No usa `transmission` a propósito: cada material con transmisión
//         obliga a dibujar la escena otra vez, y son muchas burbujas.
import { VARIANTS } from './glassVariants.js'

// El resto de las props (por ejemplo `side`) pasan al material.
export default function GlassMaterial({ variant = 'panel', ...props }) {
  const colors = useMemo(
    () => ({
      color: readCssVar('--glass-color'),
      attenuationColor: readCssVar('--glass-attenuation'),
    }),
    [],
  )

  return (
    <meshPhysicalMaterial
      {...colors}
      attenuationDistance={4}
      {...VARIANTS[variant]}
      {...props}
    />
  )
}
