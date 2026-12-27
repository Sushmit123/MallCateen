import './Button.css'

/** variant: primary | orange | green | mint | soft | outline | danger */
export default function Button({ variant = 'primary', size = 'md', block, busy, className = '', children, ...props }) {
  return (
    <button
      type="button"
      className={`btn btn--${variant} btn--${size} ${block ? 'btn--block' : ''} ${className}`}
      {...props}
      disabled={busy || props.disabled}
    >
      {busy ? 'Please wait…' : children}
    </button>
  )
}
