import { useGetUserOrdersQuery } from '../../features/orders/ordersApi'
import Loader from '../common/Loader'
import Modal from '../common/Modal'
import OrderList from '../customer/OrderList'
import './UserHistoryModal.css'

export default function UserHistoryModal({ user, onClose }) {
  const { data, error, refetch } = useGetUserOrdersQuery(user.id)
  return (
    <Modal wide title={`${user.full_name}'s orders 🧾`} onClose={onClose}>
      <div className="user-history">
        {!data && <Loader error={error} onRetry={refetch} />}
        {data?.length === 0 && <p>No orders yet.</p>}
        {data && <OrderList orders={data} />}
      </div>
    </Modal>
  )
}
