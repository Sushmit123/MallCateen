import { art, MENU_GROUPS } from '../../utils/menu'
import './CategoryPicker.css'

/** Tap a category to filter; tap it again to see everything */
export default function CategoryPicker({ value, onChange }) {
  return (
    <div className="categories" role="group" aria-label="Menu categories">
      {MENU_GROUPS.map((group) => (
        <button key={group.key} type="button" aria-pressed={value === group.key}
          onClick={() => onChange(value === group.key ? null : group.key)}>
          <img src={art(group.art)} alt="" />
          {group.label}
        </button>
      ))}
    </div>
  )
}
