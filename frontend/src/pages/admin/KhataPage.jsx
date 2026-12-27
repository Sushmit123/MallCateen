import { useState } from 'react'

import CompanyModal from '../../components/admin/CompanyModal'
import DataTable from '../../components/admin/DataTable'
import LedgerModal from '../../components/admin/LedgerModal'
import PageTitle from '../../components/admin/PageTitle'
import Panel from '../../components/admin/Panel'
import PaymentModal from '../../components/admin/PaymentModal'
import ReceiptModal from '../../components/admin/ReceiptModal'
import Button from '../../components/common/Button'
import Loader from '../../components/common/Loader'
import SearchBox from '../../components/common/SearchBox'
import SpeechBubble from '../../components/common/SpeechBubble'
import StatCard from '../../components/common/StatCard'
import { useGetCompaniesQuery } from '../../features/customers/customersApi'
import { useGetKhataSummaryQuery } from '../../features/khata/khataApi'
import { useDownload } from '../../hooks/useDownload'
import { money, shortCompany, timeAgo } from '../../utils/format'
import { art } from '../../utils/menu'
import './KhataPage.css'

export default function KhataPage() {
  const [search, setSearch] = useState('')
  const [modal, setModal] = useState(null)
  const [download, downloading] = useDownload()
  const summary = useGetKhataSummaryQuery(undefined, { pollingInterval: 30000 })
  const companies = useGetCompaniesQuery(undefined, { pollingInterval: 30000 })
  const error = summary.error || companies.error
  const retry = () => {
    summary.refetch()
    companies.refetch()
  }
  if (!summary.data || !companies.data) return <Loader error={error} onRetry={retry} />

  const { data } = summary
  const rows = companies.data.filter(
    (c) => c.status !== 'PENDING' && c.company_name.toLowerCase().includes(search.trim().toLowerCase()),
  )
  const close = () => setModal(null)

  return (
    <>
      <PageTitle icon="nav-book" title="Khata Book Ledger (Company & Staff Credit Tabs)" text="Keeping tabs on who owes chai money! ☕✍️" />
      <div className="khata__stats">
        <StatCard label="Total Khata Pending:" value={money(data.total_pending)} note="Tab open • Payday coming soon! 💸" image="book-coins" tone={0} />
        <StatCard label="Active Companies:" value={data.active_companies} note="Companies & Mall teams 🏢" image="building-people" tone={1} />
        <StatCard label="Top Chai Drinker:" value={data.top_chai_company ? shortCompany(data.top_chai_company) : 'Nobody yet'}
          note={`${data.top_chai_cups} cups consumed this month! 👑☕`} image="crown-glass" tone={3} />
      </div>
      <div className="khata__grid">
        <Panel title="🏢 ACTIVE COMPANY TABS & LEDGERS"
          action={<SearchBox value={search} onChange={setSearch} placeholder="Search company..." />}>
          <DataTable head={['Company', 'Balance', 'Users', 'Last Order', 'Actions']} empty="No companies found">
            {rows.map((c) => (
              <tr key={c.id}>
                <td>
                  <button type="button" className="khata__company" onClick={() => setModal({ type: 'ledger', company: c })}
                    title="Open ledger">
                    <img src={art('nav-book')} alt="" />
                    {shortCompany(c.company_name)}
                    {c.status === 'BLOCKED' && ' 🚫'}
                  </button>
                </td>
                <td>
                  <strong>{money(c.current_balance)}</strong>
                  <small>{c.current_balance > 0 ? 'Pending' : 'All clear'}</small>
                </td>
                <td>
                  <strong>{c.user_count}</strong>
                  <small>Users Active</small>
                </td>
                <td>
                  {c.last_order_at ? timeAgo(c.last_order_at) : 'Never'}
                  {c.last_order_items && <small>({c.last_order_items})</small>}
                </td>
                <td>
                  <div className="table__actions">
                    <Button size="sm" variant="mint" disabled={c.current_balance <= 0} onClick={() => setModal({ type: 'pay', company: c })}>
                      Mark Paid
                    </Button>
                    <Button size="sm" variant="mint" onClick={() => setModal({ type: 'receipt', company: c })}>
                      Send Reminder 🔔
                    </Button>
                  </div>
                </td>
              </tr>
            ))}
          </DataTable>
          <p className="khata__total">Total Outstanding: {money(data.total_pending)}</p>
        </Panel>
        <div className="khata__side">
          <Panel title="Quick Ledger Actions ✍️">
            <Button variant="soft" onClick={() => setModal({ type: 'company' })}>
              + Add New Company Tab
            </Button>
            <Button variant="soft" busy={downloading} onClick={() => download('/khata/ledger.pdf', 'khata-ledger.pdf')}>
              ⬇ Download Ledger PDF
            </Button>
          </Panel>
          <Panel>
            <div className="khata__nudges">
              <img src={art('megaphone')} alt="" />
              <p>
                <strong>Chai Reminder Status:</strong>
                <br />
                {data.reminders_today} friendly {data.reminders_today === 1 ? 'nudge' : 'nudges'} sent today! ☕
              </p>
            </div>
          </Panel>
          <SpeechBubble image="samosa-dance">Clear the tab, get more samosas! 🥟</SpeechBubble>
        </div>
      </div>
      {modal?.type === 'company' && <CompanyModal onClose={close} />}
      {modal?.type === 'pay' && <PaymentModal company={modal.company} onClose={close} />}
      {modal?.type === 'ledger' && <LedgerModal company={modal.company} onClose={close} />}
      {modal?.type === 'receipt' && <ReceiptModal company={modal.company} onClose={close} />}
    </>
  )
}
