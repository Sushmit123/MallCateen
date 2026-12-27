import { useState } from 'react'

import { useCreateCompanyMutation } from '../../features/customers/customersApi'
import { useAction } from '../../hooks/useAction'
import Button from '../common/Button'
import Field from '../common/Field'
import Panel from './Panel'
import './QuickCompanyForm.css'

const BLANK = { company_name: '', contact_phone: '', credit_limit: 10000 }

export default function QuickCompanyForm() {
  const run = useAction()
  const [create, { isLoading }] = useCreateCompanyMutation()
  const [form, setForm] = useState(BLANK)
  const bind = (key) => ({ value: form[key], onChange: (value) => setForm({ ...form, [key]: value }) })

  const submit = async (e) => {
    e.preventDefault()
    if (await run(create(form), `${form.company_name} registered 🏢`)) setForm(BLANK)
  }

  return (
    <Panel title="🏢 Quick Company Register">
      <form className="quick-company" onSubmit={submit}>
        <Field label="Company Name" required minLength={2} {...bind('company_name')} />
        <Field label="Contact" type="tel" required {...bind('contact_phone')} />
        <Field label="Khata Credit Limit" type="number" min="0" required {...bind('credit_limit')} />
        <Button type="submit" variant="orange" block busy={isLoading}>
          Register
        </Button>
      </form>
    </Panel>
  )
}
