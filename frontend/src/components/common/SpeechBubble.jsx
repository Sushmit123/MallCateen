import { art } from '../../utils/menu'
import './SpeechBubble.css'

export default function SpeechBubble({ children, image }) {
  return (
    <aside className="speech">
      <p>{children}</p>
      <img src={art(image)} alt="" />
    </aside>
  )
}
