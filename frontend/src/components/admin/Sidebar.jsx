import { NavLink } from 'react-router-dom'

import { useGetOrderCountsQuery } from '../../features/orders/ordersApi'
import { art } from '../../utils/menu'
import './Sidebar.css'

export default function Sidebar() {
  const { data: counts } = useGetOrderCountsQuery(undefined, { pollingInterval: 10000 })
  const links = [
    ['/admin', 'nav-chart', 'Dashboard', '(Home)'],
    ['/admin/orders', 'nav-bell', 'Live Orders', counts && `(${counts.pending} Pending)`],
    ['/admin/menu', 'nav-bowl', 'Menu Manager'],
    ['/admin/khata', 'nav-book', 'Khata Book Ledger', '(Credit Accounts)'],
    ['/admin/customers', 'nav-people', 'Customers & Companies'],
    ['/admin/analytics', 'nav-chart', 'Chai Analytics'],
    ['/admin/settings', 'nav-gear', 'Kitchen Settings'],
  ]
  return (
    <nav className="sidebar" aria-label="Admin">
      {links.map(([to, icon, label, note]) => (
        <NavLink key={to} to={to} end className="sidebar__link">
          <img src={art(icon)} alt="" />
          <span>
            {label}
            {note && <small>{note}</small>}
          </span>
        </NavLink>
      ))}
      <img className="sidebar__sticker" src={art('keep-calm')} alt="Keep calm and brew on!" />
    </nav>
  )
}
