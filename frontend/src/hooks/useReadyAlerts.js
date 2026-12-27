import { useEffect, useRef } from 'react'
import { useDispatch } from 'react-redux'

import { useGetMyOrdersQuery } from '../features/orders/ordersApi'
import { notify } from '../features/ui/uiSlice'

const ACTIVE = ['PENDING', 'BREWING']

export const askNotificationPermission = () => {
  if ('Notification' in window && Notification.permission === 'default') Notification.requestPermission()
}

async function systemNotification(title, body) {
  if (!('Notification' in window) || Notification.permission !== 'granted') return
  // Android only allows notifications that come from the service worker
  const worker = await navigator.serviceWorker?.getRegistration()
  if (worker) worker.showNotification(title, { body, icon: '/icons/icon-192.png', vibrate: [200, 100, 200] })
  else new Notification(title, { body, icon: '/icons/icon-192.png' })
}

/** Watches my orders while the app is open and pings once when one becomes ready */
export function useReadyAlerts(enabled) {
  const dispatch = useDispatch()
  const statuses = useRef(null)
  const { data: orders } = useGetMyOrdersQuery(undefined, { pollingInterval: 8000 })

  useEffect(() => {
    if (!orders) return
    const before = statuses.current
    statuses.current = Object.fromEntries(orders.map((o) => [o.id, o.order_status]))
    if (!before || !enabled) return
    for (const order of orders) {
      if (order.order_status === 'READY' && ACTIVE.includes(before[order.id])) {
        const message = `Order #${order.order_number} is ready. Collect it at the counter!`
        dispatch(notify(`🛎️ ${message}`))
        systemNotification('Ready to sip! ☕', message)
      }
    }
  }, [orders, enabled, dispatch])
}
