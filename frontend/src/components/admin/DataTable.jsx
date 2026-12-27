import './DataTable.css'

/** Scrollable table. `head` is a list of column titles; children are <tr> rows. */
export default function DataTable({ head, empty, children }) {
  const isEmpty = !children || (Array.isArray(children) && children.flat().length === 0)
  return (
    <div className="table-wrap">
      <table className="table">
        <thead>
          <tr>
            {head.map((title, i) => (
              <th key={title || i} scope="col">
                {title || <span className="sr-only">Picture</span>}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {isEmpty ? (
            <tr>
              <td colSpan={head.length} className="table__empty">
                {empty}
              </td>
            </tr>
          ) : (
            children
          )}
        </tbody>
      </table>
    </div>
  )
}
