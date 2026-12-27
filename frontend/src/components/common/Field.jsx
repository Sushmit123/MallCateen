import { useId, useState } from 'react'

import './Field.css'

/** Labelled input. type="password" gets a peek button; pass `options` for a select or `multiline` for a textarea. */
export default function Field({ label, icon, type = 'text', options, multiline, hint, onChange, value, ...props }) {
  const id = useId()
  const [peek, setPeek] = useState(false)
  const shared = { id, value: value ?? '', onChange: (e) => onChange(e.target.value), ...props }

  let control
  if (options) {
    control = (
      <select {...shared}>
        {options.map(([optionValue, text]) => (
          <option key={optionValue} value={optionValue}>
            {text}
          </option>
        ))}
      </select>
    )
  } else if (multiline) {
    control = <textarea rows={3} {...shared} />
  } else {
    control = <input type={type === 'password' && peek ? 'text' : type} {...shared} />
  }

  return (
    <div className="field">
      <label htmlFor={id}>{label}</label>
      <div className="field__box">
        {icon && (
          <span className="field__icon" aria-hidden="true">
            {icon}
          </span>
        )}
        {control}
        {type === 'password' && (
          <button type="button" className="field__peek" onClick={() => setPeek(!peek)} aria-pressed={peek}>
            {peek ? 'hide 🙈' : 'peek eye 👁️'}
          </button>
        )}
      </div>
      {hint && <small className="muted">{hint}</small>}
    </div>
  )
}
