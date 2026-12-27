import { useState } from 'react'

import { useRequestOtpMutation } from '../../features/auth/authApi'
import { useAction } from '../../hooks/useAction'
import Button from '../common/Button'
import Field from '../common/Field'
import './OtpStep.css'

/** Mobile number -> OTP. Used for login and for changing the number. onVerify({ mobile_number, otp, full_name }) */
export default function OtpStep({ onVerify, busy, submitLabel, askName }) {
  const run = useAction()
  const [requestOtp, { isLoading }] = useRequestOtpMutation()
  const [mobile, setMobile] = useState('')
  const [otp, setOtp] = useState('')
  const [name, setName] = useState('')
  const [sent, setSent] = useState(null)

  const send = async () => {
    const result = await run(requestOtp({ mobile_number: mobile }))
    if (result) setSent(result)
  }

  const submit = (e) => {
    e.preventDefault()
    if (!sent) return send()
    return onVerify({ mobile_number: mobile, otp, ...(askName && sent.is_new_user && { full_name: name }) })
  }

  return (
    <form className="otp" onSubmit={submit}>
      <Field label="Mobile Number" icon="📱" type="tel" autoComplete="tel" placeholder="e.g. 98765 43210" required
        value={mobile} onChange={setMobile} readOnly={Boolean(sent)} />
      {sent && (
        <>
          {askName && sent.is_new_user && (
            <Field label="Your Name" icon="👋" placeholder="We are new friends! What's your name?" required maxLength={100}
              autoComplete="name" value={name} onChange={setName} />
          )}
          <Field label="OTP" icon="🔢" inputMode="numeric" autoComplete="one-time-code" maxLength={6} required autoFocus
            placeholder="6-digit code" value={otp} onChange={setOtp}
            hint={sent.dev_otp && `Development mode: your OTP is ${sent.dev_otp}`} />
        </>
      )}
      <Button type="submit" size="lg" block busy={busy || isLoading}>
        {sent ? submitLabel : 'Send OTP 📩'}
      </Button>
      {sent && (
        <div className="otp__links">
          <button type="button" onClick={() => setSent(null)}>
            Change number
          </button>
          <button type="button" onClick={send}>
            Resend OTP
          </button>
        </div>
      )}
    </form>
  )
}
