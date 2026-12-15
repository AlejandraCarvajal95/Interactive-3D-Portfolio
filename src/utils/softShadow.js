import { CanvasTexture, MeshBasicMaterial } from 'three'

// Sombra suave hecha a mano: una mancha oscura que se difumina hacia el borde.
// Se pone justo encima del piso, bajo el auto y los pedestales, para que se
// vean apoyados (las sombras del sol casi no se notan cuando el objeto está
// pegado al piso). No cuesta nada: es un plano con una imagen.
let texture = null
const shadowTexture = () => {
  if (texture) return texture
  const canvas = document.createElement('canvas')
  canvas.width = 128
  canvas.height = 128
  const ctx = canvas.getContext('2d')
  const gradient = ctx.createRadialGradient(64, 64, 0, 64, 64, 64)
  gradient.addColorStop(0, 'rgba(0,0,0,1)')
  gradient.addColorStop(0.45, 'rgba(0,0,0,0.75)')
  gradient.addColorStop(1, 'rgba(0,0,0,0)')
  ctx.fillStyle = gradient
  ctx.fillRect(0, 0, 128, 128)
  texture = new CanvasTexture(canvas)
  return texture
}

export const softShadowMaterial = (color, opacity) =>
  new MeshBasicMaterial({
    color,
    map: shadowTexture(),
    transparent: true,
    opacity,
    depthWrite: false,
    // un poco por delante del piso en profundidad, para que no parpadee
    polygonOffset: true,
    polygonOffsetFactor: -2,
    polygonOffsetUnits: -2,
  })
