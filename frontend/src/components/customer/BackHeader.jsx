import { Link } from 'react-router-dom'

import { art } from '../../utils/menu'
import './BackHeader.css'

export default function BackHeader({ title, to = '/', image = 'cup-pencil' }) {
  return (
    <header className="back-header">
      <Link to={to} aria-label="Go back">
        ←
      </Link>
      <h1>{title}</h1>
      <img src={art(image)} alt="" />
    </header>
  )
}
