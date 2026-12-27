import { useState } from 'react'
import { useDispatch } from 'react-redux'
import { Link, useOutletContext } from 'react-router-dom'

import Button from '../../components/common/Button'
import Modal from '../../components/common/Modal'
import Toggle from '../../components/common/Toggle'
import BackHeader from '../../components/customer/BackHeader'
import EditableRow from '../../components/customer/EditableRow'
import OtpStep from '../../components/customer/OtpStep'
import PasswordModal from '../../components/customer/PasswordModal'
import { loggedOut } from '../../features/auth/authSlice'
import { useChangeMobileMutation, useUpdateMeMutation } from '../../features/profile/profileApi'
import { useAction } from '../../hooks/useAction'
import { askNotificationPermission } from '../../hooks/useReadyAlerts'
import { money, phone, shortCompany } from '../../utils/format'
import { art } from '../../utils/menu'
import './ProfilePage.css'

const ALERTS = [
  ['notify_order_ready', 'Chai Ready Alerts', '🔔'],
  ['notify_whatsapp_receipt', 'Weekly Khata Receipt by WhatsApp', '💬'],
  ['notify_sms_receipt', 'SMS Receipt', '📱'],
]

export default function ProfilePage() {
  const me = useOutletContext()
  const dispatch = useDispatch()
  const run = useAction()
  const [draft, setDraft] = useState({}) // only what the user changed
  const [modal, setModal] = useState(null)
  const [updateMe, saving] = useUpdateMeMutation()
  const [changeMobile, changing] = useChangeMobileMutation()

  const khata = me.user_type === 'KHATA'
  const form = { ...me, ...draft }
  const set = (key) => (value) => setDraft({ ...draft, [key]: value })
  const row = (key) => ({ value: form[key], onChange: set(key) })

  const save = async () => {
    const changes = { ...draft }
    if (changes.auto_deduct_limit === '') changes.auto_deduct_limit = null
    if (await run(updateMe(changes), 'Saved. All good! 💾')) setDraft({})
  }

  return (
    <>
      <BackHeader title="Settings & Profile ⚙️" />
      <main className="profile">
        <section className="profile__card">
          <span className="profile__avatar">{me.full_name[0]}</span>
          <div>
            <h2>{me.full_name}</h2>
            <p className="muted">
              {khata ? `${shortCompany(me.company.company_name)} • Employee #${me.access_name}` : 'Mall customer'}
            </p>
            <p className="profile__mode">Mode: {khata ? 'Khata Book Tab Active 📗' : 'Pay per order 💵'}</p>
          </div>
        </section>

        <section>
          <h2>✏️ Account Details</h2>
          <div className="profile__mobile">
            <div>
              <small className="muted">Mobile Number</small>
              <p>{phone(me.mobile_number)}</p>
              <small className="muted">↳ Used for login &amp; order notifications</small>
            </div>
            <Button size="sm" variant="soft" onClick={() => setModal('mobile')}>
              Change ✏️
            </Button>
          </div>
          <EditableRow label="Full Name" {...row('full_name')} />
          {khata && (
            <>
              <div className="profile__row">
                <span>Company</span>
                <span>
                  {shortCompany(me.company.company_name)}
                  {me.company.wing_or_location && ` (${me.company.wing_or_location})`}
                </span>
              </div>
              <EditableRow label="Access Name (Khata login)" {...row('access_name')} />
              <div className="profile__row">
                <span>Password &amp; Security</span>
                <Button size="sm" variant="soft" onClick={() => setModal('password')}>
                  Change Password 🔑
                </Button>
              </div>
            </>
          )}
        </section>

        {khata && (
          <section>
            <h2>📘 Khata Book Settings</h2>
            <Link to="/khata" className="profile__row">
              <span>View My Khata Statement</span>
              <span>→</span>
            </Link>
            <EditableRow label="Auto-Deduct Limit" type="number" placeholder="No limit" {...row('auto_deduct_limit')}
              display={form.auto_deduct_limit ? `${money(form.auto_deduct_limit)} monthly limit` : 'No personal limit'} />
            <div className="profile__row">
              <span>Linked Manager</span>
              <span>{me.company.manager_name ?? 'Not set'}</span>
            </div>
          </section>
        )}

        <section>
          <h2>🔔 Notifications &amp; Preferences</h2>
          {ALERTS.filter(([key]) => khata || key === 'notify_order_ready').map(([key, label, icon]) => (
            <div key={key} className="profile__row">
              <span>{label}</span>
              <span className="profile__toggle">
                <Toggle tone="orange" label={label} checked={form[key]}
                  onChange={(on) => {
                    if (on && key === 'notify_order_ready') askNotificationPermission()
                    set(key)(on)
                  }} />
                {icon}
              </span>
            </div>
          ))}
        </section>

        <section>
          <h2>Funny Food Preferences</h2>
          <EditableRow label="Favorite Tea ☕" {...row('favorite_tea')} />
          <EditableRow label="Snack of Choice 🥟" {...row('favorite_snack')} />
        </section>

        <Button size="lg" variant="primary" block disabled={!Object.keys(draft).length} busy={saving.isLoading} onClick={save}>
          💾 SAVE CHANGES (All Good!)
        </Button>
        <Button variant="danger" className="profile__logout" onClick={() => dispatch(loggedOut())}>
          Log Out
        </Button>
        <p className="profile__mascot">
          <img src={art('chai-mug')} alt="" />
          Mascot says: Update your details so your chai never goes to the wrong desk! ☕🏃
        </p>
      </main>

      {modal === 'password' && <PasswordModal onClose={() => setModal(null)} />}
      {modal === 'mobile' && (
        <Modal title="Change mobile number 📱" onClose={() => setModal(null)}>
          <OtpStep submitLabel="Update number" busy={changing.isLoading}
            onVerify={async ({ mobile_number, otp }) => {
              if (await run(changeMobile({ mobile_number, otp }), 'Mobile number updated')) setModal(null)
            }} />
        </Modal>
      )}
    </>
  )
}
