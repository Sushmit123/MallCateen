import { Outlet } from 'react-router-dom'

import AdminHeader from '../components/admin/AdminHeader'
import Sidebar from '../components/admin/Sidebar'
import './AdminLayout.css'

export default function AdminLayout() {
  return (
    <div className="admin">
      <AdminHeader />
      <Sidebar />
      <main className="admin__main">
        <Outlet />
      </main>
    </div>
  )
}
