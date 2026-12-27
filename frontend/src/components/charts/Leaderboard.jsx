import { money } from '../../utils/format'
import { CATEGORY_COLORS, categoryArt } from '../../utils/menu'
import './Leaderboard.css'

export default function Leaderboard({ items }) {
  if (!items.length) return <p className="leaders__empty">Nothing sold in this period yet</p>
  const best = items[0].quantity
  return (
    <ol className="leaders">
      {items.map((item, i) => (
        <li key={item.name} title={`${item.name}: ${item.quantity} sold, ${money(item.revenue)}`}>
          <img src={categoryArt(item.category)} alt="" />
          <span className="leaders__name">{item.name}</span>
          <span className="leaders__track">
            <span
              className="leaders__bar"
              style={{ width: `${(item.quantity / best) * 100}%`, background: CATEGORY_COLORS[item.category] }}
            />
          </span>
          <strong>
            {item.quantity} sold {i === 0 && '👑'}
          </strong>
        </li>
      ))}
    </ol>
  )
}
