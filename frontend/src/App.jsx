import { lazy, Suspense } from 'react'
import { useSelector } from 'react-redux'
import { Navigate, Outlet, Route, Routes } from 'react-router-dom'

import './App.css'
import Loader from './components/common/Loader'
import Toasts from './components/common/Toasts'
import CustomerLayout from './layouts/CustomerLayout'
import LoginPage from './pages/auth/LoginPage'
import MenuPage from './pages/customer/MenuPage'

const AdminLayout = lazy(() => import('./layouts/AdminLayout'))
const AdminLoginPage = lazy(() => import('./pages/auth/AdminLoginPage'))
const OrdersPage = lazy(() => import('./pages/customer/OrdersPage'))
const OrderStatusPage = lazy(() => import('./pages/customer/OrderStatusPage'))
const ProfilePage = lazy(() => import('./pages/customer/ProfilePage'))
const StatementPage = lazy(() => import('./pages/customer/StatementPage'))
const DashboardPage = lazy(() => import('./pages/admin/DashboardPage'))
const LiveOrdersPage = lazy(() => import('./pages/admin/LiveOrdersPage'))
const MenuManagerPage = lazy(() => import('./pages/admin/MenuManagerPage'))
const KhataPage = lazy(() => import('./pages/admin/KhataPage'))
const CustomersPage = lazy(() => import('./pages/admin/CustomersPage'))
const AnalyticsPage = lazy(() => import('./pages/admin/AnalyticsPage'))
const KitchenSettingsPage = lazy(() => import('./pages/admin/KitchenSettingsPage'))

const HOME = { user: '/', admin: '/admin' }

/** Lets only `role` in; everyone else goes to the matching login page */
function Only({ role, login }) {
  const current = useSelector((state) => state.auth.role)
  return current === role ? <Outlet /> : <Navigate to={login} replace />
}

/** Login pages: someone who is already logged in goes straight home */
function Guest() {
  const role = useSelector((state) => state.auth.role)
  return role ? <Navigate to={HOME[role]} replace /> : <Outlet />
}

export default function App() {
  return (
    <div className="app">
      <Suspense fallback={<Loader />}>
        <Routes>
          <Route element={<Guest />}>
            <Route path="/login" element={<LoginPage />} />
            <Route path="/admin/login" element={<AdminLoginPage />} />
          </Route>

          <Route element={<Only role="user" login="/login" />}>
            <Route element={<CustomerLayout />}>
              <Route index element={<MenuPage />} />
              <Route path="orders" element={<OrdersPage />} />
              <Route path="orders/:id" element={<OrderStatusPage />} />
              <Route path="profile" element={<ProfilePage />} />
              <Route path="khata" element={<StatementPage />} />
            </Route>
          </Route>

          <Route path="admin" element={<Only role="admin" login="/admin/login" />}>
            <Route element={<AdminLayout />}>
              <Route index element={<DashboardPage />} />
              <Route path="orders" element={<LiveOrdersPage />} />
              <Route path="menu" element={<MenuManagerPage />} />
              <Route path="khata" element={<KhataPage />} />
              <Route path="customers" element={<CustomersPage />} />
              <Route path="analytics" element={<AnalyticsPage />} />
              <Route path="settings" element={<KitchenSettingsPage />} />
            </Route>
          </Route>

          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </Suspense>
      <Toasts />
    </div>
  )
}
