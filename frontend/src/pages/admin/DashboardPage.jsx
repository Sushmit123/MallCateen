import { Link } from 'react-router-dom'

import DataTable from '../../components/admin/DataTable'
import Panel from '../../components/admin/Panel'
import HourlyChart from '../../components/charts/HourlyChart'
import PieBreakdown from '../../components/charts/PieBreakdown'
import Button from '../../components/common/Button'
import Loader from '../../components/common/Loader'
import StatCard from '../../components/common/StatCard'
import { useGetDashboardQuery } from '../../features/analytics/analyticsApi'
import { useChangeOrderStatusMutation } from '../../features/orders/ordersApi'
import { useAction } from '../../hooks/useAction'
import { money, shortCompany } from '../../utils/format'
import { art, CATEGORY_COLORS, CATEGORY_LABELS } from '../../utils/menu'
import { NEXT_STEP, STATUS_LABELS } from '../../utils/orders'
import './DashboardPage.css'

export default function DashboardPage() {
  const run = useAction()
  const { data, error, refetch } = useGetDashboardQuery(undefined, { pollingInterval: 15000 })
  const [changeStatus, { isLoading }] = useChangeOrderStatusMutation()
  if (!data) return <Loader error={error} onRetry={refetch} />

  const slices = data.categories.map((c) => ({
    label: CATEGORY_LABELS[c.category],
    value: c.quantity,
    color: CATEGORY_COLORS[c.category],
  }))

  return (
    <>
      <div className="dashboard__stats">
        <StatCard label="Today's Orders:" value={data.orders} note="(Chai-powered!)" image="rocket" tone={0} />
        <StatCard label="Today's Revenue:" value={money(data.revenue)} image="money-bag" tone={1} />
        <StatCard label="Khata Book Tab:" value={money(data.khata_outstanding)} note="Outstanding" image="khata-red" tone={2} />
        <StatCard label="Most Popular:" value={data.most_popular?.name ?? 'Nothing yet'} image="coffee-cup" tone={3}
          note={data.most_popular && `(${data.most_popular.quantity} sold today!)`} />
      </div>

      <div className="dashboard__charts">
        <Panel title="Hourly Chai vs Coffee Rush">
          <HourlyChart data={data.hourly} />
        </Panel>
        <Panel title="What's Selling Today">
          <PieBreakdown slices={slices} unit="items" empty="No sales yet today" />
          <p className="dashboard__samosa">
            Samosa Counter: <strong>{data.samosas_today} fried today!</strong>
            <img src={art('samosa-cool')} alt="" />
          </p>
        </Panel>
      </div>

      <div className="dashboard__bottom">
        <Panel title="LIVE ORDERS QUEUE" action={<Link to="/admin/orders">See all →</Link>}>
          <DataTable head={['Order', 'User', 'Items', 'Status', 'Total', 'Action']} empty="No live orders. Time for your own chai ☕">
            {data.queue.map((order) => (
              <tr key={order.id}>
                <td>#{order.order_number}</td>
                <td>
                  {order.user_name}
                  <small>({order.company_name ? `${shortCompany(order.company_name)} - Khata Tab` : 'Single User'})</small>
                </td>
                <td>
                  {order.items.map((i) => (
                    <div key={i.id}>
                      {i.quantity} {i.item_name_snapshot}
                    </div>
                  ))}
                </td>
                <td>{STATUS_LABELS[order.order_status]}</td>
                <td>{money(order.total_amount)}</td>
                <td>
                  <Button size="sm" variant="mint" disabled={isLoading}
                    onClick={() => run(changeStatus({ id: order.id, status: NEXT_STEP[order.order_status].status }),
                      `#${order.order_number}: ${NEXT_STEP[order.order_status].done}`)}>
                    {NEXT_STEP[order.order_status].label}
                  </Button>
                </td>
              </tr>
            ))}
          </DataTable>
        </Panel>
        <Panel title="Khata Book Alerts 📕">
          <ul className="dashboard__alerts">
            {data.khata_alerts.map((c) => (
              <li key={c.id}>
                {shortCompany(c.company_name)} - {money(c.balance)} pending
                {c.balance >= c.credit_limit * 0.8 && <strong> ⚠️ near limit</strong>}
              </li>
            ))}
            {!data.khata_alerts.length && <li>All tabs are clear 🎉</li>}
          </ul>
          <div className="dashboard__brew">
            <h2>Fast Order Dispatch Station</h2>
            <img src={art('stopwatch')} alt="" />
            <p>Avg Brew Time: {data.avg_brew_mins != null ? `${data.avg_brew_mins} mins` : 'no data yet'}</p>
          </div>
        </Panel>
      </div>
    </>
  )
}
