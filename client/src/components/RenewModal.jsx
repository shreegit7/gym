import { useEffect, useMemo, useState } from 'react'
import { CalendarDays, Check } from 'lucide-react'
import { api } from '../lib/api.js'
import { formatDate, formatNpr } from '../lib/format.js'
import { Button } from './Button.jsx'
import { Modal } from './Modal.jsx'

function localToday() {
  const date = new Date()
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`
}

function addMonths(dateString, months) {
  const [year, month, day] = dateString.split('-').map(Number)
  const target = new Date(Date.UTC(year, month - 1 + months, 1))
  const lastDay = new Date(Date.UTC(target.getUTCFullYear(), target.getUTCMonth() + 1, 0)).getUTCDate()
  target.setUTCDate(Math.min(day, lastDay))
  return `${target.getUTCFullYear()}-${String(target.getUTCMonth() + 1).padStart(2, '0')}-${String(target.getUTCDate()).padStart(2, '0')}`
}

export default function RenewModal({ member, open, onClose, onRenewed }) {
  const [plans, setPlans] = useState([])
  const [planId, setPlanId] = useState('')
  const [loadingPlans, setLoadingPlans] = useState(false)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')

  useEffect(() => {
    if (!open) return undefined
    let current = true
    setLoadingPlans(true); setError(''); setPlanId('')
    api.get('/plans').then(value => {
      if (current) setPlans(value.filter(plan => plan.active))
    }).catch(requestError => {
      if (current) setError(requestError.message || 'Plans could not be loaded.')
    }).finally(() => { if (current) setLoadingPlans(false) })
    return () => { current = false }
  }, [open])

  const selectedPlan = plans.find(plan => String(plan.id) === planId)
  const previewDate = useMemo(() => {
    if (!selectedPlan) return null
    const today = localToday()
    const base = member.membershipEnd && member.membershipEnd > today ? member.membershipEnd : today
    return addMonths(base, selectedPlan.durationMonths)
  }, [member.membershipEnd, selectedPlan])

  async function submit(event) {
    event.preventDefault()
    if (!selectedPlan || saving) return
    setSaving(true); setError('')
    try {
      const updated = await api.post(`/members/${member.id}/renew`, { planId: selectedPlan.id })
      onRenewed(updated, formatDate(updated.membershipEnd))
    } catch (requestError) {
      setError(requestError.message || 'Membership could not be renewed.')
    } finally { setSaving(false) }
  }

  return <Modal open={open} title="Renew membership" onClose={() => !saving && onClose()} footer={<><Button variant="secondary" disabled={saving} onClick={onClose}>Cancel</Button><Button loading={saving} disabled={!selectedPlan || loadingPlans} onClick={submit}>Confirm renewal</Button></>}>
    <form className="renew-form" onSubmit={submit}>
      <div className="renew-member"><span className="eyebrow">MEMBER</span><strong>{member.name}</strong><span>{member.plan?.name || 'No plan'} · Current end {formatDate(member.membershipEnd)}</span></div>
      <div className="renew-plan-heading"><h3>Choose a plan</h3><span>Active plans</span></div>
      {loadingPlans ? <div className="renew-loading" aria-label="Loading plans"><span className="skeleton" /><span className="skeleton" /></div>
        : plans.length ? <div className="renew-plan-list" role="radiogroup" aria-label="Renewal plan">
          {plans.map(plan => <button type="button" key={plan.id} role="radio" aria-checked={planId === String(plan.id)} className={`renew-plan-option ${planId === String(plan.id) ? 'renew-plan-selected' : ''}`} onClick={() => { setPlanId(String(plan.id)); setError('') }}>
            <span className="renew-radio" aria-hidden="true">{planId === String(plan.id) && <Check size={13} />}</span>
            <span className="renew-plan-copy"><strong>{plan.name}</strong><small>{plan.durationMonths} month{plan.durationMonths === 1 ? '' : 's'}</small></span>
            <strong className="renew-price">{formatNpr(plan.price)}</strong>
          </button>)}
        </div> : !error && <p className="renew-inline-error">No active plans are available for renewal.</p>}
      <div className="renew-preview"><CalendarDays size={18} /><div><span className="eyebrow">NEW MEMBERSHIP END</span><strong>{previewDate ? formatDate(previewDate) : 'Choose a plan to preview'}</strong></div></div>
      {error && <p className="renew-inline-error" role="alert">{error}</p>}
    </form>
  </Modal>
}
