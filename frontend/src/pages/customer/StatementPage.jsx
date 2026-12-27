import { useState } from 'react'
import { useOutletContext } from 'react-router-dom'

import Field from '../../components/common/Field'
import Loader from '../../components/common/Loader'
import BackHeader from '../../components/customer/BackHeader'
import OrderList from '../../components/customer/OrderList'
import { useGetMyStatementQuery } from '../../features/profile/profileApi'
import { isoDay, isoMonthStart, money, shortCompany } from '../../utils/format'
import './StatementPage.css'

export default function StatementPage() {
  const me = useOutletContext()
  const [range, setRange] = useState({ from: isoMonthStart(), to: isoDay() })
  const { currentData: data, error, refetch } = useGetMyStatementQuery(range, { skip: !range.from || !range.to })

  return (
    <>
      <BackHeader title="My Khata Statement 📒" to="/profile" image="khata-red" />
      <main className="statement">
        <div className="statement__range">
          <Field label="From" type="date" max={range.to} value={range.from} onChange={(from) => setRange({ ...range, from })} />
          <Field label="To" type="date" min={range.from} value={range.to} onChange={(to) => setRange({ ...range, to })} />
        </div>
        {!data ? (
          <Loader error={error} onRetry={refetch} />
        ) : (
          <>
            <section className="statement__total">
              <span>My Khata orders in this period</span>
              <strong>{money(data.total)}</strong>
              <small>
                This month: {money(data.used_this_month)}
                {data.auto_deduct_limit != null && ` of ${money(data.auto_deduct_limit)} limit`}
              </small>
              {me.company && (
                <small>
                  {shortCompany(me.company.company_name)} total balance: {money(me.company.current_balance)}
                </small>
              )}
            </section>
            {data.orders.length ? (
              <OrderList orders={data.orders} linkTo={(order) => `/orders/${order.id}`} />
            ) : (
              <p>No Khata orders in this period.</p>
            )}
          </>
        )}
      </main>
    </>
  )
}
