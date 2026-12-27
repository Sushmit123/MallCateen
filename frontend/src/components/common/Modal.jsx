import { useEffect, useRef } from 'react'

import './Modal.css'

export default function Modal({ title, onClose, wide, children }) {
  const ref = useRef(null)

  useEffect(() => {
    const dialog = ref.current
    dialog.showModal()
    return () => dialog.close()
  }, [])

  return (
    <dialog
      ref={ref}
      className={`modal ${wide ? 'modal--wide' : ''}`}
      aria-label={title}
      onCancel={(e) => {
        e.preventDefault()
        onClose()
      }}
    >
      <header className="modal__head">
        <h2>{title}</h2>
        <button type="button" className="modal__close" onClick={onClose} aria-label="Close">
          ✕
        </button>
      </header>
      <div className="modal__body">{children}</div>
    </dialog>
  )
}
