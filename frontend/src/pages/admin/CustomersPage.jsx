import { useState } from 'react'

import CompanyModal from '../../components/admin/CompanyModal'
import CompanyUsersModal from '../../components/admin/CompanyUsersModal'
import DataTable from '../../components/admin/DataTable'
import PageTitle from '../../components/admin/PageTitle'
import Panel from '../../components/admin/Panel'
import QuickCompanyForm from '../../components/admin/QuickCompanyForm'
import UserHistoryModal from '../../components/admin/UserHistoryModal'
import UserModal from '../../components/admin/UserModal'
import Button from '../../components/common/Button'
import Loader from '../../components/common/Loader'
import SearchBox from '../../components/common/SearchBox'
import SpeechBubble from '../../components/common/SpeechBubble'
import StatCard from '../../components/common/StatCard'
import Tabs from '../../components/common/Tabs'
import {
  useGetCompaniesQuery,
  useGetCustomerStatsQuery,
  useGetUsersQuery,
  useUpdateCompanyMutation,
} from '../../features/customers/customersApi'
import { useAction } from '../../hooks/useAction'
import { useDebounced } from '../../hooks/useDebounced'
import { money, phone, shortCompany } from '../../utils/format'
import { art } from '../../utils/menu'
import './CustomersPage.css'

const PAGE = 25
const USER_FILTERS = { all: {}, single: { user_type: 'SINGLE' }, blocked: { blocked: true } }

export default function CustomersPage() {
  const run = useAction()
  const [tab, setTab] = useState('all')
  const [search, setSearch] = useState('')
  const [limit, setLimit] = useState(PAGE)
  const [modal, setModal] = useState(null)
  const term = useDebounced(search.trim())

  const { data: stats } = useGetCustomerStatsQuery()
  const { data: companies, error, refetch } = useGetCompaniesQuery()
  const { data: users, isFetching } = useGetUsersQuery({ ...USER_FILTERS[tab], search: term, limit }, { skip: tab === 'companies' })
  const [updateCompany] = useUpdateCompanyMutation()
  if (!stats || !companies) return <Loader error={error} onRetry={refetch} />

  const requests = companies.filter((c) => c.status === 'PENDING')
  const digits = term.replace(/\s/g, '')
  const shownCompanies = companies.filter(
    (c) =>
      c.status !== 'PENDING' &&
      (tab === 'all' || tab === 'companies' || (tab === 'blocked' && c.status === 'BLOCKED')) &&
      (!term || c.company_name.toLowerCase().includes(term.toLowerCase()) || c.contact_phone.includes(digits)),
  )
  const shownUsers = tab === 'companies' ? [] : (users?.items ?? [])
  const close = () => setModal(null)
  const changeTab = (next) => {
    setTab(next)
    setLimit(PAGE)
  }

  return (
    <>
      <PageTitle icon="nav-people" title="CUSTOMERS & COMPANIES" text="Manage company Khata accounts and individual mall customers! 🏢">
        <img src={art('crew')} alt="" />
      </PageTitle>
      <div className="customers__grid">
        <div className="customers__main">
          <div className="customers__stats">
            <StatCard label="Total Registered Users:" value={stats.total_users} image="faces" tone={0} />
            <StatCard label="Partner Companies:" value={`${stats.partner_companies} Accounts`} image="building-big" tone={1} />
            <StatCard label="Active Khata Users:" value={stats.khata_users} image="open-book" tone={2} />
          </div>
          <Panel>
            <Tabs label="Customer type" value={tab} onChange={changeTab}
              options={[
                ['all', `All Customers (${stats.total_users})`],
                ['companies', `🏢 Companies (${stats.partner_companies})`],
                ['single', `👤 Single Users (${stats.single_users})`],
                ['blocked', `Blocked (${stats.blocked})`],
              ]} />
            <div className="customers__bar">
              <SearchBox value={search} onChange={setSearch} placeholder="Search by name, phone, or company..." />
              <Button variant="orange" onClick={() => setModal({ type: 'company' })}>
                + Company 🏢
              </Button>
              <Button variant="orange" onClick={() => setModal({ type: 'user' })}>
                + User 👤
              </Button>
            </div>
            <DataTable empty="Nobody found"
              head={['Entity / Customer', 'Type', 'Contact / Mobile', 'Associated Company', 'Khata Limit', 'Current Balance', 'Actions']}>
              {[
                ...shownCompanies.map((c) => (
                  <tr key={c.id}>
                    <td>
                      <div className="table__who">
                        <img src={art(/security/i.test(c.company_name) ? 'security' : 'building')} alt="" />
                        {c.company_name} {c.status === 'BLOCKED' && '🚫'}
                      </div>
                    </td>
                    <td>Company Account</td>
                    <td>{phone(c.contact_phone)}</td>
                    <td>{c.user_count} employees active</td>
                    <td>{money(c.credit_limit)}</td>
                    <td>
                      {money(c.current_balance)}
                      <small>{c.current_balance > 0 ? 'Pending' : 'All clear'}</small>
                    </td>
                    <td>
                      <div className="table__actions">
                        <Button size="sm" variant="outline" onClick={() => setModal({ type: 'members', company: c })}>
                          Manage Users
                        </Button>
                        <Button size="sm" variant="outline" onClick={() => setModal({ type: 'company', company: c })}>
                          Edit
                        </Button>
                      </div>
                    </td>
                  </tr>
                )),
                ...shownUsers.map((u) => (
                  <tr key={u.id}>
                    <td>
                      <div className="table__who">
                        <span className="customers__avatar">{u.full_name[0]}</span>
                        {u.full_name} {u.is_blocked && '🚫'}
                      </div>
                    </td>
                    <td>{u.user_type === 'KHATA' ? 'Khata User' : 'Single User'}</td>
                    <td>{phone(u.mobile_number)}</td>
                    <td>{u.company ? shortCompany(u.company.company_name) : 'Independent'}</td>
                    <td>
                      {u.user_type === 'SINGLE' ? 'N/A' : u.auto_deduct_limit != null ? money(u.auto_deduct_limit) : 'No limit'}
                      <small>{u.user_type === 'SINGLE' ? '(Pay per order)' : '(Personal, monthly)'}</small>
                    </td>
                    <td>
                      <small>{u.user_type === 'SINGLE' ? '(No Tab)' : '(On company tab)'}</small>
                    </td>
                    <td>
                      <div className="table__actions">
                        <Button size="sm" variant="outline" onClick={() => setModal({ type: 'history', user: u })}>
                          View History
                        </Button>
                        <Button size="sm" variant="outline" onClick={() => setModal({ type: 'user', user: u })}>
                          Edit
                        </Button>
                      </div>
                    </td>
                  </tr>
                )),
              ]}
            </DataTable>
            {tab !== 'companies' && users && users.total > shownUsers.length && limit < 500 && (
              <Button variant="soft" busy={isFetching} onClick={() => setLimit(Math.min(limit + PAGE * 2, 500))}>
                Show more ({users.total - shownUsers.length} left)
              </Button>
            )}
          </Panel>
        </div>

        <div className="customers__side">
          <QuickCompanyForm />
          <SpeechBubble image="samosa-suit">Corporate clients drink 3x more tea! ☕👔</SpeechBubble>
          {requests.map((c) => (
            <Panel key={c.id} title="🌟 New Request" className="customers__request">
              <p>
                <strong>{c.company_name}</strong> wants a Khata Book account!
                <br />
                {phone(c.contact_phone)} {c.manager_name && `• ${c.manager_name}`}
              </p>
              <div className="table__actions">
                <Button size="sm" variant="mint"
                  onClick={() => run(updateCompany({ id: c.id, status: 'ACTIVE' }), `${c.company_name} approved 🎉`)}>
                  Approve
                </Button>
                <Button size="sm" variant="outline"
                  onClick={() => run(updateCompany({ id: c.id, status: 'BLOCKED' }), `${c.company_name} declined`)}>
                  Decline
                </Button>
              </div>
            </Panel>
          ))}
        </div>
      </div>

      {modal?.type === 'company' && <CompanyModal company={modal.company} onClose={close} />}
      {modal?.type === 'history' && <UserHistoryModal user={modal.user} onClose={close} />}
      {modal?.type === 'user' && (
        <UserModal user={modal.user} company={modal.company} companies={companies.filter((c) => c.status !== 'PENDING')}
          onClose={() => setModal(modal.back ?? null)} />
      )}
      {modal?.type === 'members' && (
        <CompanyUsersModal company={modal.company} onClose={close}
          onEdit={(user) => setModal({ type: 'user', user, back: modal })}
          onAdd={() => setModal({ type: 'user', company: modal.company, back: modal })} />
      )}
    </>
  )
}
