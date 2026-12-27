import { useState } from 'react'

import { useCreateMenuItemMutation, useUpdateMenuItemMutation } from '../../features/menu/menuApi'
import { useAction } from '../../hooks/useAction'
import { art, CATEGORY_LABELS, ICON_KEYS } from '../../utils/menu'
import Field from '../common/Field'
import Modal from '../common/Modal'
import Toggle from '../common/Toggle'
import FormActions from './FormActions'
import './MenuItemModal.css'

const BLANK = {
  name: '', description: '', category: 'CHAI', price: '', prep_time_mins: 5,
  is_in_stock: true, sugar_customizable: false, icon_key: 'chai-mug',
}

export default function MenuItemModal({ item, onClose }) {
  const run = useAction()
  const [create, creating] = useCreateMenuItemMutation()
  const [update, updating] = useUpdateMenuItemMutation()
  const [form, setForm] = useState(() =>
    Object.fromEntries(Object.keys(BLANK).map((key) => [key, item ? item[key] : BLANK[key]])),
  )
  const bind = (key) => ({ value: form[key], onChange: (value) => setForm({ ...form, [key]: value }) })

  const submit = async (e) => {
    e.preventDefault()
    const save = item ? update({ id: item.id, ...form }) : create(form)
    if (await run(save, `${form.name} saved 😋`)) onClose()
  }

  return (
    <Modal title={item ? 'Edit Item ✏️' : 'Add New Item 🍽️'} onClose={onClose}>
      <form className="form" onSubmit={submit}>
        <Field label="Item Name" required maxLength={120} {...bind('name')} />
        <Field label="Funny tagline" maxLength={255} {...bind('description')} />
        <Field label="Category" options={Object.entries(CATEGORY_LABELS)} {...bind('category')} />
        <div className="form__row">
          <Field label="Price (₹)" type="number" min="1" step="0.01" required {...bind('price')} />
          <Field label="Prep time (mins)" type="number" min="1" max="240" required {...bind('prep_time_mins')} />
        </div>
        <fieldset className="icon-picker">
          <legend>Picture</legend>
          {ICON_KEYS.map((key) => (
            <button key={key} type="button" aria-pressed={form.icon_key === key} aria-label={key.replaceAll('-', ' ')}
              onClick={() => setForm({ ...form, icon_key: key })}>
              <img src={art(key)} alt="" />
            </button>
          ))}
        </fieldset>
        <div className="form__switch">
          Customer can choose sugar
          <Toggle label="Customer can choose sugar" checked={form.sugar_customizable} onChange={bind('sugar_customizable').onChange} />
        </div>
        <div className="form__switch">
          In stock
          <Toggle label="In stock" tone="stock" checked={form.is_in_stock} onChange={bind('is_in_stock').onChange} />
        </div>
        <FormActions onCancel={onClose} busy={creating.isLoading || updating.isLoading} label="Save Item" />
      </form>
    </Modal>
  )
}
