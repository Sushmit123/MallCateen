import Loader from '../../components/common/Loader'
import BackHeader from '../../components/customer/BackHeader'
import OrderList from '../../components/customer/OrderList'
import { useGetMyOrdersQuery } from '../../features/orders/ordersApi'
import './OrdersPage.css'

export default function OrdersPage() {
  const { data: orders, error, refetch } = useGetMyOrdersQuery()
  return (
    <>
      <BackHeader title="My Orders 🧾" image="chai-wave" />
      <main className="orders-page">
        {!orders && <Loader error={error} onRetry={refetch} />}
        {orders?.length === 0 && <p>No orders yet. Your first chai is waiting! ☕</p>}
        {orders && <OrderList orders={orders} linkTo={(order) => `/orders/${order.id}`} />}
      </main>
    </>
  )
}
