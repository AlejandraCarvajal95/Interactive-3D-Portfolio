import { useEffect, useRef, useState } from 'react'
import './SoundToggle.css'

// Música de fondo: primero la lluvia y después la guitarra, en bucle.
// Empieza apagada porque el navegador no deja sonar audio sin un clic.
// `end`: segundo donde se corta la pista (la lluvia trae ~5 s de silencio al final).
const TRACKS = [
  { src: '/audio/lluvia.mp3', end: 27.8 },
  { src: '/audio/guitarra.mp3', end: Infinity },
]
const VOLUME = 0.4

export default function SoundToggle() {
  const [on, setOn] = useState(false)
  const audio = useRef(null)
  const track = useRef(0)

  useEffect(() => {
    const player = new Audio(TRACKS[0].src)
    player.volume = VOLUME
    player.preload = 'none'
    const next = () => {
      track.current = (track.current + 1) % TRACKS.length
      player.src = TRACKS[track.current].src
      player.play()
    }
    player.addEventListener('ended', next)
    player.addEventListener('timeupdate', () => {
      if (player.currentTime >= TRACKS[track.current].end) next()
    })
    audio.current = player
    return () => player.pause()
  }, [])

  const toggle = () => {
    const player = audio.current
    if (on) player.pause()
    else player.play()
    setOn(!on)
  }

  return (
    <button type="button" className="sound-toggle" onClick={toggle} aria-pressed={on}>
      {on ? '🔊 Sonido' : '🔇 Sonido'}
    </button>
  )
}
