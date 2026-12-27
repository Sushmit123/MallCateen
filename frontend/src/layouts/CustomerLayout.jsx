import { Outlet } from 'react-router-dom'

import Loader from '../components/common/Loader'
import { useGetMeQuery } from '../features/profile/profileApi'
import { useReadyAlerts } from '../hooks/useReadyAlerts'
import './CustomerLayout.css'

export default function CustomerLayout() {
  const { data: me, error, refetch } = useGetMeQuery()
  useReadyAlerts(me?.notify_order_ready)

  return <div className="phone">{me ? <Outlet context={me} /> : <Loader error={error} onRetry={refetch} />}</div>
}
