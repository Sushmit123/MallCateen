import { useState } from 'react'
import { Link } from 'react-router-dom'

import Button from '../../components/common/Button'
import Field from '../../components/common/Field'
import KhataRequestModal from '../../components/customer/KhataRequestModal'
import OtpStep from '../../components/customer/OtpStep'
import { useKhataLoginMutation, useVerifyOtpMutation } from '../../features/auth/authApi'
import { useAction } from '../../hooks/useAction'
import { art } from '../../utils/menu'
import './LoginPage.css'

export default function LoginPage() {
  const run = useAction()
  const [tab, setTab] = useState('khata')
  const [requesting, setRequesting] = useState(false)
  const [form, setForm] = useState({ company_name: '', access_name: '', password: '', remember: true })
  const [khataLogin, khata] = useKhataLoginMutation()
  const [verifyOtp, otp] = useVerifyOtpMutation()
  const bind = (key) => ({ value: form[key], onChange: (value) => setForm({ ...form, [key]: value }) })

  return (
    <main className="login">
      <img className="login__logo" src={art('logo')} alt="Mall Bites Canteen" />
      <h1>
        Welcome Back,
        <br />
        Hungry Human! 😋
      </h1>
      <p className="login__bubble">Did someone say Chai &amp; Snacks?</p>

      <div className="login__tabs">
        <button type="button" aria-pressed={tab === 'mobile'} onClick={() => setTab('mobile')}>
          <span aria-hidden="true">👤</span> Single User (Mobile)
        </button>
        <button type="button" aria-pressed={tab === 'khata'} onClick={() => setTab('khata')}>
          <img src={art('nav-book')} alt="" /> Company / Khata Login
        </button>
      </div>

      <section className="login__card">
        {tab === 'mobile' ? (
          <OtpStep askName busy={otp.isLoading} submitLabel="Let Me In! (I Need Chai) 🚀"
            onVerify={(data) => run(verifyOtp({ ...data, remember: true }))} />
        ) : (
          <form
            onSubmit={(e) => {
              e.preventDefault()
              run(khataLogin(form))
            }}
          >
            <Field label="Company Name" icon="🏢" placeholder="e.g. TechCorp, Initech" autoComplete="organization" required
              {...bind('company_name')} />
            <Field label="Access Name" icon="🪪" placeholder="e.g. Rahul Sharma, Employee ID" autoComplete="username" required
              {...bind('access_name')} />
            <Field label="Password" icon="🔑" type="password" autoComplete="current-password" required {...bind('password')} />
            <label className="login__remember">
              <input type="checkbox" checked={form.remember} onChange={(e) => setForm({ ...form, remember: e.target.checked })} />
              Remember my Khata account
            </label>
            <Button type="submit" size="lg" block busy={khata.isLoading}>
              Let Me In! (I Need Chai) 🚀
            </Button>
            <button type="button" className="login__switch" onClick={() => setTab('mobile')}>
              Or login with Mobile Number 📱
            </button>
            <button type="button" className="login__switch" onClick={() => setRequesting(true)}>
              New company? Ask for a Khata account
            </button>
          </form>
        )}
      </section>

      <p className="login__or">--- or --- 🥨</p>
      <Link to="/admin/login" className="login__admin">
        <img src={art('admin-chef')} alt="" />
        <span>
          <strong>Admin Login</strong>
          Admin Central Access →
        </span>
      </Link>
      <p>✨ Chai power loading... Please don&apos;t eat the screen! ✨</p>
      {requesting && <KhataRequestModal onClose={() => setRequesting(false)} />}
    </main>
  )
}
