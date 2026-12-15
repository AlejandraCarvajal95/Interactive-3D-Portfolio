import { useMemo, useRef } from 'react'
import { createPortal, useFrame, useThree } from '@react-three/fiber'
import { BackSide, Color, MeshBasicMaterial, ShaderMaterial } from 'three'
import { SKY_RADIUS } from '../../../constants.js'
import { readCssVar } from '../../../utils/cssVar.js'
import { timeUniform } from '../../../shaders/shaderTime.js'
import { WG } from '../../../shaders/webgpu.js'
import { domeClock } from './domeClock.js'

// Cielo de día para cuando estás dentro del domo de App Conductores. No es una
// pared: es una esfera enorme, como el cielo de atardecer, que sigue a la
// cámara y aparece encima de él (se funde con domeClock.day, de 0 a 1). Así,
// desde adentro se ve todo lo de afuera (el mar, la carretera, las otras
// ciudades) pero bajo un cielo azul con nubes blancas. Al mismo tiempo el sol
// retro se desvanece, la niebla pasa a azul claro y la luz del sol se vuelve
// blanca. Al salir, todo vuelve al atardecer.

const VERTEX = /* glsl */ `
  varying vec3 vDir;
  void main() {
    vDir = normalize(position);
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`

const FRAGMENT = /* glsl */ `
  uniform float uTime;
  uniform float uOpacity;
  uniform vec3 uTop;
  uniform vec3 uHorizon;
  varying vec3 vDir;

  // hash sin seno (el de sin() perdía precisión y daba nubes en bloques)
  float random(vec2 p) {
    p = 50.0 * fract(p * 0.3183099 + vec2(0.71, 0.113));
    return fract(p.x * p.y * (p.x + p.y));
  }
  float noise(vec2 p) {
    vec2 i = floor(p);
    vec2 f = fract(p);
    f = f * f * (3.0 - 2.0 * f);
    return mix(mix(random(i), random(i + vec2(1.0, 0.0)), f.x),
               mix(random(i + vec2(0.0, 1.0)), random(i + vec2(1.0, 1.0)), f.x), f.y);
  }
  float fbm(vec2 p) {
    float v = 0.0;
    float a = 0.5;
    for (int i = 0; i < 4; i++) { v += a * noise(p); p *= 2.1; a *= 0.5; }
    return v;
  }

  void main() {
    float h = clamp(vDir.y, 0.0, 1.0);
    vec3 col = mix(uHorizon, uTop, smoothstep(0.0, 0.5, h));
    // nubes proyectadas sobre un "techo" lejano, que se mueven despacio
    vec2 p = vDir.xz / (vDir.y + 0.15) * 1.5 + vec2(uTime * 0.01, uTime * 0.004);
    float c = smoothstep(0.5, 0.75, fbm(p));
    c *= smoothstep(0.02, 0.15, h); // sin nubes pegadas al horizonte
    col = mix(col, vec3(1.0), c * 0.9);
    gl_FragColor = vec4(col, uOpacity);
    #include <colorspace_fragment>
  }
`

const DAY_FOG = new Color('#cfeeff')
const DAY_SUN = new Color('#ffffff')

export default function DaySky() {
  const scene = useThree((state) => state.scene)
  const ref = useRef(null)
  const saved = useRef(null)
  const material = useMemo(() => {
    const top = new Color(readCssVar('--dome-sky-top'))
    const horizon = new Color(readCssVar('--dome-sky-horizon'))
    const common = { side: BackSide, transparent: true, depthWrite: false, fog: false }
    if (WG) return new MeshBasicMaterial({ ...common, color: top.lerp(horizon, 0.4), opacity: 0 })
    return new ShaderMaterial({
      ...common,
      vertexShader: VERTEX,
      fragmentShader: FRAGMENT,
      uniforms: {
        uTime: timeUniform,
        uOpacity: { value: 0 },
        uTop: { value: top },
        uHorizon: { value: horizon },
      },
    })
  }, [])

  useFrame(({ scene, camera }) => {
    const sky = ref.current
    if (!sky) return
    const day = domeClock.day
    sky.position.x = camera.position.x
    sky.position.z = camera.position.z
    sky.visible = day > 0.001
    if (sky.material.uniforms) sky.material.uniforms.uOpacity.value = day
    else sky.material.opacity = day

    // lo de la escena que cambia con el día: se guarda el original la primera vez
    if (!saved.current) {
      const sun = scene.getObjectByName('sun-disc')
      let light = null
      scene.traverse((o) => {
        if (!light && o.isDirectionalLight) light = o
      })
      saved.current = {
        sun,
        light,
        fog: scene.fog ? scene.fog.color.clone() : null,
        lightColor: light ? light.color.clone() : null,
      }
    }
    const { sun, light, fog, lightColor } = saved.current
    if (sun) sun.visible = day < 0.999
    if (sun) sun.traverse((o) => o.material && (o.material.opacity = 1 - day))
    if (scene.fog && fog) scene.fog.color.lerpColors(fog, DAY_FOG, day)
    if (light && lightColor) light.color.lerpColors(lightColor, DAY_SUN, day)
  })

  // Va directo en la escena (no dentro de la ciudad, que está escalada y
  // movida) y un poco más chica que el cielo de atardecer, para quedar delante.
  return createPortal(
    <mesh ref={ref} material={material} renderOrder={-1} frustumCulled={false}>
      <sphereGeometry args={[SKY_RADIUS * 0.97, 32, 32]} />
    </mesh>,
    scene,
  )
}
