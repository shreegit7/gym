import { useCallback, useEffect, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { ArrowLeft, CalendarDays, Clock3, CreditCard, Pencil, RefreshCw, UserRound } from 'lucide-react'
import { api, ApiError } from '../lib/api.js'
import { formatDate, formatNpr, formatTime } from '../lib/format.js'
import { Avatar } from '../components/Avatar.jsx'
import { Badge } from '../components/Badge.jsx'
import { Button } from '../components/Button.jsx'
import { Card } from '../components/Card.jsx'
import MemberDrawer from '../components/MemberDrawer.jsx'
import { Skeleton } from '../components/Skeleton.jsx'
import RenewModal from '../components/RenewModal.jsx'
import { Toast } from '../components/Toast.jsx'

function statusFor(member) {
  if (member.archived) return 'archived'
  if (!member.plan) return 'pending'
  if (member.daysRemaining != null && member.daysRemaining >= 0 && member.daysRemaining <= 7) return 'expiring'
  return String(member.status || 'pending').toLowerCase()
}

function expiryCopy(days) {
  if (days == null) return 'No membership dates'
  if (days < 0) return `Expired ${Math.abs(days)} day${Math.abs(days) === 1 ? '' : 's'} ago`
  if (days <= 7) return `Expires in ${days} day${days === 1 ? '' : 's'}`
  return `${days} day${days === 1 ? '' : 's'} remaining`
}

function DetailSkeleton() {
  return <div className="member-detail-page" aria-label="Loading member" aria-busy="true">
    <div className="detail-back-skeleton"><Skeleton /></div>
    <div className="detail-hero-skeleton"><Skeleton /><Skeleton /><Skeleton /><Skeleton /></div>
    <div className="detail-grid"><Card><Skeleton className="detail-skeleton-title" /><Skeleton className="detail-skeleton-line" /><Skeleton className="detail-skeleton-line" /></Card><Card><Skeleton className="detail-skeleton-title" /><Skeleton className="detail-skeleton-line" /><Skeleton className="detail-skeleton-line" /></Card></div>
  </div>
}

export default function MemberDetailPage() {
  const { id } = useParams()
  const navigate = useNavigate()
  const [member, setMember] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)
  const [renewOpen, setRenewOpen] = useState(false)
  const [editOpen, setEditOpen] = useState(false)
  const [plans, setPlans] = useState([])
  const [planError, setPlanError] = useState('')
  const [toast, setToast] = useState('')

  const loadMember = useCallback(async () => {
    setLoading(true); setError(null)
    try { setMember(await api.get(`/members/${id}`)) }
    catch (requestError) { setMember(null); setError(requestError) }
    finally { setLoading(false) }
  }, [id])

  useEffect(() => { loadMember() }, [loadMember])

  async function openEdit() {
    setPlanError('')
    try {
      const value = await api.get('/plans')
      setPlans(value); setEditOpen(true)
    } catch (requestError) { setPlanError(requestError.message || 'Plans could not be loaded.') }
  }

  if (loading) return <DetailSkeleton />
  if (error) {
    if (error instanceof ApiError && error.status === 404) return <section className="member-detail-page member-not-found">
      <Link to="/members" className="detail-back"><ArrowLeft size={16} />Back to members</Link>
      <Card className="detail-error-card"><span className="detail-error-icon"><UserRound size={20} /></span><h2>Member not found</h2><p>This member may have been removed or the link may be incorrect.</p><Button variant="secondary" onClick={() => navigate('/members')}>Return to members</Button></Card>
    </section>
    return <section className="member-detail-page"><div className="detail-inline-error" role="alert"><span>{error.message || 'Member details could not be loaded.'}</span><Button variant="ghost" onClick={loadMember}>Retry</Button></div></section>
  }

  const status = statusFor(member)
  const days = member.daysRemaining
  const isExpired = days != null && days < 0
  const isExpiring = days != null && days >= 0 && days <= 7
  const savedMember = (updated, message) => { setMember(updated); setEditOpen(false); setToast(message) }
  const renewedMember = (updated, date) => { setMember(updated); setRenewOpen(false); setToast(`Membership renewed to ${date}`) }

  return <section className="member-detail-page">
    <Link to="/members" className="detail-back"><ArrowLeft size={16} />Back to members</Link>
    <header className="detail-hero">
      <div className="detail-identity"><Avatar name={member.name} photoUrl={member.photoUrl} size="lg" /><div className="detail-person"><div className="detail-name-row"><h2>{member.name}</h2><Badge status={status}>{!member.plan ? 'No plan' : status}</Badge></div><p>{member.phone}{member.email ? <><span className="detail-dot">·</span>{member.email}</> : null}</p></div></div>
      <div className="detail-membership-tile"><span className="eyebrow">MEMBERSHIP</span><strong className={isExpired ? 'detail-expired-days' : ''}>{days == null ? '—' : Math.abs(days)}</strong><span className={isExpired ? 'detail-expired-copy' : isExpiring ? 'detail-expiring-copy' : ''}>{expiryCopy(days)}</span></div>
      <div className="detail-hero-actions"><Button variant="secondary" onClick={() => setRenewOpen(true)} disabled={member.archived}><RefreshCw size={15} />Renew</Button><Button variant="secondary" onClick={openEdit}><Pencil size={15} />Edit</Button></div>
      {planError && <p className="detail-plan-error" role="alert">{planError}</p>}
    </header>

    <div className="detail-grid">
      <Card className="detail-card detail-membership-card">
        <div className="detail-card-heading"><div><span className="eyebrow">MEMBERSHIP</span><h3>Plan details</h3></div><CalendarDays size={18} /></div>
        <dl className="detail-facts">
          <div><dt>Plan</dt><dd>{member.plan?.name || 'No plan assigned'}</dd></div>
          <div><dt>Start date</dt><dd>{formatDate(member.membershipStart)}</dd></div>
          <div><dt>End date</dt><dd>{formatDate(member.membershipEnd)}</dd></div>
          <div><dt>Status</dt><dd><Badge status={status}>{!member.plan ? 'No plan' : status}</Badge></dd></div>
        </dl>
        {days != null && <p className={`detail-expiry-note ${isExpired ? 'detail-expired-copy' : isExpiring ? 'detail-expiring-copy' : ''}`}>{expiryCopy(days)}</p>}
      </Card>

      <Card className="detail-card detail-attendance-card">
        <div className="detail-card-heading"><div><span className="eyebrow">VISITS</span><h3>Recent attendance</h3></div><Clock3 size={18} /></div>
        {member.attendance?.length ? <div className="detail-list">{member.attendance.map(item => <div className="detail-list-row" key={item.id}><span className="detail-list-icon"><Clock3 size={15} /></span><span className="detail-list-copy"><strong>{formatDate(item.localDate)}</strong><small>Check-in</small></span><time>{formatTime(item.checkInAt)}</time></div>)}</div>
          : <div className="detail-quiet-empty"><span>No attendance recorded yet.</span></div>}
      </Card>

      <Card className="detail-card detail-payments-card">
        <div className="detail-card-heading"><div><span className="eyebrow">HISTORY</span><h3>Payments</h3></div><CreditCard size={18} /></div>
        {member.payments?.length ? <div className="detail-list detail-payment-list">{member.payments.map(payment => <div className="detail-list-row" key={payment.id}><span className="detail-list-icon"><CreditCard size={15} /></span><span className="detail-list-copy"><strong>{payment.planName}</strong><small>{formatDate(payment.paidAt)} · {payment.method || 'Payment'}</small></span><span className="detail-payment-amount">{formatNpr(payment.amount)}</span></div>)}</div>
          : <div className="detail-quiet-empty"><span>No payment history recorded.</span></div>}
        <p className="detail-readonly-note">Read-only payment history</p>
      </Card>

      <Card className="detail-card detail-notes-card">
        <div className="detail-card-heading"><div><span className="eyebrow">PROFILE</span><h3>Notes</h3></div><UserRound size={18} /></div>
        {member.notes?.trim() ? <p className="detail-notes-copy">{member.notes}</p> : <div className="detail-quiet-empty"><span>No notes for this member.</span></div>}
        <p className="detail-joined">Member since {formatDate(member.joinDate)}</p>
      </Card>
    </div>

    <RenewModal member={member} open={renewOpen} onClose={() => setRenewOpen(false)} onRenewed={renewedMember} />
    <MemberDrawer member={member} plans={plans} open={editOpen} onClose={() => setEditOpen(false)} onSaved={savedMember} />
    <Toast message={toast} onClose={() => setToast('')} />
  </section>
}
