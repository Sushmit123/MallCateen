import { useDispatch } from 'react-redux'
import { useLocation } from 'react-router-dom'

import { useGetAdminQuery } from '../../features/auth/authApi'
import { loggedOut } from '../../features/auth/authSlice'
import { useGetSettingsQuery } from '../../features/settings/settingsApi'
import { art } from '../../utils/menu'
import Button from '../common/Button'
import './AdminHeader.css'

const TITLES = {
  '/admin': ['Admin Dashboard', 'Admin Central', 'chai-mustache', 'coffee-runner'],
  '/admin/orders': ['Live Orders', 'Kitchen Dispatch Station 🛎️🔥', 'samosa-dance', 'chai-wave'],
  '/admin/menu': ['Menu Manager', "What's Cookin' Today?", 'nav-bowl', 'samosa-chef'],
  '/admin/khata': ['Khata Book Ledger', 'Admin Central', 'coffee-run', 'chai-hi'],
  '/admin/customers': ['Customers & Companies', 'The Hungry Mall Crew 🏢', 'nav-people', 'building-big'],
  '/admin/analytics': ['Chai Analytics', 'Canteen Insights 📊', 'nav-chart', 'trophy-mug'],
  '/admin/settings': ['Admin Central', 'Kitchen Settings & Control', 'samosa-chef', 'sleepy-cup'],
}

export default function AdminHeader() {
  const dispatch = useDispatch()
  const { pathname } = useLocation()
  const { data: admin } = useGetAdminQuery()
  const { data: settings } = useGetSettingsQuery(undefined, { pollingInterval: 60000 })
  const [title, subtitle, left, right] = TITLES[pathname.replace(/\/$/, '')] ?? TITLES['/admin']

  return (
    <header className="admin-header">
      <div className="admin-header__brand">
        <img src={art('brand')} alt="Mall Bites Canteen" />
        <span>(Admin Dashboard)</span>
      </div>
      <div className="admin-header__title">
        <img src={art(left)} alt="" />
        <div>
          <h1>{title}</h1>
          <p>– {subtitle}</p>
        </div>
        <img src={art(right)} alt="" />
      </div>
      <div className="admin-header__me">
        <div className="admin-header__name">
          <strong>{admin?.full_name}</strong>
          <img src={art('admin-chef')} alt="" />
          <Button size="sm" variant="outline" onClick={() => dispatch(loggedOut())}>
            Log out
          </Button>
        </div>
        {settings && (
          <p className={`admin-header__status ${settings.accepting_orders ? '' : 'admin-header__status--closed'}`}>
            {settings.accepting_orders ? 'Canteen Open & Buzzing! ☕🔥' : 'Canteen Closed 😴'}
          </p>
        )}
      </div>
    </header>
  )
}
