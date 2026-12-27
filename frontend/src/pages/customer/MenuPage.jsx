import { useMemo, useState } from 'react'
import { useDispatch, useSelector } from 'react-redux'
import { useNavigate, useOutletContext } from 'react-router-dom'

import Loader from '../../components/common/Loader'
import SearchBox from '../../components/common/SearchBox'
import AppHeader from '../../components/customer/AppHeader'
import CartBar from '../../components/customer/CartBar'
import CategoryPicker from '../../components/customer/CategoryPicker'
import MenuRow from '../../components/customer/MenuRow'
import PaymentModeSwitch from '../../components/customer/PaymentModeSwitch'
import { cartCleared } from '../../features/cart/cartSlice'
import { useGetMenuQuery } from '../../features/menu/menuApi'
import { usePlaceOrderMutation } from '../../features/orders/ordersApi'
import { useGetSettingsQuery } from '../../features/settings/settingsApi'
import { useAction } from '../../hooks/useAction'
import { askNotificationPermission } from '../../hooks/useReadyAlerts'
import { firstName, shortCompany } from '../../utils/format'
import { art, filterMenu } from '../../utils/menu'
import './MenuPage.css'

export default function MenuPage() {
  const me = useOutletContext()
  const navigate = useNavigate()
  const dispatch = useDispatch()
  const run = useAction()
  const cart = useSelector((state) => state.cart)
  const [group, setGroup] = useState(null)
  const [search, setSearch] = useState('')
  const [notes, setNotes] = useState('')
  const { data: menu, error, refetch } = useGetMenuQuery(undefined, { pollingInterval: 60000 })
  const { data: settings } = useGetSettingsQuery(undefined, { pollingInterval: 30000 })
  const [placeOrder, { isLoading }] = usePlaceOrderMutation()

  const company = me.user_type === 'KHATA' ? me.company : null
  const mode = cart.paymentMode === 'KHATA' && !company ? 'UPI' : (cart.paymentMode ?? (company ? 'KHATA' : 'UPI'))
  const closed = settings && !settings.accepting_orders

  // Items deleted from the menu simply drop out of the cart
  const lines = useMemo(
    () => (menu ?? []).filter((item) => cart.lines[item.id]).map((item) => ({ item, ...cart.lines[item.id] })),
    [menu, cart.lines],
  )

  const submit = async () => {
    askNotificationPermission()
    const order = await run(
      placeOrder({
        payment_mode: mode,
        notes,
        items: lines.map((l) => ({ menu_item_id: l.item.id, quantity: l.quantity, customization: l.customization })),
      }),
      'Order placed! Chai magic begins ✨',
    )
    if (order) {
      dispatch(cartCleared())
      navigate(`/orders/${order.id}`)
    }
  }

  if (!menu) return <Loader error={error} onRetry={refetch} />
  const visible = filterMenu(menu, group, search)

  return (
    <>
      <AppHeader />
      <main className="menu-page">
        <h1>
          Hi, {firstName(me.full_name)}! 👋{' '}
          {me.company && <span>({shortCompany(me.company.company_name)} Employee)</span>}
        </h1>
        {closed ? (
          <section className="menu-page__closed">
            <img src={art('closed-nap')} alt="" />
            <h2>We are closed right now</h2>
            <p>{settings.closed_message}</p>
          </section>
        ) : (
          <PaymentModeSwitch company={company} mode={mode} />
        )}
        {settings?.closing_in_mins != null && (
          <p className="menu-page__last">⏰ Last orders! We close in {settings.closing_in_mins} mins</p>
        )}
        <p className="menu-page__joke">Fuel your work day! Chai is the answer. What was the question? 🤔</p>
        <SearchBox className="menu-page__search" value={search} onChange={setSearch}
          placeholder="Search chai, coffee, samosas, lunch..." />
        <CategoryPicker value={group} onChange={setGroup} />
        <ul>
          {visible.map((item) => (
            <MenuRow key={item.id} item={item} line={cart.lines[item.id]} disabled={closed} />
          ))}
        </ul>
        {!visible.length && <p className="menu-page__none">Nothing found. Try &quot;chai&quot;, it always works ☕</p>}
      </main>
      {lines.length > 0 && !closed && (
        <CartBar lines={lines} mode={mode} company={company} notes={notes} onNotes={setNotes} onPlace={submit} busy={isLoading} />
      )}
    </>
  )
}
