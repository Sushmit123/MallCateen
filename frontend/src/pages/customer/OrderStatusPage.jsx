import { useOutletContext, useParams } from 'react-router-dom'

import Button from '../../components/common/Button'
import Loader from '../../components/common/Loader'
import AppHeader from '../../components/customer/AppHeader'
import OrderTracking from '../../components/customer/OrderTracking'
import { useCancelMyOrderMutation, useGetMyOrderQuery } from '../../features/orders/ordersApi'
import { useAction } from '../../hooks/useAction'
import { firstName, money, shortCompany } from '../../utils/format'
import { art, categoryArt } from '../../utils/menu'
import './OrderStatusPage.css'

const JOKES = {
  PENDING: 'Your order is doing stretches before the big brew! 🤸',
  BREWING: 'Your chai is currently getting its special adrak-elaichi massage! 💆☕',
  READY: 'It is hot, it is ready, and it misses you! 🏃',
  COMPLETED: 'Hope it was delicious. Same time tomorrow? 😋',
}

export default function OrderStatusPage() {
  const { id } = useParams()
  const me = useOutletContext()
  const run = useAction()
  const { data: order, error, refetch } = useGetMyOrderQuery(id, { pollingInterval: 5000 })
  const [cancel, cancelling] = useCancelMyOrderMutation()

  if (!order) return <Loader error={error} onRetry={refetch} />
  const cancelled = order.order_status === 'CANCELLED'

  return (
    <>
      <AppHeader />
      <main className="status-page">
        <div>
          <h1>My Cart &amp; Order Status 🛒✨</h1>
          <p className="muted">
            Order #{order.order_number} • Welcome, {firstName(me.full_name)}!
            {me.company && ` (${shortCompany(me.company.company_name)})`}
          </p>
        </div>

        <section className="status-page__card">
          <h2>Your Order Summary 📝</h2>
          <ul>
            {order.items.map((item) => (
              <li key={item.id}>
                <span>
                  {item.quantity}x {item.item_name_snapshot}
                  {item.customization && <small> ({item.customization})</small>}
                </span>
                <i />
                <strong>{money(item.subtotal)}</strong>
                <img src={categoryArt(item.category_snapshot)} alt="" />
              </li>
            ))}
          </ul>
          <p className="status-page__total">Total: {money(order.total_amount)}</p>
          <div className="status-page__payment">
            {order.payment_mode === 'KHATA' ? (
              <>
                <strong>Payment: Charged to {shortCompany(order.company_name)} Khata 📒</strong>
                <span>Khata Book Tab{me.company && ` • Balance: ${money(me.company.current_balance)}`}</span>
              </>
            ) : (
              <>
                <strong>Payment: {order.payment_mode === 'UPI' ? 'UPI 📱' : 'Cash 💵'}</strong>
                <span>{order.payment_status === 'PAID' ? 'Paid ✓' : 'Pay at the counter on pickup'}</span>
              </>
            )}
          </div>
          {order.notes && <p className="muted">Note: {order.notes}</p>}
        </section>

        <section className="status-page__card">
          <h2>Order Tracking 🗺️</h2>
          {cancelled ? (
            <div className="status-page__cancelled">
              <img src={art('sleepy-cup')} alt="" />
              <p>This order was cancelled{order.payment_mode === 'KHATA' && ' and removed from the Khata'}.</p>
            </div>
          ) : (
            <OrderTracking order={order} />
          )}
        </section>
        {!cancelled && <p className="status-page__joke">{JOKES[order.order_status]}</p>}
      </main>
      <footer className="status-page__footer">
        <Button size="lg" onClick={refetch}>
          🚀 TRACK ORDER LIVE
        </Button>
        {order.order_status === 'PENDING' && (
          <Button size="sm" variant="outline" busy={cancelling.isLoading} onClick={() => run(cancel(order.id), 'Order cancelled')}>
            Cancel order
          </Button>
        )}
        <small>Updates by itself. Need help? Meet the Kitchen Chief at the counter 👨‍🍳</small>
      </footer>
    </>
  )
}
