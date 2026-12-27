import { useState } from 'react'

import { useCreateReceiptMutation, useMarkReceiptSentMutation, usePreviewReceiptQuery } from '../../features/khata/khataApi'
import { useGetSettingsQuery } from '../../features/settings/settingsApi'
import { useAction } from '../../hooks/useAction'
import { useDownload } from '../../hooks/useDownload'
import { isoDay, isoMonthStart, phone } from '../../utils/format'
import { art } from '../../utils/menu'
import Button from '../common/Button'
import Field from '../common/Field'
import Loader from '../common/Loader'
import Modal from '../common/Modal'
import ReceiptPaper from './ReceiptPaper'
import './ReceiptModal.css'

const RANGES = {
  7: ['Last 7 Days', () => isoDay(6)],
  30: ['Last 30 Days', () => isoDay(29)],
  60: ['Last 60 Days', () => isoDay(59)],
  month: ['This Month', isoMonthStart],
}

export default function ReceiptModal({ company, onClose }) {
  const run = useAction()
  const [download, downloading] = useDownload()
  const [range, setRange] = useState('30')
  const [dates, setDates] = useState({ from_date: RANGES[30][1](), to_date: isoDay() })
  const [channels, setChannels] = useState({ whatsapp: true, email: Boolean(company.billing_email), sms: false })
  const [receipt, setReceipt] = useState(null)

  const params = { company_id: company.id, ...dates }
  const valid = dates.from_date && dates.to_date && dates.from_date <= dates.to_date
  const { data: settings } = useGetSettingsQuery()
  const { currentData: preview, error, refetch } = usePreviewReceiptQuery(params, { skip: !valid })
  const [createReceipt, creating] = useCreateReceiptMutation()
  const [markSent] = useMarkReceiptSentMutation()

  const pickRange = (key) => {
    setRange(key)
    setReceipt(null)
    if (RANGES[key]) setDates({ from_date: RANGES[key][1](), to_date: isoDay() })
  }
  const pickDate = (key) => (value) => {
    setRange('custom')
    setReceipt(null)
    setDates({ ...dates, [key]: value })
  }
  const savePdf = () => download('/khata/receipts/pdf', `khata-${company.company_name}.pdf`, params)

  const options = [
    ['whatsapp', `Send via WhatsApp to ${company.manager_name || phone(company.contact_phone)} 💬`, 'Open WhatsApp 💬'],
    ['email', company.billing_email ? `Send via Email to ${company.billing_email} ✉️` : 'Email (no billing email saved)', 'Open Email ✉️'],
    ['sms', `Send SMS Summary to ${phone(company.contact_phone)} 📱`, 'Open SMS 📱'],
  ]
  const chosen = options.filter(([key]) => channels[key])

  return (
    <Modal wide title="GENERATE & SEND KHATA RECEIPT 📒" onClose={onClose}>
      <div className="receipt__top">
        <div>
          <p>
            Generate Summary Receipt for Company: <strong>{company.company_name}</strong>
          </p>
          <div className="form__row">
            <Field label="From Date" type="date" max={dates.to_date} value={dates.from_date} onChange={pickDate('from_date')} />
            <Field label="To Date" type="date" min={dates.from_date} value={dates.to_date} onChange={pickDate('to_date')} />
            <Field label="Select Range" value={range} onChange={pickRange}
              options={[...Object.entries(RANGES).map(([key, [label]]) => [key, label]), ['custom', 'Custom dates']]} />
          </div>
        </div>
        <img src={art('khata-mascot')} alt="" />
      </div>

      <div className="receipt__preview">
        {!valid ? (
          <p>Please pick a from date that is before the to date.</p>
        ) : preview ? (
          <ReceiptPaper preview={preview} canteen={settings?.canteen_name ?? 'Mall Bites Canteen'} />
        ) : (
          <Loader error={error} onRetry={refetch} />
        )}
      </div>

      <div className="receipt__send">
        {receipt ? (
          <div className="receipt__links">
            <p>Receipt saved! Tap to open the ready-made message, then press send there:</p>
            {chosen.map(([key, , label]) => (
              <a key={key} className="btn btn--mint btn--md" href={receipt[`${key}_link`]} target="_blank" rel="noreferrer"
                onClick={() => run(markSent({ id: receipt.id, channel: key }))}>
                {label}
              </a>
            ))}
            {channels.email && <small className="muted">For email, download the PDF and attach it.</small>}
          </div>
        ) : (
          <div className="receipt__options">
            {options.map(([key, label]) => (
              <label key={key}>
                <input type="checkbox" checked={channels[key]} disabled={key === 'email' && !company.billing_email}
                  onChange={(e) => setChannels({ ...channels, [key]: e.target.checked })} />
                {label}
              </label>
            ))}
          </div>
        )}
        <div className="receipt__buttons">
          {!receipt && (
            <Button variant="mint" size="lg" busy={creating.isLoading}
              disabled={!preview?.total_amount_due || !chosen.length}
              onClick={async () => setReceipt(await run(createReceipt(params)))}>
              🚀 SEND RECEIPT NOW
            </Button>
          )}
          <Button variant="soft" busy={downloading} disabled={!preview} onClick={savePdf}>
            ⬇ Download PDF Receipt
          </Button>
          <Button variant="outline" onClick={onClose}>
            {receipt ? 'Done ✓' : 'Cancel ✕'}
          </Button>
        </div>
      </div>
    </Modal>
  )
}
