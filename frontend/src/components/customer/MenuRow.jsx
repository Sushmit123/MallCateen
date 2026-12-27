import { useDispatch } from 'react-redux'

import { customizationChanged, quantityChanged } from '../../features/cart/cartSlice'
import { money } from '../../utils/format'
import { itemArt } from '../../utils/menu'
import Button from '../common/Button'
import './MenuRow.css'

const SUGAR = [
  [null, 'Normal'],
  ['Less Sugar', 'Less sugar'],
  ['Without Sugar', 'No sugar'],
]

export default function MenuRow({ item, line, disabled }) {
  const dispatch = useDispatch()
  const change = (by) => dispatch(quantityChanged({ id: item.id, change: by }))

  return (
    <li className={`menu-row ${item.is_in_stock ? '' : 'menu-row--out'}`}>
      <img src={itemArt(item)} alt="" loading="lazy" />
      <div className="menu-row__text">
        <h3>{item.name}</h3>
        <p>{item.description}</p>
        <strong>{money(item.price)}</strong>
        {line && item.sugar_customizable && (
          <div className="menu-row__sugar" role="group" aria-label={`Sugar for ${item.name}`}>
            {SUGAR.map(([value, label]) => (
              <button key={label} type="button" aria-pressed={line.customization === value}
                onClick={() => dispatch(customizationChanged({ id: item.id, customization: value }))}>
                {label}
              </button>
            ))}
          </div>
        )}
      </div>
      {line ? (
        <div className="menu-row__stepper">
          <button type="button" onClick={() => change(-1)} aria-label={`One less ${item.name}`}>
            −
          </button>
          <output>{line.quantity}</output>
          <button type="button" onClick={() => change(1)} disabled={!item.is_in_stock} aria-label={`One more ${item.name}`}>
            +
          </button>
        </div>
      ) : (
        <Button size="sm" className="menu-row__add" disabled={disabled || !item.is_in_stock} onClick={() => change(1)}
          aria-label={`Add ${item.name}`}>
          {item.is_in_stock ? '+ Add' : 'Sold out'}
        </Button>
      )}
    </li>
  )
}
