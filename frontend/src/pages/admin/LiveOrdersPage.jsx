import { useState } from 'react'

import OrderCard from '../../components/admin/OrderCard'
import PageTitle from '../../components/admin/PageTitle'
import Loader from '../../components/common/Loader'
import SearchBox from '../../components/common/SearchBox'
import StatCard from '../../components/common/StatCard'
import Tabs from '../../components/common/Tabs'
import Toggle from '../../components/common/Toggle'
import { useGetLiveOrdersQuery } from '../../features/orders/ordersApi'
import { art } from '../../utils/menu'
import './LiveOrdersPage.css'

const COLUMNS = [
  { status: 'PENDING', title: '⏳ PENDING / RECEIVED', empty: 'No new orders' },
  { status: 'BREWING', title: '🔥 BREWING / PREPARING', empty: 'Nothing on the stove', image: 'pot' },
  { status: 'READY', title: '🛎️ READY FOR PICKUP', empty: 'Counter is empty', image: 'bell' },
  { status: 'COMPLETED', title: '✅ COMPLETED TODAY', empty: 'Nothing picked up yet today' },
]

export default function LiveOrdersPage() {
  const [auto, setAuto] = useState(true)
  const [filter, setFilter] = useState('ALL')
  const [search, setSearch] = useState('')
  const { data, error, refetch } = useGetLiveOrdersQuery(undefined, { pollingInterval: auto ? 5000 : 0 })
  if (!data) return <Loader error={error} onRetry={refetch} />

  const { counts } = data
  const term = search.trim().replace('#', '').toLowerCase()
  const orders = data.orders.filter(
    (o) => !term || String(o.order_number).includes(term) || o.user_name.toLowerCase().includes(term),
  )
  const columns = COLUMNS.filter((c) => (filter === 'ALL' ? c.status !== 'COMPLETED' : c.status === filter))

  return (
    <>
      <PageTitle icon="nav-bell" title="LIVE ORDERS MONITOR"
        text="Real-time kitchen orders from Mall Staff & Companies! Keep 'em steaming! ☕💨" />
      <div className="live__stats">
        <StatCard label="Pending:" value={`${counts.pending} Orders ⏳`} image="clock" tone={0} />
        <StatCard label="In the Pan / Brewing:" value={`${counts.brewing} 🍳`} image="pot" tone={1} />
        <StatCard label="Ready for Pickup:" value={counts.ready} image="bell" tone={3} />
      </div>
      <div className="live__bar">
        <SearchBox value={search} onChange={setSearch} placeholder="Search order # or name" />
        <Tabs label="Order status" value={filter} onChange={setFilter}
          options={[
            ['ALL', `All Orders (${counts.pending + counts.brewing + counts.ready})`],
            ['BREWING', `Brewing (${counts.brewing})`],
            ['READY', `Ready (${counts.ready})`],
            ['COMPLETED', `Completed (${counts.completed_today})`],
          ]} />
        <span className="live__auto">
          Auto-Refresh: <Toggle checked={auto} onChange={setAuto} label="Auto-refresh" />
        </span>
      </div>
      <div className={`live__board ${columns.length === 1 ? 'live__board--single' : ''}`}>
        {columns.map((column) => {
          const list = orders.filter((o) => o.order_status === column.status)
          return (
            <section key={column.status} className="live__column">
              <h2>
                {column.title} ({list.length}){column.image && <img src={art(column.image)} alt="" />}
              </h2>
              <div className="live__cards">
                {list.map((order) => (
                  <OrderCard key={order.id} order={order} />
                ))}
                {!list.length && <p className="muted">{column.empty}</p>}
              </div>
            </section>
          )
        })}
      </div>
    </>
  )
}
