import { PROJECTS } from '../../../data/projects.js'
import Floating from '../../common/Floating/Floating.jsx'
import GlassFrame from '../GlassFrame/GlassFrame.jsx'

// Un panel por proyecto, al lado de su mini-ciudad y corrido hacia quien viene
// por la carretera, para que la ciudad se vea de frente. La posición y el giro
// salen de data/projects.js (los usa también la cámara al enfocar). Flotan muy
// suavemente.
export default function GlassFrames({ activeId, onToggle }) {
  return (
    <group name="glass-frames">
      {PROJECTS.map(
        ({ id, name, description, stack, repo, framePosition, frameRotation }, i) => (
          <Floating
            key={id}
            position={framePosition}
            rotation={frameRotation}
            amplitude={0.06}
            speed={0.7}
            phase={i * 2}
          >
            <GlassFrame
              id={id}
              name={name}
              description={description}
              stack={stack}
              repo={repo}
              active={activeId === id}
              onToggle={onToggle}
            />
          </Floating>
        ),
      )}
    </group>
  )
}
