import { Area, AreaChart, CartesianGrid, Legend, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'

import { hourLabel } from '../../utils/format'
import { CATEGORY_COLORS } from '../../utils/menu'
import './HourlyChart.css'

const SERIES = [
  ['chai', 'Chai', CATEGORY_COLORS.CHAI],
  ['coffee', 'Coffee', CATEGORY_COLORS.COFFEE],
]

export default function HourlyChart({ data }) {
  if (!data.some((d) => d.chai || d.coffee)) return <p className="hourly__empty">No cups sold in this period yet ☕</p>
  const peak = data.reduce((a, b) => (b.chai + b.coffee > a.chai + a.coffee ? b : a))

  return (
    <div className="hourly">
      <p className="hourly__peak">
        Peak: <strong>{hourLabel(peak.hour)}</strong> ({peak.chai + peak.coffee} cups)
      </p>
      <ResponsiveContainer width="100%" height={250}>
        <AreaChart data={data} margin={{ top: 8, right: 12, left: -18, bottom: 0 }}>
          <CartesianGrid vertical={false} stroke="#ece4d8" />
          <XAxis dataKey="hour" tickFormatter={hourLabel} tickLine={false} stroke="#6b5d51" fontSize={12} minTickGap={16} />
          <YAxis allowDecimals={false} tickLine={false} axisLine={false} stroke="#6b5d51" fontSize={12} />
          <Tooltip labelFormatter={hourLabel} formatter={(value, name) => [`${value} cups`, name]} itemStyle={{ color: 'var(--ink)' }} />
          <Legend iconType="circle" formatter={(name) => <span className="hourly__key">{name}</span>} />
          {SERIES.map(([key, name, color]) => (
            <Area key={key} type="monotone" dataKey={key} name={name} stroke={color} strokeWidth={2} fill={color}
              fillOpacity={0.1} activeDot={{ r: 5, stroke: '#fff', strokeWidth: 2 }} isAnimationActive={false} />
          ))}
        </AreaChart>
      </ResponsiveContainer>
      <details>
        <summary>View as table</summary>
        <table>
          <thead>
            <tr>
              <th>Hour</th>
              <th>Chai</th>
              <th>Coffee</th>
            </tr>
          </thead>
          <tbody>
            {data.map((d) => (
              <tr key={d.hour}>
                <td>{hourLabel(d.hour)}</td>
                <td>{d.chai}</td>
                <td>{d.coffee}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </details>
    </div>
  )
}
