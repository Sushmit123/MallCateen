import { art } from '../../utils/menu'
import './PageTitle.css'

export default function PageTitle({ icon, title, text, children }) {
  return (
    <div className="page-title">
      <img src={art(icon)} alt="" />
      <div>
        <h2>{title}</h2>
        <p>{text}</p>
      </div>
      <div className="page-title__side">{children}</div>
    </div>
  )
}
