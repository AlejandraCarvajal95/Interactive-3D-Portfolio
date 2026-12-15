import { useMemo, useRef, useState } from 'react'
import { useFrame } from '@react-three/fiber'
import { RoundedBox, useCursor } from '@react-three/drei'
import Text from '../../common/SafeText/SafeText.jsx'
import { MathUtils } from 'three'
import { FRAME_DEPTH, FRAME_HEIGHT, FRAME_WIDTH } from '../../../constants.js'
import { readCssVar } from '../../../utils/cssVar.js'
import GlassMaterial from '../GlassMaterial/GlassMaterial.jsx'
import './GlassFrame.css'

const FONT_FILE = '/fonts/poppins-600.woff'
const HOVER_SCALE = 1.04
const SCALE_SPEED = 8 // qué tan rápido crece al pasar el cursor
// Los textos no detectan el puntero: el rayo solo choca con el cristal (y con
// el botón) y pasar por encima del texto no hace parpadear el hover.
const noRaycast = () => null

// Distribución del contenido sobre el cristal, desde los bordes del panel.
const PADDING = 0.4
const TOP = FRAME_HEIGHT / 2 - PADDING
const BOTTOM = -FRAME_HEIGHT / 2 + PADDING
const LEFT = -FRAME_WIDTH / 2 + PADDING
const CONTENT_WIDTH = FRAME_WIDTH - PADDING * 2
const FRONT = FRAME_DEPTH / 2 + 0.02 // justo delante de la cara del cristal
const TITLE_SIZE = 0.3
const BUTTON = { width: 1.7, height: 0.36, depth: 0.06 }

// Un panel de cristal con las esquinas redondeadas: la ficha de una estación.
// Lleva escrita la información del proyecto: título, línea de acento,
// descripción, tecnologías y un botón al repositorio. Crece un poco al pasar
// el cursor y, al hacer clic, la cámara se acerca para leerlo (ver Walker).
// Quien lo coloca (Floating) le da la posición y la rotación.
export default function GlassFrame({
  id,
  name,
  description,
  stack = [],
  repo,
  active = false,
  onToggle,
}) {
  const [hovered, setHovered] = useState(false)
  const [buttonHovered, setButtonHovered] = useState(false)
  // Alto real del título: si el nombre ocupa dos líneas, lo de abajo baja.
  const [titleHeight, setTitleHeight] = useState(TITLE_SIZE * 1.2)
  const scaleRef = useRef(null)
  // Resaltado: con el cursor encima o cuando el visitante llegó a su estación
  // (lo detecta el sensor de física).
  const highlighted = hovered || active
  const colors = useMemo(
    () => ({
      text: readCssVar('--frame-text-color'),
      soft: readCssVar('--frame-text-soft'),
      accent: readCssVar('--frame-accent'),
      buttonText: readCssVar('--frame-button-text'),
    }),
    [],
  )

  // Cambia el cursor a "pointer" sobre el panel y sobre el botón.
  useCursor(hovered || buttonHovered)

  // Crece o encoge con suavizado. damp es un lerp independiente de los FPS.
  useFrame((_, delta) => {
    const target = highlighted ? HOVER_SCALE : 1
    const scale = MathUtils.damp(scaleRef.current.scale.x, target, SCALE_SPEED, delta)
    scaleRef.current.scale.setScalar(scale)
  })

  // Con stopPropagation el rayo no activa lo que hay detrás.
  const handleOver = (event) => {
    event.stopPropagation()
    setHovered(true)
  }
  const handleOut = () => setHovered(false)
  const handleClick = (event) => {
    event.stopPropagation()
    onToggle(id)
  }
  // El botón abre el repositorio en otra pestaña y no acerca ni aleja la cámara.
  const openRepo = (event) => {
    event.stopPropagation()
    window.open(repo, '_blank', 'noopener,noreferrer')
  }

  return (
    <group name={`frame-${id}`}>
      <group
        ref={scaleRef}
        onPointerOver={handleOver}
        onPointerOut={handleOut}
        onClick={handleClick}
      >
        <RoundedBox
          args={[FRAME_WIDTH, FRAME_HEIGHT, FRAME_DEPTH]}
          radius={0.12}
          smoothness={4}
        >
          <GlassMaterial variant="panel" />
        </RoundedBox>

        {/* Título */}
        <Text
          font={FONT_FILE}
          fontSize={TITLE_SIZE}
          maxWidth={CONTENT_WIDTH}
          anchorX="left"
          anchorY="top"
          position={[LEFT, TOP, FRONT]}
          color={colors.text}
          raycast={noRaycast}
          onSync={(text) => {
            const [, minY, , maxY] = text.textRenderInfo.blockBounds
            setTitleHeight(maxY - minY)
          }}
        >
          {name}
        </Text>
        {/* Línea de acento bajo el título */}
        <mesh position={[LEFT + 0.45, TOP - titleHeight - 0.1, FRONT]} raycast={noRaycast}>
          <planeGeometry args={[0.9, 0.04]} />
          <meshBasicMaterial color={colors.accent} toneMapped={false} />
        </mesh>

        {/* Descripción */}
        <Text
          font={FONT_FILE}
          fontSize={0.155}
          lineHeight={1.4}
          maxWidth={CONTENT_WIDTH}
          anchorX="left"
          anchorY="top"
          position={[LEFT, TOP - titleHeight - 0.25, FRONT]}
          color={colors.soft}
          raycast={noRaycast}
        >
          {description}
        </Text>

        {/* Tecnologías */}
        {stack.length > 0 && (
          <Text
            font={FONT_FILE}
            fontSize={0.14}
            maxWidth={CONTENT_WIDTH}
            anchorX="left"
            anchorY="bottom"
            position={[LEFT, BOTTOM + BUTTON.height + 0.18, FRONT]}
            color={colors.accent}
            raycast={noRaycast}
          >
            {stack.join('  ·  ')}
          </Text>
        )}

        {/* Botón al repositorio */}
        {repo && (
          <group
            position={[LEFT + BUTTON.width / 2, BOTTOM + BUTTON.height / 2, FRONT]}
            onClick={openRepo}
            onPointerOver={(event) => {
              event.stopPropagation()
              setButtonHovered(true)
            }}
            onPointerOut={() => setButtonHovered(false)}
          >
            <RoundedBox
              args={[BUTTON.width, BUTTON.height, BUTTON.depth]}
              radius={0.16}
              smoothness={4}
              scale={buttonHovered ? 1.05 : 1}
            >
              <meshBasicMaterial color={colors.accent} toneMapped={false} />
            </RoundedBox>
            <Text
              font={FONT_FILE}
              fontSize={0.14}
              anchorX="center"
              anchorY="middle"
              position={[0, 0, BUTTON.depth / 2 + 0.01]}
              color={colors.buttonText}
              raycast={noRaycast}
            >
              Ver en GitHub
            </Text>
          </group>
        )}
      </group>
    </group>
  )
}
