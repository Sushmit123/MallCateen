import { art } from '../../utils/menu'
import './StatCard.css'

export default function StatCard({ label, value, note, image, tone = 0 }) {
  return (
    <section className={`stat stat--${tone % 4}`}>
      <div className="stat__text">
        <h3>{label}</h3>
        <p className="stat__value">{value}</p>
        {note && <p className="stat__note">{note}</p>}
      </div>
      {image && <img src={art(image)} alt="" />}
    </section>
  )
}
