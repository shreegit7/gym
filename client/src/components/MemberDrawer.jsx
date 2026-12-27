import { useEffect, useState } from 'react'
import { ApiError, api } from '../lib/api.js'
import { Button } from './Button.jsx'
import { Drawer } from './Drawer.jsx'
import { Input } from './Input.jsx'
import { Select } from './Select.jsx'

function initialValues(member) {
  return {
    name: member?.name || '', phone: member?.phone || '', email: member?.email || '',
    gender: member?.gender || '', planId: member?.plan?.id ? String(member.plan.id) : '',
    joinDate: member?.joinDate || localToday(), notes: member?.notes || '',
  }
}

function localToday() {
  const date = new Date()
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`
}

export default function MemberDrawer({ member, plans, open, onClose, onSaved }) {
  const [values, setValues] = useState(() => initialValues(member))
  const [errors, setErrors] = useState({})
  const [saving, setSaving] = useState(false)
  const [loadingDetails, setLoadingDetails] = useState(false)
  const [detailsLoaded, setDetailsLoaded] = useState(!member)

  useEffect(() => {
    let active = true
    setValues(initialValues(member)); setErrors({})
    if (member && open) {
      setDetailsLoaded(false)
      setLoadingDetails(true)
      api.get(`/members/${member.id}`).then(detail => {
        if (active) { setValues(initialValues(detail)); setDetailsLoaded(true) }
      }).catch(error => {
        if (active) setErrors({ form: error.message || 'Could not load member details.' })
      }).finally(() => { if (active) setLoadingDetails(false) })
    } else { setLoadingDetails(false); setDetailsLoaded(true) }
    return () => { active = false }
  }, [member, open])

  const set = (key) => (event) => {
    setValues(current => ({ ...current, [key]: event.target.value }))
    setErrors(current => ({ ...current, [key]: undefined, form: undefined }))
  }

  async function submit(event) {
    event.preventDefault()
    if (!detailsLoaded) return
    const next = {}
    if (values.name.trim().length < 2) next.name = 'Enter a name with at least 2 characters.'
    const phone = values.phone.trim()
    if (!/^[\d+\- ]{7,15}$/.test(phone) || !/\d/.test(phone)) next.phone = 'Enter a valid phone number (7–15 characters).'
    if (values.email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(values.email)) next.email = 'Enter a valid email address.'
    if (Object.keys(next).length) { setErrors(next); return }

    const body = {
      name: values.name.trim(), phone: values.phone.trim(), email: values.email.trim() || null,
      gender: values.gender || null, planId: values.planId ? Number(values.planId) : null,
      joinDate: values.joinDate || null, notes: values.notes.trim() || null,
    }
    setSaving(true); setErrors({})
    try {
      const saved = member
        ? await api.patch(`/members/${member.id}`, body)
        : await api.post('/members', body)
      onSaved(saved, member ? 'Member updated.' : 'Member added.')
      onClose()
    } catch (error) {
      if (error instanceof ApiError && error.status === 409) setErrors({ phone: 'This phone number is already registered.' })
      else if (error instanceof ApiError && error.field) setErrors({ [error.field]: error.message })
      else setErrors({ form: error.message || 'Could not save this member. Try again.' })
    } finally { setSaving(false) }
  }

  return <Drawer open={open} title={member ? 'Edit member' : 'Add member'} onClose={onClose} footer={<><Button variant="secondary" onClick={onClose} disabled={saving}>Cancel</Button><Button type="submit" form="member-form" loading={saving || loadingDetails} disabled={!detailsLoaded}>{member ? 'Save changes' : 'Add member'}</Button></>}>
    <form id="member-form" className="member-form" onSubmit={submit} noValidate>
      <Input label="Full name" value={values.name} onChange={set('name')} error={errors.name} autoComplete="name" required disabled={loadingDetails} />
      <Input label="Phone number" value={values.phone} onChange={set('phone')} error={errors.phone} inputMode="tel" autoComplete="tel" required disabled={loadingDetails} />
      <Input label="Email" type="email" value={values.email} onChange={set('email')} error={errors.email} autoComplete="email" disabled={loadingDetails} />
      <Select label="Gender" value={values.gender} onChange={set('gender')} disabled={loadingDetails}><option value="">Select gender</option><option value="female">Female</option><option value="male">Male</option><option value="other">Other</option></Select>
      <Select label="Membership plan" value={values.planId} onChange={set('planId')} disabled={loadingDetails}><option value="">No plan</option>{plans.filter(plan => plan.active || String(plan.id) === values.planId).map(plan => <option value={plan.id} key={plan.id}>{plan.name}{plan.active ? '' : ' (inactive)'}</option>)}</Select>
      <Input label="Join date" type="date" value={values.joinDate} onChange={set('joinDate')} disabled={loadingDetails} />
      <label className="field"><span className="field-label">Notes</span><textarea className="input member-notes" value={values.notes} onChange={set('notes')} rows="4" disabled={loadingDetails} /></label>
      {errors.form && <p className="member-form-error" role="alert">{errors.form}</p>}
    </form>
  </Drawer>
}
