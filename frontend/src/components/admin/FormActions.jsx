import Button from '../common/Button'
import './FormActions.css'

export default function FormActions({ onCancel, busy, label = 'Save' }) {
  return (
    <div className="form-actions">
      <Button variant="outline" onClick={onCancel}>
        Cancel
      </Button>
      <Button type="submit" variant="orange" busy={busy}>
        {label}
      </Button>
    </div>
  )
}
