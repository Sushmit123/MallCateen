import { shortCompany } from '../../utils/format'
import { art } from '../../utils/menu'
import './Podium.css'

const MEDALS = ['🥇', '🥈', '🥉']

/** companies: best first. Shown as 2nd, 1st, 3rd like a real podium; heights follow the real numbers. */
export default function Podium({ companies }) {
  if (!companies.length) return <p className="podium__empty">No company orders in this period yet</p>
  const best = companies[0].quantity
  return (
    <div className="podium">
      <ol>
        {companies.map((c, i) => (
          <li key={c.company} style={{ order: [2, 1, 3][i] }}>
            <span className="podium__medal">{MEDALS[i]}</span>
            <span className={`podium__block podium__block--${i + 1}`} style={{ height: `${(c.quantity / best) * 110}px` }} />
            <strong>{shortCompany(c.company)}</strong>
            <small>{c.quantity} items</small>
          </li>
        ))}
      </ol>
      <div className="podium__winner">
        <p>{shortCompany(companies[0].company)} runs on caffeine!</p>
        <img src={art('trophy-mug')} alt="" />
      </div>
    </div>
  )
}
