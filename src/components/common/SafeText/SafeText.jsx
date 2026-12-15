import { useEffect, useMemo, useState } from 'react'
import { Text } from '@react-three/drei'
import { CanvasTexture, MeshBasicMaterial, PlaneGeometry, SRGBColorSpace } from 'three'
import { WG } from '../../../shaders/webgpu.js'

// `Text` de Drei (troika) con un resguardo para ?webgpu.
//
// Troika dibuja las letras con un shader GLSL que WebGPU no ejecuta. Con
// ?webgpu el texto se pinta en un canvas 2D y se pega en un plano: mismo
// tamaño, color, borde, ancho máximo y anclaje. En WebGL (lo normal) es el
// mismo `Text` de siempre.
export default function SafeText(props) {
  if (WG) return <CanvasText {...props} />
  return <Text {...props} />
}

const PX_PER_UNIT = 256 // resolución del canvas por cada unidad de la escena

function wrap(ctx, text, maxWidth) {
  if (!maxWidth) return [text]
  const lines = []
  let line = ''
  text.split(' ').forEach((word) => {
    const next = line ? `${line} ${word}` : word
    if (line && ctx.measureText(next).width > maxWidth) {
      lines.push(line)
      line = word
    } else line = next
  })
  if (line) lines.push(line)
  return lines
}

function CanvasText({
  children,
  fontSize = 1,
  maxWidth,
  lineHeight = 1.25,
  anchorX = 'center',
  anchorY = 'middle',
  color = '#ffffff',
  outlineWidth = 0,
  outlineColor = '#000000',
  onSync,
  position,
  rotation,
  raycast,
}) {
  const text = String(children ?? '')
  // vuelve a pintar cuando termina de cargar Poppins
  const [fontsReady, setFontsReady] = useState(false)
  useEffect(() => {
    document.fonts.ready.then(() => setFontsReady(true))
  }, [])

  const { geometry, material, height } = useMemo(() => {
    const px = fontSize * PX_PER_UNIT
    const pad = Math.ceil(outlineWidth * PX_PER_UNIT) + 4
    const font = `600 ${px}px Poppins, system-ui, sans-serif`
    const canvas = document.createElement('canvas')
    let ctx = canvas.getContext('2d')
    ctx.font = font
    const lines = wrap(ctx, text, maxWidth && maxWidth * PX_PER_UNIT)
    const lineH = px * lineHeight
    const width = Math.max(...lines.map((l) => ctx.measureText(l).width), 1)
    canvas.width = Math.ceil(width + pad * 2)
    canvas.height = Math.ceil(lineH * lines.length + pad * 2)
    ctx = canvas.getContext('2d')
    ctx.font = font
    ctx.textBaseline = 'middle'
    ctx.textAlign = anchorX === 'right' ? 'right' : anchorX === 'center' ? 'center' : 'left'
    const x = anchorX === 'right' ? canvas.width - pad : anchorX === 'center' ? canvas.width / 2 : pad
    lines.forEach((l, i) => {
      const y = pad + lineH * (i + 0.5)
      if (outlineWidth) {
        ctx.lineWidth = outlineWidth * PX_PER_UNIT * 2
        ctx.lineJoin = 'round'
        ctx.strokeStyle = outlineColor
        ctx.strokeText(l, x, y)
      }
      ctx.fillStyle = color
      ctx.fillText(l, x, y)
    })
    const texture = new CanvasTexture(canvas)
    texture.colorSpace = SRGBColorSpace
    const w = canvas.width / PX_PER_UNIT
    const h = canvas.height / PX_PER_UNIT
    const geo = new PlaneGeometry(w, h)
    const padU = pad / PX_PER_UNIT
    const dx = anchorX === 'left' ? w / 2 - padU : anchorX === 'right' ? -w / 2 + padU : 0
    const dy = anchorY === 'top' ? -h / 2 + padU : anchorY === 'bottom' ? h / 2 - padU : 0
    geo.translate(dx, dy, 0)
    const mat = new MeshBasicMaterial({ map: texture, transparent: true, depthWrite: false, toneMapped: false })
    return { geometry: geo, material: mat, height: h - padU * 2 }
    // fontsReady: repintar con la fuente ya cargada
  }, [text, fontSize, maxWidth, lineHeight, anchorX, anchorY, color, outlineWidth, outlineColor, fontsReady]) // eslint-disable-line react-hooks/exhaustive-deps

  // mismo aviso que troika: GlassFrame usa el alto del título para acomodar el resto
  useEffect(() => {
    onSync?.({ textRenderInfo: { blockBounds: [0, -height, 0, 0] } })
  }, [height]) // eslint-disable-line react-hooks/exhaustive-deps

  return <mesh geometry={geometry} material={material} position={position} rotation={rotation} raycast={raycast} />
}
