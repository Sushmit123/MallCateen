import { useState } from 'react'

import { useAdjustPricesMutation } from '../../features/menu/menuApi'
import { useAction } from '../../hooks/useAction'
import { money } from '../../utils/format'
import { MENU_GROUPS } from '../../utils/menu'
import Field from '../common/Field'
import Modal from '../common/Modal'
import FormActions from './FormActions'
import './PriceAdjustModal.css'

/** Changes many prices together. Happy hour is the same tool, starting as a discount on everything. */
export default function PriceAdjustModal({ happyHour, menu, onClose }) {
  const run = useAction()
  const [adjust, { isLoading }] = useAdjustPricesMutation()
  const [groups, setGroups] = useState(happyHour ? MENU_GROUPS.map((g) => g.key) : ['hot'])
  const [direction, setDirection] = useState(happyHour ? '-1' : '1')
  const [mode, setMode] = useState('PERCENT')
  const [value, setValue] = useState(10)

  const categories = MENU_GROUPS.filter((g) => groups.includes(g.key)).flatMap((g) => g.categories)
  const change = Number(value) * Number(direction)
  const sample = menu.find((item) => categories.includes(item.category))
  const preview = sample && Math.round(mode === 'PERCENT' ? sample.price * (1 + change / 100) : sample.price + change)

  const submit = async (e) => {
    e.preventDefault()
    if (await run(adjust({ categories, mode, value: change }), 'Prices updated 💸')) onClose()
  }

  return (
    <Modal title={happyHour ? 'Happy Hour Discounts 🕒' : 'Bulk Price Adjuster 💸'} onClose={onClose}>
      <form className="form" onSubmit={submit}>
        <div className="price-groups" role="group" aria-label="Categories">
          {MENU_GROUPS.map((g) => (
            <label key={g.key}>
              <input type="checkbox" checked={groups.includes(g.key)}
                onChange={(e) => setGroups(e.target.checked ? [...groups, g.key] : groups.filter((k) => k !== g.key))} />
              {g.label}
            </label>
          ))}
        </div>
        <div className="form__row">
          <Field label="Prices go" value={direction} onChange={setDirection} options={[['1', 'Up ⬆️'], ['-1', 'Down ⬇️']]} />
          <Field label="By" type="number" min="0.5" step="0.5" required value={value} onChange={setValue} />
          <Field label="Unit" value={mode} onChange={setMode} options={[['PERCENT', '%'], ['AMOUNT', '₹']]} />
        </div>
        {sample && (
          <p className="price-preview">
            Example: {sample.name} {money(sample.price)} → <strong>{money(preview)}</strong>
          </p>
        )}
        <p className="muted">
          Prices change right away and are rounded to whole rupees.
          {happyHour && ' They do not go back on their own: raise them again when happy hour ends.'}
        </p>
        <FormActions onCancel={onClose} busy={isLoading} label="Update Prices" />
      </form>
    </Modal>
  )
}
