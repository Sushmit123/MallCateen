import { money, shortCompany } from '../../utils/format'
import { art } from '../../utils/menu'
import Button from '../common/Button'
import './CartBar.css'

const PAYMENT = { UPI: 'UPI at counter 📱', CASH: 'Cash at counter 💵' }

export default function CartBar({ lines, mode, company, notes, onNotes, onPlace, busy }) {
  const count = lines.reduce((sum, l) => sum + l.quantity, 0)
  const total = lines.reduce((sum, l) => sum + l.quantity * l.item.price, 0)
  const prep = Math.max(...lines.map((l) => l.item.prep_time_mins))

  return (
    <section className="cart-bar" aria-label="Your cart">
      <div className="cart-bar__head">
        <h2>
          🛒 Your Canteen Cart ({count} {count === 1 ? 'item' : 'items'})
        </h2>
        <img src={art('chai-mug')} alt="" />
      </div>
      <p className="cart-bar__items">{lines.map((l) => `${l.quantity}x ${l.item.name}`).join(' • ')}</p>
      <input value={notes} onChange={(e) => onNotes(e.target.value)} maxLength={300}
        placeholder="Any note? e.g. Extra adrak, desk 14" aria-label="Note for the kitchen" />
      <div className="cart-bar__total">
        <strong>Total: {money(total)}</strong>
        <span>Payment: {mode === 'KHATA' ? `Charged to ${shortCompany(company.company_name)} Khata 📒` : PAYMENT[mode]}</span>
      </div>
      <Button size="lg" block busy={busy} onClick={onPlace}>
        🚀 PLACE ORDER (Feed Me Now!)
      </Button>
      <small>Order will be ready in ~{prep} mins! We will ping you 🛎️</small>
    </section>
  )
}
