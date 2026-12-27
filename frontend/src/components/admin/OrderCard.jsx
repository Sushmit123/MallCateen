import { useChangeOrderStatusMutation } from '../../features/orders/ordersApi'
import { useAction } from '../../hooks/useAction'
import { minutesSince, money, shortCompany, time, timeAgo } from '../../utils/format'
import { NEXT_STEP } from '../../utils/orders'
import Button from '../common/Button'
import './OrderCard.css'

export default function OrderCard({ order }) {
  const run = useAction()
  const [changeStatus, { isLoading }] = useChangeOrderStatusMutation()
  const next = NEXT_STEP[order.order_status]
  const inKitchen = order.brewing_at ? minutesSince(order.brewing_at) : 0
  const progress = Math.min(95, Math.round((inKitchen / order.prep_time_mins) * 100))
  const unpaid = order.payment_mode !== 'KHATA' && order.payment_status !== 'PAID'

  const move = (status, message) => run(changeStatus({ id: order.id, status }), `#${order.order_number}: ${message}`)
  const cancel = () => {
    if (window.confirm(`Cancel order #${order.order_number}?`)) move('CANCELLED', 'cancelled')
  }

  return (
    <article className="order-card">
      <header>
        <h3>#{order.order_number}</h3>
        <strong>{money(order.total_amount)}</strong>
      </header>
      <p>
        User: {order.user_name} ({order.company_name ? `${shortCompany(order.company_name)} - Khata` : 'Single User'})
      </p>
      <ul>
        {order.items.map((item) => (
          <li key={item.id}>
            {item.quantity} {item.item_name_snapshot}
            {item.customization && <em> ({item.customization})</em>}
          </li>
        ))}
      </ul>
      {order.notes && <p className="order-card__note">📝 {order.notes}</p>}
      {order.order_status === 'READY' && (
        <p>
          Status: At Counter! {unpaid && <strong className="order-card__collect">Collect {money(order.total_amount)} ({order.payment_mode})</strong>}
        </p>
      )}

      {order.order_status === 'BREWING' && (
        <div className="order-card__progress">
          <progress max="100" value={progress} aria-label="Preparation progress" />
          <small>{progress}%</small>
        </div>
      )}
      <footer>
        <small>
          ⏰{' '}
          {order.order_status === 'BREWING'
            ? `${inKitchen}m in kitchen`
            : order.order_status === 'COMPLETED'
              ? `Picked up ${time(order.completed_at)}`
              : timeAgo(order.created_at)}
        </small>
        <div>
          {['PENDING', 'BREWING'].includes(order.order_status) && (
            <Button size="sm" variant="outline" onClick={cancel} disabled={isLoading}>
              Cancel
            </Button>
          )}
          {next && (
            <Button size="sm" variant={order.order_status === 'READY' ? 'green' : 'soft'} busy={isLoading}
              onClick={() => move(next.status, next.done)}>
              {next.label}
            </Button>
          )}
        </div>
      </footer>
    </article>
  )
}
