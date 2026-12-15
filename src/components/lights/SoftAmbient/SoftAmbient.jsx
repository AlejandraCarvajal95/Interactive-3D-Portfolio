import { useMemo } from 'react'
import { readCssVar } from '../../../utils/cssVar.js'
import './SoftAmbient.css'

// Luz de hemisferio: clara desde arriba y lila desde abajo, para que las caras
// que no reciben el sol no queden negras y los colores se vean limpios.
export default function SoftAmbient() {
  const { sky, ground, intensity } = useMemo(
    () => ({
      sky: readCssVar('--ambient-sky-color'),
      ground: readCssVar('--ambient-ground-color'),
      intensity: Number(readCssVar('--ambient-intensity')),
    }),
    [],
  )

  return <hemisphereLight args={[sky, ground, intensity]} />
}
