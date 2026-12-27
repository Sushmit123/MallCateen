import { useState } from 'react'

import { useCreateUserMutation, useUpdateUserMutation } from '../../features/customers/customersApi'
import { useAction } from '../../hooks/useAction'
import Field from '../common/Field'
import Modal from '../common/Modal'
import Tabs from '../common/Tabs'
import Toggle from '../common/Toggle'
import FormActions from './FormActions'
import './UserModal.css'

/** Add a customer (optionally already inside `company`) or edit an existing `user` */
export default function UserModal({ user, company, companies, onClose }) {
  const run = useAction()
  const [create, creating] = useCreateUserMutation()
  const [update, updating] = useUpdateUserMutation()
  const [form, setForm] = useState({
    user_type: user?.user_type ?? (company ? 'KHATA' : 'SINGLE'),
    company_id: user?.company?.id ?? company?.id ?? '',
    full_name: user?.full_name ?? '',
    mobile_number: user?.mobile_number ?? '',
    access_name: user?.access_name ?? '',
    password: '',
    auto_deduct_limit: user?.auto_deduct_limit ?? '',
    is_blocked: user?.is_blocked ?? false,
  })
  const khata = form.user_type === 'KHATA'
  const bind = (key) => ({ value: form[key], onChange: (value) => setForm({ ...form, [key]: value }) })

  const submit = async (e) => {
    e.preventDefault()
    const body = { full_name: form.full_name, mobile_number: form.mobile_number }
    if (khata) {
      body.access_name = form.access_name
      body.auto_deduct_limit = form.auto_deduct_limit === '' ? null : form.auto_deduct_limit
      if (form.password) body.password = form.password
    }
    const save = user
      ? update({ id: user.id, ...body, is_blocked: form.is_blocked })
      : create({ ...body, user_type: form.user_type, company_id: khata ? form.company_id : null })
    if (await run(save, `${form.full_name} saved 👤`)) onClose()
  }

  return (
    <Modal title={user ? 'Edit Customer 👤' : 'Add New User 👤'} onClose={onClose}>
      <form className="form" onSubmit={submit}>
        {!user && (
          <Tabs label="Customer type" {...bind('user_type')} options={[['SINGLE', '👤 Single User'], ['KHATA', '📒 Khata User']]} />
        )}
        <Field label="Full Name" required maxLength={100} {...bind('full_name')} />
        <Field label="Mobile Number" type="tel" required {...bind('mobile_number')} />
        {khata && (
          <>
            <Field label="Company" required disabled={Boolean(user)} {...bind('company_id')}
              options={[['', 'Choose a company'], ...companies.map((c) => [c.id, c.company_name])]} />
            <div className="form__row">
              <Field label="Access Name / Employee ID" required maxLength={100} {...bind('access_name')} />
              <Field label="Monthly limit (₹)" type="number" min="0" placeholder="No limit" {...bind('auto_deduct_limit')} />
            </div>
            <Field label={user ? 'New password (leave empty to keep)' : 'Password'} type="password" minLength={6}
              required={!user} autoComplete="new-password" {...bind('password')} />
          </>
        )}
        {user && (
          <div className="form__switch user-block">
            Block this customer
            <Toggle label="Block this customer" tone="orange" checked={form.is_blocked} onChange={bind('is_blocked').onChange} />
          </div>
        )}
        <FormActions onCancel={onClose} busy={creating.isLoading || updating.isLoading} label="Save User" />
      </form>
    </Modal>
  )
}
