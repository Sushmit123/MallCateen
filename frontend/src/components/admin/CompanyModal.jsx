import { useState } from 'react'

import { useCreateCompanyMutation, useUpdateCompanyMutation } from '../../features/customers/customersApi'
import { useAction } from '../../hooks/useAction'
import Field from '../common/Field'
import Modal from '../common/Modal'
import FormActions from './FormActions'
import './CompanyModal.css'

const BLANK = {
  company_name: '', wing_or_location: '', manager_name: '', contact_phone: '', billing_email: '', credit_limit: 10000,
}

export default function CompanyModal({ company, onClose }) {
  const run = useAction()
  const [create, creating] = useCreateCompanyMutation()
  const [update, updating] = useUpdateCompanyMutation()
  const [form, setForm] = useState(() => {
    if (!company) return BLANK
    return Object.fromEntries([...Object.keys(BLANK), 'status'].map((key) => [key, company[key] ?? '']))
  })
  const bind = (key) => ({ value: form[key], onChange: (value) => setForm({ ...form, [key]: value }) })

  const submit = async (e) => {
    e.preventDefault()
    const save = company ? update({ id: company.id, ...form }) : create(form)
    if (await run(save, `${form.company_name} saved 🏢`)) onClose()
  }

  return (
    <Modal title={company ? 'Edit Company 🏢' : 'Add New Company Tab 📒'} onClose={onClose}>
      <form className="form" onSubmit={submit}>
        <Field label="Company Name" required minLength={2} maxLength={150} {...bind('company_name')} />
        <Field label="Floor / Wing" maxLength={150} {...bind('wing_or_location')} />
        <div className="form__row">
          <Field label="Manager" maxLength={100} {...bind('manager_name')} />
          <Field label="Contact (WhatsApp)" type="tel" required {...bind('contact_phone')} />
        </div>
        <Field label="Billing Email" type="email" maxLength={150} {...bind('billing_email')} />
        <Field label="Khata Credit Limit (₹)" type="number" min="0" step="0.01" required {...bind('credit_limit')} />
        {company && (
          <div className="company-status">
            <Field label="Status" {...bind('status')}
              options={[['ACTIVE', 'Active'], ['BLOCKED', 'Blocked (no Khata orders)'], ['PENDING', 'Waiting for approval']]} />
          </div>
        )}
        <FormActions onCancel={onClose} busy={creating.isLoading || updating.isLoading} label="Save Company" />
      </form>
    </Modal>
  )
}
