import { useDispatch } from 'react-redux'

import { paymentModeChanged } from '../../features/cart/cartSlice'
import { money, shortCompany } from '../../utils/format'
import Toggle from '../common/Toggle'
import './PaymentModeSwitch.css'

const DIRECT = [
  ['UPI', '📱 UPI'],
  ['CASH', '💵 Cash'],
]

export default function PaymentModeSwitch({ company, mode }) {
  const dispatch = useDispatch()
  const setMode = (value) => dispatch(paymentModeChanged(value))
  const direct = mode !== 'KHATA'

  return (
    <div className="pay-mode">
      {company && (
        <div className="pay-mode__khata">
          <div className={direct ? '' : 'pay-mode__active'}>
            <strong>📒 Khata Book Tab (Bill to {shortCompany(company.company_name)})</strong>
            <span>Current Balance: {money(company.current_balance)} / Pay via Company Tab</span>
          </div>
          <label>
            <Toggle checked={direct} tone="orange" label="Single order, pay myself" onChange={(on) => setMode(on ? 'UPI' : 'KHATA')} />
            Single Order / Cashless
          </label>
        </div>
      )}
      {direct && (
        <div className="pay-mode__direct" role="group" aria-label="Pay at the counter with">
          <span>Pay at counter:</span>
          {DIRECT.map(([value, label]) => (
            <button key={value} type="button" aria-pressed={mode === value} onClick={() => setMode(value)}>
              {label}
            </button>
          ))}
        </div>
      )}
    </div>
  )
}
