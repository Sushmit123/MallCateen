import { useState } from 'react'

import { useRequestKhataAccountMutation } from '../../features/customers/customersApi'
import { useAction } from '../../hooks/useAction'
import Button from '../common/Button'
import Field from '../common/Field'
import Modal from '../common/Modal'
import './KhataRequestModal.css'

export default function KhataRequestModal({ onClose }) {
  const run = useAction()
  const [send, { isLoading }] = useRequestKhataAccountMutation()
  const [form, setForm] = useState({ company_name: '', contact_phone: '', wing_or_location: '', manager_name: '' })
  const bind = (key) => ({ value: form[key], onChange: (value) => setForm({ ...form, [key]: value }) })

  const submit = async (e) => {
    e.preventDefault()
    if (await run(send(form), 'Request sent! The canteen will contact you soon ☕')) onClose()
  }

  return (
    <Modal title="Ask for a Khata account 📒" onClose={onClose}>
      <form className="khata-request" onSubmit={submit}>
        <Field label="Company / Shop Name" icon="🏢" required {...bind('company_name')} />
        <Field label="Contact Number" icon="📱" type="tel" required {...bind('contact_phone')} />
        <Field label="Floor / Wing" icon="📍" {...bind('wing_or_location')} />
        <Field label="Contact Person" icon="🙋" {...bind('manager_name')} />
        <Button type="submit" block busy={isLoading}>
          Send Request 🚀
        </Button>
      </form>
    </Modal>
  )
}
