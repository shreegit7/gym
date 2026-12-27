import { Bar, BarChart, Cell, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { formatDate } from '../lib/format.js'

function tickDate(value) {
  if (!value) return ''
  return new Intl.DateTimeFormat('en-GB', { day: '2-digit', month: 'short' }).format(new Date(`${value}T00:00:00`))
}

function ChartTooltip({ active, payload, label }) {
  if (!active || !payload?.length) return null
  return <div className="checkin-tooltip"><strong>{formatDate(label)}</strong><span>{payload[0].value} check-in{payload[0].value === 1 ? '' : 's'}</span></div>
}

export function CheckinChart({ data = [] }) {
  return <>
    <div className="checkin-chart" aria-hidden="true">
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={data} margin={{ top: 10, right: 2, bottom: 0, left: 2 }} barCategoryGap="34%">
          <XAxis dataKey="date" tickFormatter={tickDate} tickLine={false} axisLine={false} tick={{ fill: 'var(--muted)', fontSize: 11 }} interval={0} height={28} />
          <YAxis hide allowDecimals={false} domain={[0, dataMax => Number.isFinite(dataMax) ? Math.max(dataMax, 1) : 1]} />
          <Tooltip content={<ChartTooltip />} cursor={{ fill: 'var(--surface-sunken)' }} />
          <Bar dataKey="count" radius={[6, 6, 0, 0]} minPointSize={0} isAnimationActive>
            {data.map((entry, index) => <Cell key={entry.date || index} fill={index === data.length - 1 ? 'var(--ink)' : 'var(--accent)'} />)}
          </Bar>
        </BarChart>
      </ResponsiveContainer>
    </div>
    <table className="dashboard-chart-data">
      <caption>Daily check-ins for the last 14 days</caption>
      <thead><tr><th scope="col">Date</th><th scope="col">Check-ins</th></tr></thead>
      <tbody>{data.map((entry, index) => <tr key={entry.date || index}><th scope="row">{formatDate(entry.date)}</th><td>{entry.count}</td></tr>)}</tbody>
    </table>
  </>
}
