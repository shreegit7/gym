import { useCallback, useEffect, useState } from 'react'
import { ArrowUpRight, CalendarDays, Clock3, CreditCard, Users } from 'lucide-react'
import { Link } from 'react-router-dom'
import { api } from '../lib/api.js'
import { formatDate, formatNpr, formatTime } from '../lib/format.js'
import { Card } from '../components/Card.jsx'
import { CheckinChart } from '../components/CheckinChart.jsx'
import { EmptyState } from '../components/EmptyState.jsx'
import { Skeleton } from '../components/Skeleton.jsx'
import { StatCard } from '../components/StatCard.jsx'
import { Button } from '../components/Button.jsx'

function greetingDate(value = new Date()) {
  const weekday = new Intl.DateTimeFormat('en-GB', { weekday: 'long' }).format(value)
  const date = new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'short' }).format(value)
  return `${weekday}, ${date}`
}

function daysLabel(days) {
  if (days === 0) return 'Today'
  return `${days} day${days === 1 ? '' : 's'}`
}

function DashboardSkeleton() {
  return <div className="dashboard-page" aria-label="Loading dashboard" aria-busy="true">
    <div className="dashboard-intro dashboard-intro-skeleton"><Skeleton /><Skeleton /></div>
    <div className="dashboard-grid">
      {[0, 1, 2, 3].map(index => <Card key={index} className={`dashboard-stat-skeleton ${index === 2 ? 'stat-skeleton-ink' : ''} ${index === 3 ? 'stat-skeleton-lime' : ''}`}><Skeleton /><Skeleton /><Skeleton /></Card>)}
      <Card className="dashboard-panel dashboard-chart-skeleton"><Skeleton /><Skeleton className="dashboard-chart-placeholder" /><div className="dashboard-chart-labels">{Array.from({ length: 7 }, (_, index) => <Skeleton key={index} />)}</div></Card>
      <Card className="dashboard-panel dashboard-list-skeleton"><Skeleton /><div>{Array.from({ length: 8 }, (_, index) => <div className="dashboard-skeleton-row" key={index}><Skeleton /><span><Skeleton /><Skeleton /></span><Skeleton /></div>)}</div></Card>
      <Card className="dashboard-panel dashboard-expiring-skeleton"><Skeleton /><div>{Array.from({ length: 6 }, (_, index) => <div className="dashboard-skeleton-row" key={index}><Skeleton /><span><Skeleton /><Skeleton /></span><Skeleton /></div>)}</div></Card>
      <Card className="dashboard-panel dashboard-payments-skeleton"><Skeleton /><div>{Array.from({ length: 3 }, (_, index) => <div className="dashboard-skeleton-row" key={index}><Skeleton /><span><Skeleton /><Skeleton /></span><Skeleton /></div>)}</div></Card>
    </div>
  </div>
}

function DashboardError({ message, onRetry, loading }) {
  return <div className="dashboard-page">
    <div className="dashboard-intro"><div><p className="eyebrow">GYM OPERATIONS / OVERVIEW</p><h2>{greetingDate()}</h2></div></div>
    <Card className="dashboard-error" role="alert">
      <div className="dashboard-error-mark"><CalendarDays size={19} /></div>
      <div><h2>Dashboard unavailable</h2><p>{message || 'The dashboard data could not be loaded.'}</p></div>
      <Button variant="ghost" loading={loading} onClick={onRetry}>Retry</Button>
    </Card>
  </div>
}

function CheckinList({ items }) {
  return <Card className="dashboard-panel dashboard-today-card">
    <header className="dashboard-card-heading"><div><p className="eyebrow">LIVE / TODAY</p><h2>Who's in today</h2></div><span className="dashboard-count">{items.length}<small> / 8</small></span></header>
    {items.length ? <div className="dashboard-rows">{items.map(item => <div className="dashboard-row dashboard-checkin-row" key={item.id}>
      <span className="dashboard-row-icon"><Clock3 size={15} /></span><span className="dashboard-row-copy"><strong>{item.name}</strong><small>Checked in</small></span><time>{formatTime(item.checkInAt)}</time>
    </div>)}</div> : <EmptyState icon={Clock3} title="No check-ins yet" description="Today's arrivals will appear here." />}
  </Card>
}

function ExpiringList({ items }) {
  return <Card className="dashboard-panel dashboard-expiring-card">
    <header className="dashboard-card-heading"><div><p className="eyebrow">MEMBERSHIP / NEXT 7 DAYS</p><h2>Expiring soon</h2></div><span className="dashboard-count">{items.length}<small> members</small></span></header>
    {items.length ? <div className="dashboard-rows">{items.map(item => <div className="dashboard-row dashboard-expiring-row" key={item.id}>
      <span className="dashboard-expiring-date">{String(item.daysRemaining).padStart(2, '0')}</span><span className="dashboard-row-copy"><strong>{item.name}</strong><small>{item.phone}</small></span><span className="dashboard-due">{daysLabel(item.daysRemaining)}</span><Link className="dashboard-renew" to={`/members/${item.id}`} aria-label={`Renew ${item.name}`}>Renew<ArrowUpRight size={14} /></Link>
    </div>)}</div> : <EmptyState icon={Users} title="No upcoming expiries" description="Members expiring in the next week will appear here." />}
  </Card>
}

function PaymentsList({ items }) {
  return <Card className="dashboard-panel dashboard-payments-card">
    <header className="dashboard-card-heading"><div><p className="eyebrow">PAYMENTS / RECENT</p><h2>Latest payments</h2></div><Link className="dashboard-view-all" to="/plans#payments">View all<ArrowUpRight size={14} /></Link></header>
    {items.length ? <div className="dashboard-rows">{items.map(item => <div className="dashboard-row dashboard-payment-row" key={item.id}>
      <span className="dashboard-row-icon"><CreditCard size={15} /></span><span className="dashboard-row-copy"><strong>{item.name}</strong><small>{item.plan} · {formatDate(item.paidAt)}</small></span><strong className="dashboard-payment-amount">{formatNpr(item.amount)}</strong>
    </div>)}</div> : <EmptyState icon={CreditCard} title="No payments yet" description="Recent payments will appear here." />}
    <p className="dashboard-readonly">Payment history is read-only.</p>
  </Card>
}

export default function DashboardPage() {
  const [dashboard, setDashboard] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const loadDashboard = useCallback(async () => {
    setLoading(true)
    setError('')
    try { setDashboard(await api.get('/dashboard')) }
    catch (requestError) { setError(requestError.message || 'The dashboard data could not be loaded.') }
    finally { setLoading(false) }
  }, [])

  useEffect(() => { loadDashboard() }, [loadDashboard])

  if (loading && !dashboard) return <DashboardSkeleton />
  if (error && !dashboard) return <DashboardError message={error} onRetry={loadDashboard} loading={loading} />

  const last14Days = dashboard.last14Days || []
  const todayAttendance = dashboard.todayAttendance || []
  const expiringMembers = dashboard.expiringMembers || []
  const latestPayments = dashboard.latestPayments || []

  return <div className="dashboard-page">
    <div className="dashboard-intro"><div><p className="eyebrow">GYM OPERATIONS / OVERVIEW</p><h2>{greetingDate()}</h2></div><p className="dashboard-intro-note">A clear view of the club, today.</p></div>
    <div className="dashboard-grid">
      <StatCard label="Total members" value={dashboard.totalMembers} className="dashboard-stat" />
      <StatCard label="Active members" value={dashboard.activeMembers} className="dashboard-stat" />
      <StatCard label="Today's check-ins" value={dashboard.todayCheckins} variant="ink" caption="Visits recorded today" className="dashboard-stat" />
      <StatCard label="Expiring in 7 days" value={dashboard.expiringSoon} variant="lime" caption="Renewals to follow up" className="dashboard-stat" />
      <Card className="dashboard-panel dashboard-chart-card"><header className="dashboard-card-heading"><div><p className="eyebrow">ATTENDANCE / 14 DAYS</p><h2>Check-in activity</h2></div><span className="dashboard-chart-period">Last 14 days</span></header><CheckinChart data={last14Days} /></Card>
      <CheckinList items={todayAttendance} />
      <ExpiringList items={expiringMembers} />
      <PaymentsList items={latestPayments} />
    </div>
  </div>
}
