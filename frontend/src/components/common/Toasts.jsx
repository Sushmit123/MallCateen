import { useEffect, useRef } from 'react'
import { useDispatch, useSelector } from 'react-redux'

import { toastRemoved } from '../../features/ui/uiSlice'
import './Toasts.css'

export default function Toasts() {
  const toasts = useSelector((state) => state.ui.toasts)
  const dispatch = useDispatch()
  const ref = useRef(null)

  // Popovers live in the browser's top layer; re-opening keeps toasts above any open <dialog>
  useEffect(() => {
    const box = ref.current
    if (!box?.showPopover) return
    if (box.matches(':popover-open')) box.hidePopover()
    if (toasts.length) box.showPopover()
  }, [toasts])

  return (
    <div ref={ref} popover="manual" className="toasts" role="status" aria-live="polite">
      {toasts.map((toast) => (
        <button
          key={toast.id}
          type="button"
          className={`toast toast--${toast.type}`}
          onClick={() => dispatch(toastRemoved(toast.id))}
        >
          {toast.type === 'error' ? '🙈 ' : ''}
          {toast.message}
        </button>
      ))}
    </div>
  )
}
