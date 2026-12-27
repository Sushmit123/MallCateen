import { date, money } from '../../utils/format'
import { categoryArt } from '../../utils/menu'
import './ReceiptPaper.css'

const ROWS = {
  CHAI: ['TOTAL CHAI', 'Cups'],
  COFFEE: ['TOTAL COFFEE', 'Cups'],
  SNACKS: ['TOTAL SNACKS', 'Items'],
  LUNCH: ['TOTAL LUNCH', 'Thalis'],
  COLD_DRINKS: ['TOTAL COLD DRINKS', 'Items'],
}

export default function ReceiptPaper({ preview, canteen }) {
  const { company, lines } = preview
  return (
    <div className="paper">
      <h3>{canteen.toUpperCase()} — KHATA RECEIPT 🧾</h3>
      <p>
        Bill To: {company.company_name}
        {company.wing_or_location && ` (${company.wing_or_location})`} • Total Active Staff: {preview.active_staff}
      </p>
      <p className="paper__period">
        Statement Period: {date(preview.from_date)} to {date(preview.to_date)}
      </p>
      <ul>
        {lines
          .filter((line) => line.quantity || line.category !== 'COLD_DRINKS')
          .map((line) => (
            <li key={line.category}>
              <img src={categoryArt(line.category)} alt="" />
              <span>
                <strong>
                  {ROWS[line.category][0]}: {line.quantity} {ROWS[line.category][1]}
                </strong>
                <small>{line.item_names.slice(0, 4).join(', ') || 'None'}</small>
              </span>
              <i />
              <strong>{money(line.amount)}</strong>
            </li>
          ))}
      </ul>
      <div className="paper__total">
        <strong>TOTAL FOR THIS PERIOD: {money(preview.total_amount_due)}</strong>
        <span>Khata balance pending today: {money(company.current_balance)}</span>
      </div>
      <small>Calculated with 100% love &amp; 0% arithmetic errors! ☕✨</small>
    </div>
  )
}
