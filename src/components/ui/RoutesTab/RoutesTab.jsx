import { useState } from 'react'
import './RoutesTab.css'

// Pestaña al borde derecho con las rutas de revisión, para no olvidarlas.
// Cada opción prende o apaga su bandera en la URL y recarga la página.
const ROUTES = [
  { flag: 'webgpu', label: 'WebGPU' },
  { flag: 'stats', label: 'Stats (FPS)' },
]

function hrefFor(flag) {
  const params = new URLSearchParams(window.location.search)
  if (params.has(flag)) params.delete(flag)
  else params.set(flag, '')
  const query = params.toString().replace(/=(&|$)/g, '$1')
  return `${window.location.pathname}${query ? `?${query}` : ''}`
}

export default function RoutesTab() {
  const [open, setOpen] = useState(false)
  const params = new URLSearchParams(window.location.search)
  return (
    <nav className={`routes-tab${open ? ' routes-tab--open' : ''}`} aria-label="Rutas de revisión">
      <button
        type="button"
        className="routes-tab__toggle"
        onClick={() => setOpen(!open)}
        aria-expanded={open}
        aria-label={open ? 'Ocultar rutas' : 'Mostrar rutas'}
      >
        {open ? '›' : '‹'}
      </button>
      {open && (
        <ul className="routes-tab__list">
          <li>
            <a
              href={window.location.pathname}
              className={`routes-tab__link${window.location.search ? '' : ' routes-tab__link--on'}`}
            >
              Normal
            </a>
          </li>
          {ROUTES.map(({ flag, label }) => (
            <li key={flag}>
              <a
                href={hrefFor(flag)}
                className={`routes-tab__link${params.has(flag) ? ' routes-tab__link--on' : ''}`}
              >
                {label}
              </a>
            </li>
          ))}
        </ul>
      )}
    </nav>
  )
}
