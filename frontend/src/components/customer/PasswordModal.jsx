import { useState } from 'react'

import { useChangePasswordMutation } from '../../features/profile/profileApi'
import { useAction } from '../../hooks/useAction'
import Button from '../common/Button'
import Field from '../common/Field'
import Modal from '../common/Modal'
import './PasswordModal.css'

export default function PasswordModal({ onClose }) {
  const run = useAction()
  const [changePassword, { isLoading }] = useChangePasswordMutation()
  const [form, setForm] = useState({ current_password: '', new_password: '' })

  const submit = async (e) => {
    e.preventDefault()
    if (await run(changePassword(form), 'Password changed 🔑')) onClose()
  }

  return (
    <Modal title="Change Password 🔑" onClose={onClose}>
      <form className="password-form" onSubmit={submit}>
        <Field label="Current password" type="password" required autoComplete="current-password"
          value={form.current_password} onChange={(v) => setForm({ ...form, current_password: v })} />
        <Field label="New password" type="password" required minLength={6} autoComplete="new-password" hint="At least 6 characters"
          value={form.new_password} onChange={(v) => setForm({ ...form, new_password: v })} />
        <Button type="submit" block busy={isLoading}>
          Save Password
        </Button>
      </form>
    </Modal>
  )
}
