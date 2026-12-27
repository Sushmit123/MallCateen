import { useState } from 'react'

import PageTitle from '../../components/admin/PageTitle'
import Panel from '../../components/admin/Panel'
import HourlyChart from '../../components/charts/HourlyChart'
import Leaderboard from '../../components/charts/Leaderboard'
import PieBreakdown from '../../components/charts/PieBreakdown'
import Podium from '../../components/charts/Podium'
import Button from '../../components/common/Button'
import Loader from '../../components/common/Loader'
import Tabs from '../../components/common/Tabs'
import { useGetAnalyticsQuery } from '../../features/analytics/analyticsApi'
import { useDownload } from '../../hooks/useDownload'
import { money, shortCompany } from '../../utils/format'
import { art } from '../../utils/menu'
import './AnalyticsPage.css'

const RANGES = [
  ['today', 'Today (Live)'],
  ['yesterday', 'Yesterday'],
  ['last7', 'Last 7 Days'],
  ['month', 'This Month'],
]

const PAYMENTS = {
  KHATA: ['Khata Book Tab', 'var(--chart-chai)'],
  UPI: ['UPI / Online', 'var(--chart-coffee)'],
  CASH: ['Cash / Pay per order', 'var(--chart-snacks)'],
}

export default function AnalyticsPage() {
  const [range, setRange] = useState('today')
  const [download, downloading] = useDownload()
  const { data, error, refetch } = useGetAnalyticsQuery(range, { pollingInterval: range === 'today' ? 30000 : 0 })

  return (
    <>
      <PageTitle icon="nav-chart" title="CHAI ANALYTICS" text="Data-driven snacking insights! Who drank what, when, and how much? ☕📊">
        <img src={art('trio')} alt="" />
        <Button variant="outline" busy={downloading} onClick={() => download('/analytics/report.pdf', `chai-analytics-${range}.pdf`, { range })}>
          ⬇ Download Report
        </Button>
      </PageTitle>
      <div className="analytics__bar">
        <Tabs label="Date range" options={RANGES} value={range} onChange={setRange} />
        {data && (
          <p>
            <strong>{data.orders}</strong> orders • <strong>{money(data.revenue)}</strong> revenue
          </p>
        )}
      </div>
      {!data ? (
        <Loader error={error} onRetry={refetch} />
      ) : (
        <div className="analytics__grid">
          <Panel title="Hourly Tea & Coffee Demand (The Chai Peak) 📈">
            <HourlyChart data={data.hourly} />
          </Panel>
          <Panel title="Most Loved Items (Leaderboard) 🏆">
            <Leaderboard items={data.top_items} />
          </Panel>
          <Panel title="Payment Method Breakdown 💰">
            <PieBreakdown unit="orders" empty="No orders in this period yet"
              slices={data.payments.map((p) => ({
                label: PAYMENTS[p.mode][0],
                color: PAYMENTS[p.mode][1],
                value: p.orders,
                note: `${p.orders} orders • ${money(p.amount)}`
                  + (p.mode === 'KHATA' && data.companies.length
                    ? ` (top: ${data.companies.map((c) => shortCompany(c.company)).join(', ')})` : ''),
              }))} />
          </Panel>
          <Panel title="Company Consumption Rank (Who drinks the most?) 🏢">
            <Podium companies={data.companies} />
          </Panel>
        </div>
      )}
    </>
  )
}
