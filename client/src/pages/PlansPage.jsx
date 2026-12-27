import { useCallback, useEffect, useMemo, useState } from 'react'
import { AlertCircle, ChevronLeft, ChevronRight, CreditCard, Pencil, Plus, Search, Trash2 } from 'lucide-react'
import { api } from '../lib/api.js'
import { formatDate, formatNpr } from '../lib/format.js'
import { Avatar } from '../components/Avatar.jsx'
import { Badge } from '../components/Badge.jsx'
import { Button } from '../components/Button.jsx'
import { Card } from '../components/Card.jsx'
import { EmptyState } from '../components/EmptyState.jsx'
import { Input } from '../components/Input.jsx'
import { Modal } from '../components/Modal.jsx'
import { Skeleton } from '../components/Skeleton.jsx'
import { Toast } from '../components/Toast.jsx'

export function PlanModal({ plan, open, onClose, onSaved }) {
  const [values, setValues] = useState({ name: '', durationMonths: '', price: '', active: true })
  const [errors, setErrors] = useState({})
  const [saving, setSaving] = useState(false)
  useEffect(() => {
    if (!open) return
    setValues(plan ? { name: plan.name, durationMonths: String(plan.durationMonths), price: String(plan.price), active: plan.active } : { name: '', durationMonths: '', price: '', active: true })
    setErrors({})
  }, [plan, open])
  const change = key => event => setValues(current => ({ ...current, [key]: key === 'active' ? event.target.checked : event.target.value }))
  async function submit(event) {
    event.preventDefault()
    const nextErrors = {}
    if (values.name.trim().length < 2 || values.name.trim().length > 40) nextErrors.name = 'Enter a name between 2 and 40 characters.'
    const duration = Number(values.durationMonths), price = Number(values.price)
    if (!Number.isInteger(duration) || duration < 1) nextErrors.durationMonths = 'Duration must be a whole number of at least 1 month.'
    if (values.price.trim() === '' || !Number.isInteger(price) || price < 0) nextErrors.price = 'Price must be a whole number of 0 or more.'
    if (Object.keys(nextErrors).length) { setErrors(nextErrors); return }
    setSaving(true); setErrors({})
    try {
      const payload = { name: values.name.trim(), durationMonths: duration, price, active: values.active }
      const result = plan ? await api.patch(`/plans/${plan.id}`, payload) : await api.post('/plans', payload)
      onSaved(result, plan ? 'Plan updated.' : 'Plan created.')
    } catch (error) { setErrors(error.field ? { [error.field]: error.message } : { form: error.message || 'Could not save this plan.' }) }
    finally { setSaving(false) }
  }
  return <Modal open={open} title={plan ? 'Edit plan' : 'Add plan'} onClose={() => !saving && onClose()} footer={<><Button variant="secondary" disabled={saving} onClick={onClose}>Cancel</Button><Button loading={saving} type="submit" form="plan-form">{plan ? 'Save changes' : 'Create plan'}</Button></>}>
    <form id="plan-form" className="plan-form" onSubmit={submit} noValidate>
      {errors.form && <p className="plan-form-error" role="alert">{errors.form}</p>}
      <Input label="Plan name" value={values.name} onChange={change('name')} error={errors.name} autoComplete="off" />
      <div className="plan-form-grid"><Input label="Duration (months)" type="number" min="1" step="1" value={values.durationMonths} onChange={change('durationMonths')} error={errors.durationMonths} /><Input label="Price (Rs)" type="number" min="0" step="1" value={values.price} onChange={change('price')} error={errors.price} /></div>
      <label className="plan-active-toggle"><span><strong>Active plan</strong><small>Available for new memberships and renewals</small></span><input type="checkbox" checked={values.active} onChange={change('active')} /></label>
    </form>
  </Modal>
}

function PlanCard({ plan, onEdit, onDelete }) {
  return <Card className="plan-card"><div className="plan-card-top"><div><h3>{plan.name}</h3><Badge status={plan.active ? 'active' : 'archived'}>{plan.active ? 'Active' : 'Inactive'}</Badge></div><button className="plan-icon-action" aria-label={`Edit ${plan.name}`} onClick={() => onEdit(plan)}><Pencil size={15} /></button></div>
    <div className="plan-price">{formatNpr(plan.price)}<span> / {plan.durationMonths} month{plan.durationMonths === 1 ? '' : 's'}</span></div>
    <div className="plan-member-count"><span>Current members</span><strong>{plan.memberCount}</strong></div>
    <footer className="plan-card-actions"><Button variant="secondary" onClick={() => onEdit(plan)}>Edit plan</Button><button className="plan-delete-action" onClick={() => onDelete(plan)} aria-label={`Delete ${plan.name}`}><Trash2 size={15} /><span>Delete</span></button></footer>
  </Card>
}

export function PaymentsTable({ payments, loading, error, onRetry, search, onSearch, page, onPage }) {
  const filtered = useMemo(() => {
    const query = search.trim().toLocaleLowerCase()
    return query ? payments.filter(payment => payment.memberName.toLocaleLowerCase().includes(query)) : payments
  }, [payments, search])
  const pageCount = Math.max(1, Math.ceil(filtered.length / 10))
  const currentPage = Math.min(page, pageCount)
  const visible = filtered.slice((currentPage - 1) * 10, currentPage * 10)
  const start = filtered.length ? (currentPage - 1) * 10 + 1 : 0
  const end = Math.min(currentPage * 10, filtered.length)
  useEffect(() => { if (page !== currentPage) onPage(currentPage) }, [page, currentPage, onPage])
  let content
  if (loading) {
    content = <div className="payments-loading-scroll"><div className="payments-loading" aria-label="Loading payments"><div className="payments-table-head" />{Array.from({ length: 3 }, (_, index) => <div className="payments-skeleton-row" key={index}><Skeleton /><Skeleton /><Skeleton /><Skeleton /><Skeleton /><Skeleton /></div>)}</div></div>
  } else if (error) {
    content = <div className="payments-error" role="alert"><AlertCircle size={18} /><span>Couldn't load payments.</span><Button variant="ghost" onClick={onRetry}>Retry</Button></div>
  } else if (visible.length) {
    content = <><div className="payments-table-scroll"><table className="payments-table"><thead><tr><th>Member</th><th>Plan</th><th>Amount</th><th>Method</th><th>Date</th><th>Status</th></tr></thead><tbody>{visible.map(payment => {
      const method = String(payment.method || '').toLowerCase()
      const methodLabel = method === 'esewa' ? 'eSewa' : method ? method[0].toUpperCase() + method.slice(1) : '—'
      const status = String(payment.status || 'pending').toLowerCase()
      return <tr key={payment.id}><td><div className="payment-member"><Avatar name={payment.memberName} size="sm" /><span>{payment.memberName}</span></div></td><td>{payment.planName}</td><td className="payment-amount">{formatNpr(payment.amount)}</td><td className="payment-method">{methodLabel}</td><td>{formatDate(payment.paidAt)}</td><td><Badge status={status}>{status === 'paid' ? 'Paid' : 'Pending'}</Badge></td></tr>
    })}</tbody></table></div><footer className="payments-pagination"><span>{start}–{end} of {filtered.length}</span><div><Button variant="ghost" disabled={currentPage <= 1} onClick={() => onPage(currentPage - 1)} aria-label="Previous payments page"><ChevronLeft size={16} />Prev</Button><Button variant="ghost" disabled={currentPage >= pageCount} onClick={() => onPage(currentPage + 1)} aria-label="Next payments page">Next<ChevronRight size={16} /></Button></div></footer></>
  } else {
    content = <EmptyState icon={CreditCard} title={search ? 'No matching payments' : 'No payments recorded yet.'} description={search ? 'Try another member name.' : ''} />
  }
  return <Card className="payments-card" id="payments"><header className="payments-heading"><div><p className="eyebrow">PAYMENT HISTORY</p><h2>Payments</h2><p>Recorded membership payments, shown for reference.</p></div><div className="payments-heading-actions"><div className="payments-search"><Search size={16} aria-hidden="true" /><Input aria-label="Search payments by member name" placeholder="Search member" value={search} onChange={event => { onSearch(event.target.value); onPage(1) }} /></div><span className="add-payment-wrap" title="Coming soon"><Button variant="secondary" aria-disabled="true" disabled tabIndex={-1} className="add-payment-disabled"><Plus size={15} />Add payment</Button></span></div></header>{content}</Card>
}

export default function PlansPage() {
  const [plans, setPlans] = useState([])
  const [payments, setPayments] = useState([])
  const [plansLoading, setPlansLoading] = useState(true)
  const [paymentsLoading, setPaymentsLoading] = useState(true)
  const [plansError, setPlansError] = useState('')
  const [paymentsError, setPaymentsError] = useState('')
  const [editing, setEditing] = useState(null)
  const [modalOpen, setModalOpen] = useState(false)
  const [deleting, setDeleting] = useState(null)
  const [busy, setBusy] = useState(false)
  const [deleteError, setDeleteError] = useState('')
  const [deleteConflict, setDeleteConflict] = useState(false)
  const [toast, setToast] = useState('')
  const [search, setSearch] = useState('')
  const [page, setPage] = useState(1)
  const [paymentRetry, setPaymentRetry] = useState(0)
  const refreshPlans = useCallback(async () => { setPlansLoading(true); setPlansError(''); try { setPlans(await api.get('/plans')) } catch (error) { setPlansError(error.message || 'Could not load plans.') } finally { setPlansLoading(false) } }, [])
  useEffect(() => { refreshPlans() }, [refreshPlans])
  useEffect(() => {
    let active = true
    setPaymentsLoading(true); setPaymentsError('')
    api.get('/payments').then(value => { if (active) setPayments(value.items || []) }).catch(error => { if (active) setPaymentsError(error.message || 'Could not load payments.') }).finally(() => { if (active) setPaymentsLoading(false) })
    return () => { active = false }
  }, [paymentRetry])
  async function saved(plan, message) { setPlans(current => { const found = current.some(item => item.id === plan.id); return found ? current.map(item => item.id === plan.id ? plan : item) : [...current, plan].sort((a, b) => a.id - b.id) }); setModalOpen(false); setEditing(null); setToast(message) }
  function openAdd() { setEditing(null); setModalOpen(true) }
  function openEdit(plan) { setEditing(plan); setModalOpen(true) }
  async function removePlan(deactivate = false) {
    if (!deleting) return
    setBusy(true); setDeleteError('')
    try {
      if (deactivate) {
        const updated = await api.patch(`/plans/${deleting.id}`, { active: false })
        setPlans(current => current.map(plan => plan.id === updated.id ? updated : plan)); setToast('Plan deactivated.');
      } else {
        await api.del(`/plans/${deleting.id}`); setPlans(current => current.filter(plan => plan.id !== deleting.id)); setToast('Plan deleted.');
      }
      setDeleting(null); setDeleteConflict(false)
    } catch (error) {
      if (!deactivate && error.status === 409) { setDeleteConflict(true); setDeleteError('This plan is in use and cannot be deleted.') }
      else { setDeleteConflict(deactivate); setDeleteError(error.message || (deactivate ? 'Could not deactivate this plan.' : 'Could not delete this plan.')) }
    } finally { setBusy(false) }
  }
  useEffect(() => { const section = window.location.hash === '#payments' && document.getElementById('payments'); if (section) requestAnimationFrame(() => section.scrollIntoView({ block: 'start' })) }, [])
  return <section className="plans-page">
    <header className="plans-heading"><div><p className="eyebrow">PLANS / CATALOG</p><h2>Membership plans</h2><p>Manage membership options and review recorded payment history.</p></div><Button variant="primary" onClick={openAdd}><Plus size={16} />Add plan</Button></header>
    <section className="plans-section" aria-labelledby="plans-section-title"><div className="plans-section-heading"><div><p className="eyebrow">MEMBERSHIP OPTIONS</p><h2 id="plans-section-title">Plans</h2></div></div>
      {plansLoading ? <div className="plans-grid" aria-label="Loading plans">{[0, 1, 2].map(key => <Card className="plan-card plan-skeleton" key={key}><Skeleton /><Skeleton /><Skeleton /><Skeleton /></Card>)}</div>
        : plansError ? <div className="plans-error" role="alert"><span>{plansError}</span><Button variant="ghost" onClick={refreshPlans}>Retry</Button></div>
          : plans.length ? <div className="plans-grid">{plans.map(plan => <PlanCard key={plan.id} plan={plan} onEdit={openEdit} onDelete={plan => { setDeleting(plan); setDeleteError(''); setDeleteConflict(false) }} />)}</div>
            : <EmptyState icon={CreditCard} title="No plans yet" description="Add a plan to make it available for memberships." action={<Button variant="secondary" onClick={openAdd}>Add plan</Button>} />}
    </section>
    <PaymentsTable payments={payments} loading={paymentsLoading} error={paymentsError} onRetry={() => setPaymentRetry(value => value + 1)} search={search} onSearch={setSearch} page={page} onPage={setPage} />
    <PlanModal plan={editing} open={modalOpen} onClose={() => { setModalOpen(false); setEditing(null) }} onSaved={saved} />
    <Modal open={Boolean(deleting)} title="Delete plan?" onClose={() => !busy && setDeleting(null)} footer={<><Button variant="secondary" disabled={busy} onClick={() => setDeleting(null)}>Cancel</Button>{deleteConflict ? <Button loading={busy} onClick={() => removePlan(true)}>Deactivate instead</Button> : <Button variant="primary" loading={busy} onClick={() => removePlan(false)}>{deleteError ? 'Retry delete' : 'Delete plan'}</Button>}</>}>
      <div className="plan-delete-copy"><p>Delete <strong>{deleting?.name}</strong>?</p><p>Plans with member or payment history cannot be deleted.</p>{deleteError && <p className="plan-delete-error" role="alert">{deleteError}</p>}</div>
    </Modal>
    <Toast message={toast} onClose={() => setToast('')} />
  </section>
}
