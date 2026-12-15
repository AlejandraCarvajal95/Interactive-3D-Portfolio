import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import App from './App.jsx'
import { WANTS_WEBGPU } from './utils/debug.js'
import { loadWebGPU } from './shaders/webgpu.js'

const mount = () =>
  createRoot(document.getElementById('root')).render(
    <StrictMode>
      <App />
    </StrictMode>,
  )

// Con ?webgpu, primero se cargan three/webgpu y three/tsl; si algo falla, la
// página arranca igual con WebGL.
if (WANTS_WEBGPU) loadWebGPU().then(mount)
else mount()
