import { useState } from 'react'
import { useDispatch } from 'react-redux'
import { Link } from 'react-router-dom'

import Button from '../../components/common/Button'
import Field from '../../components/common/Field'
import { useAdminLoginMutation } from '../../features/auth/authApi'
import { notify } from '../../features/ui/uiSlice'
import { useAction } from '../../hooks/useAction'
import { art } from '../../utils/menu'
import './AdminLoginPage.css'

export default function AdminLoginPage() {
  const run = useAction()
  const dispatch = useDispatch()
  const [login, { isLoading }] = useAdminLoginMutation()
  const [form, setForm] = useState({ email: '', password: '', remember: false })

  return (
    <main className="admin-login">
      {['timer', 'samosa-cool-big', 'kettle', 'coffee-run'].map((name, i) => (
        <img key={name} src={art(name)} alt="" className={`admin-login__deco admin-login__deco--${i}`} />
      ))}
      <img className="admin-login__logo" src={art('admin-logo')} alt="Mall Bites Canteen" />
      <p className="admin-login__ribbon">🧑‍🍳 ADMIN CENTRAL PORTAL — Authorized Staff Only!</p>
      <p>
        Please enter your secret recipe of credentials!
        <br />
        No unauthorized snack thieves allowed! 🚫🥐
      </p>
      <form
        className="admin-login__card"
        onSubmit={(e) => {
          e.preventDefault()
          run(login(form))
        }}
      >
        <h1>Admin Sign In 🔐</h1>
        <Field label="Admin Username / Email" icon="👨‍🍳" type="email" placeholder="e.g., admin@mallbites.com" required
          autoComplete="username" value={form.email} onChange={(email) => setForm({ ...form, email })} />
        <Field label="Secret Admin Password" icon="🔒" type="password" required autoComplete="current-password"
          value={form.password} onChange={(password) => setForm({ ...form, password })} />
        <label className="admin-login__remember">
          <input type="checkbox" checked={form.remember} onChange={(e) => setForm({ ...form, remember: e.target.checked })} />
          I am the real Canteen Chief (Keep me logged in)
        </label>
        <button type="button" className="admin-login__forgot"
          onClick={() => dispatch(notify('Ask the person who runs the canteen server to reset your password'))}>
          Forgot Password? (Ask the kitchen staff ☕)
        </button>
        <Button type="submit" size="lg" block busy={isLoading}>
          🚀 OPEN THE CANTEEN DASHBOARD!
        </Button>
        <Link to="/login">← Back to Mall Customer Menu</Link>
      </form>
    </main>
  )
}
