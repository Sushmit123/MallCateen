import { useState } from 'react'

import Button from '../common/Button'
import './EditableRow.css'

/** Shows a value with an Edit button; editing changes the page's draft, saved later with SAVE CHANGES */
export default function EditableRow({ label, value, display, onChange, type = 'text', placeholder }) {
  const [editing, setEditing] = useState(false)
  return (
    <div className="edit-row">
      <div>
        <small className="muted">{label}</small>
        {editing ? (
          <input type={type} min={type === 'number' ? 0 : undefined} autoFocus value={value ?? ''} maxLength={100}
            placeholder={placeholder} aria-label={label} onChange={(e) => onChange(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && setEditing(false)} />
        ) : (
          <p>{display ?? (value || 'Not set')}</p>
        )}
      </div>
      <Button size="sm" variant="soft" onClick={() => setEditing(!editing)} aria-label={`${editing ? 'Finish editing' : 'Edit'} ${label}`}>
        {editing ? 'OK' : 'Edit'}
      </Button>
    </div>
  )
}
