import { useState } from 'react'

import PageTitle from '../../components/admin/PageTitle'
import Panel from '../../components/admin/Panel'
import Button from '../../components/common/Button'
import Field from '../../components/common/Field'
import Loader from '../../components/common/Loader'
import Toggle from '../../components/common/Toggle'
import { useGetSettingsQuery, useUpdateSettingsMutation } from '../../features/settings/settingsApi'
import { useAction } from '../../hooks/useAction'
import { clockTime } from '../../utils/format'
import { art } from '../../utils/menu'
import './KitchenSettingsPage.css'

export default function KitchenSettingsPage() {
  const run = useAction()
  const [draft, setDraft] = useState({}) // only what the admin changed
  const { data: settings, error, refetch } = useGetSettingsQuery()
  const [update, { isLoading }] = useUpdateSettingsMutation()
  if (!settings) return <Loader error={error} onRetry={refetch} />

  const form = { ...settings, ...draft }
  const set = (key) => (value) => setDraft({ ...draft, [key]: value })
  const save = async (keys, message) => {
    const body = Object.fromEntries(keys.map((key) => [key, form[key]]))
    if (await run(update(body), message)) {
      setDraft(Object.fromEntries(Object.entries(draft).filter(([key]) => !keys.includes(key))))
    }
  }
  const outsideHours = settings.is_open && !settings.accepting_orders

  return (
    <>
      <PageTitle icon="nav-gear" title="CANTEEN OPEN / CLOSE CONTROL & KITCHEN SETTINGS" text="Kitchen Settings > Canteen Availability & Controls">
        <img src={art('samosa-chef')} alt="" />
      </PageTitle>

      <section className="switchboard">
        <img src={art('open-flag')} alt="" className={settings.is_open ? '' : 'switchboard__dim'} />
        <div>
          <h2>🔔 CANTEEN STATUS CONTROL</h2>
          <p>Toggle canteen ordering for users instantly!</p>
          <div className="switchboard__switch">
            <strong className="switchboard__open">OPEN</strong>
            <button type="button" role="switch" aria-checked={settings.is_open} aria-label="Canteen open" disabled={isLoading}
              onClick={() => run(update({ is_open: !settings.is_open }), settings.is_open ? 'Canteen closed 😴' : 'Canteen open! ☕🔥')}>
              <span />
            </button>
            <strong className="switchboard__closed">CLOSED</strong>
          </div>
          <p>
            Status: <strong>{settings.accepting_orders ? '🟢 CURRENTLY OPEN' : '🔴 CURRENTLY CLOSED'}</strong> —{' '}
            {settings.accepting_orders
              ? 'Users can order from the Mall app!'
              : outsideHours
                ? 'outside operating hours (auto-close is on).'
                : 'Users see your closed message.'}
          </p>
        </div>
        <img src={art('closed-nap')} alt="" className={settings.is_open ? 'switchboard__dim' : ''} />
      </section>

      <div className="kitchen__grid">
        <Panel title="✏️ Custom Message for Closed Screen">
          <Field multiline label="Message" maxLength={300} value={form.closed_message} onChange={set('closed_message')}
            hint="Shown on user app when closed!" />
          <Button variant="orange" className="kitchen__save" disabled={isLoading} onClick={() => save(['closed_message'], 'Message updated ✏️')}>
            Update Message 🖊️
          </Button>
        </Panel>
        <Panel title="⏰ Operating Hours & Schedule">
          <form className="kitchen__hours"
            onSubmit={(e) => {
              e.preventDefault()
              save(['open_time', 'close_time', 'auto_close_enabled', 'last_order_reminder_mins'], 'Settings saved 💾')
            }}>
            <p>
              Monday - Sunday: <strong>{clockTime(settings.open_time)} - {clockTime(settings.close_time)}</strong>
            </p>
            <div className="form__row">
              <Field label="Opens" type="time" required value={form.open_time.slice(0, 5)} onChange={set('open_time')} />
              <Field label="Closes" type="time" required value={form.close_time.slice(0, 5)} onChange={set('close_time')} />
            </div>
            <div className="form__switch">
              Auto-Close Timer ⏳
              <Toggle label="Auto-close timer" checked={form.auto_close_enabled} onChange={set('auto_close_enabled')} />
            </div>
            <Field label="Last Order Reminder (mins before close)" type="number" min="0" max="240" required
              value={form.last_order_reminder_mins} onChange={set('last_order_reminder_mins')}
              hint="The reminder needs the auto-close timer to be on" />
            <Button type="submit" variant="mint" className="kitchen__save" disabled={isLoading}>
              Save Settings 💾
            </Button>
          </form>
        </Panel>
      </div>
    </>
  )
}
