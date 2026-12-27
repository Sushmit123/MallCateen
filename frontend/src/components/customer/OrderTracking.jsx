import { minutesSince, time } from '../../utils/format'
import { art } from '../../utils/menu'
import './OrderTracking.css'

const STEP = { PENDING: 1, BREWING: 2, READY: 3, COMPLETED: 4 }

export default function OrderTracking({ order }) {
  const step = STEP[order.order_status]
  const left = order.brewing_at ? order.prep_time_mins - minutesSince(order.brewing_at) : null
  const steps = [
    ['Order Received 👍', `Confirmed at ${time(order.created_at)} ✓`],
    [
      'Brewing Magic! 🔮☕',
      step === 2
        ? `Happening now • ${left > 0 ? `~${left} mins left` : 'almost done!'}`
        : step > 2
          ? `Done at ${time(order.ready_at)} ✓`
          : 'Waiting for the kitchen',
      'brewing',
    ],
    [
      'Ready to Sip! 🛎️',
      step === 4 ? `Picked up at ${time(order.completed_at)} ✓` : 'Collect at Canteen Counter',
      'ready-bell',
    ],
  ]

  return (
    <ol className="tracking">
      {steps.map(([title, text, image], i) => {
        const number = i + 1
        // Step 1 is done as soon as the order exists; the others are done when a later one starts
        const done = step > number || number === 1
        const state = done ? 'done' : step === number ? 'now' : 'next'
        return (
          <li key={title} className={`tracking__step tracking__step--${state}`} aria-current={state === 'now' ? 'step' : undefined}>
            <span className="tracking__dot">{done ? '✓' : number}</span>
            <div>
              <h3>{title}</h3>
              <p>{text}</p>
            </div>
            {image && <img src={art(image)} alt="" />}
          </li>
        )
      })}
    </ol>
  )
}
