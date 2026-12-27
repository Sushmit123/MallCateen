/** The next step the kitchen can take for each order status */
export const NEXT_STEP = {
  PENDING: { status: 'BREWING', label: 'Start Brewing 🍵', done: 'Brewing started' },
  BREWING: { status: 'READY', label: 'Mark Ready 🛎️', done: 'Order is ready' },
  READY: { status: 'COMPLETED', label: 'Dispatched / Picked Up ✓', done: 'Order dispatched' },
}

export const STATUS_LABELS = {
  PENDING: 'Pending ⏳',
  BREWING: 'Brewing ☕',
  READY: 'Ready 🛎️',
  COMPLETED: 'Completed ✓',
  CANCELLED: 'Cancelled',
}
