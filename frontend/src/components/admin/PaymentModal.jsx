import { useState } from 'react'

import { useAddPaymentMutation } from '../../features/khata/khataApi'
import { useAction } from '../../hooks/useAction'
import { money } from '../../utils/format'
import Field from '../common/Field'
import Modal from '../common/Modal'
import FormActions from './FormActions'
import './PaymentModal.css'

export default function PaymentModal({ company, onClose }) {
  const run = useAction()
  const [addPayment, { isLoading }] = useAddPaymentMutation()
  const [amount, setAmount] = useState(company.current_balance)
  const [note, setNote] = useState('UPI Settlement')

  const submit = async (e) => {
    e.preventDefault()
    if (await run(addPayment({ companyId: company.id, amount, note }), `${money(amount)} received from ${company.company_name} 🎉`)) {
      onClose()
    }
  }

  return (
    <Modal title="Mark Paid 💰" onClose={onClose}>
      <form className="form" onSubmit={submit}>
        <p className="payment-due">
          {company.company_name} owes <strong>{money(company.current_balance)}</strong>
        </p>
        <Field label="Amount received (₹)" type="number" min="0.01" max={company.current_balance} step="0.01" required
          value={amount} onChange={setAmount} hint="Enter less for a part payment" />
        <Field label="Note" maxLength={200} value={note} onChange={setNote} />
        <FormActions onCancel={onClose} busy={isLoading} label="Record Payment" />
      </form>
    </Modal>
  )
}
