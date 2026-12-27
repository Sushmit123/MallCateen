import './Panel.css'

/** White card used on every admin page */
export default function Panel({ title, action, className = '', children }) {
  return (
    <section className={`panel ${className}`}>
      {(title || action) && (
        <header className="panel__head">
          {title && <h2>{title}</h2>}
          {action}
        </header>
      )}
      {children}
    </section>
  )
}
