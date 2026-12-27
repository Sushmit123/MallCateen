import { Cell, Pie, PieChart, Tooltip } from 'recharts'

import './PieBreakdown.css'

/** slices: [{ label, value, color, note }]. The list beside the pie carries every name and percentage. */
export default function PieBreakdown({ slices, unit, empty }) {
  const total = slices.reduce((sum, s) => sum + s.value, 0)
  if (!total) return <p className="pie__empty">{empty}</p>

  return (
    <div className="pie">
      <PieChart width={190} height={190}>
        <Pie data={slices} dataKey="value" nameKey="label" outerRadius={90} startAngle={90} endAngle={-270}
          stroke="#fff" strokeWidth={2} isAnimationActive={false}>
          {slices.map((s) => (
            <Cell key={s.label} fill={s.color} />
          ))}
        </Pie>
        <Tooltip formatter={(value, name) => [`${value} ${unit}`, name]} itemStyle={{ color: 'var(--ink)' }} />
      </PieChart>
      <ul>
        {slices.map((s) => (
          <li key={s.label}>
            <span className="pie__dot" style={{ background: s.color }} />
            <span>
              <strong>
                {s.label}: {Math.round((s.value / total) * 100)}%
              </strong>
              {s.note && <small>{s.note}</small>}
            </span>
          </li>
        ))}
      </ul>
    </div>
  )
}
