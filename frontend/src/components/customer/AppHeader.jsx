import { Link } from 'react-router-dom'

import { art } from '../../utils/menu'
import './AppHeader.css'

export default function AppHeader() {
  return (
    <header className="app-header">
      <Link to="/" className="app-header__name">
        MALL BITES CANTEEN
      </Link>
      <img src={art('chai-runner')} alt="" />
      <nav>
        <Link to="/orders" aria-label="My orders" title="My orders">
          🧾
        </Link>
        <Link to="/profile" aria-label="Settings and profile" title="Settings & profile">
          👤
        </Link>
      </nav>
      <svg viewBox="0 0 560 18" preserveAspectRatio="none" aria-hidden="true">
        <path d="M0 8 Q70 -4 140 8 T280 8 T420 8 T560 8 V18 H0Z" fill="var(--cream)" />
        <path d="M0 8 Q70 -4 140 8 T280 8 T420 8 T560 8" fill="none" stroke="#e0a344" strokeWidth="2.5" />
      </svg>
    </header>
  )
}
