import { Link } from 'react-router-dom'

import { dateTime, money } from '../../utils/format'
import './OrderList.css'

const STATUS = {
  PENDING: '⏳ Received',
  BREWING: '🔥 Brewing',
  READY: '🛎️ Ready!',
  COMPLETED: '✓ Picked up',
  CANCELLED: '✕ Cancelled',
}

/** linkTo(order) makes each row a link; leave it out for a plain list */
export default function OrderList({ orders, linkTo }) {
  return (
    <ul className="order-list">
      {orders.map((order) => {
        const Row = linkTo ? Link : 'div'
        return (
          <li key={order.id}>
            <Row className="order-list__row" {...(linkTo && { to: linkTo(order) })}>
              <strong>#{order.order_number}</strong>
              <span className={`order-list__status order-list__status--${order.order_status}`}>{STATUS[order.order_status]}</span>
              <strong>{money(order.total_amount)}</strong>
              <p>{order.items.map((i) => `${i.quantity}x ${i.item_name_snapshot}`).join(', ')}</p>
              <small className="muted">
                {dateTime(order.created_at)} • {order.payment_mode}
              </small>
            </Row>
          </li>
        )
      })}
    </ul>
  )
}
