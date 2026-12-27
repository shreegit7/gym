import { useCallback, useEffect, useRef, useState } from 'react'
import { Check, Clock3, Search, Users } from 'lucide-react'
import { api } from '../lib/api.js'
import { formatDate, formatTime } from '../lib/format.js'
import { Avatar } from '../components/Avatar.jsx'
import { Badge } from '../components/Badge.jsx'
import { Button } from '../components/Button.jsx'
import { EmptyState } from '../components/EmptyState.jsx'
import { Input } from '../components/Input.jsx'
import { Skeleton } from '../components/Skeleton.jsx'
import { Toast } from '../components/Toast.jsx'

function localDate() {
  const now = new Date()
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`
}

function memberStatus(member) {
  if (member.isExpiring) return 'expiring'
  return member.status?.toLowerCase() || 'expired'
}

function CheckInPanel({ date, search, onSearch, members, loading, error, selected, onSelect, onCheckIn, busyId }) {
  return <section className="attendance-panel attendance-check-panel" aria-labelledby="checkin-title">
    <header className="attendance-panel-heading"><div><p className="eyebrow">FRONT DESK</p><h2 id="checkin-title">Check in</h2></div><span className="attendance-date">{formatDate(date)}</span></header>
    <p className="attendance-panel-intro">Find a member and confirm their visit.</p>
    <div className="attendance-search"><Search size={17} aria-hidden="true" /><Input aria-label="Search members by name or phone" placeholder="Search name or phone" value={search} onChange={event => onSearch(event.target.value)} /></div>
    {!search.trim() ? <div className="attendance-search-prompt"><span className="attendance-prompt-icon"><Search size={17} /></span><p>Search by a member's name or phone number.</p></div>
      : loading ? <div className="attendance-results-loading" aria-label="Loading members">{[0, 1, 2].map(item => <div className="attendance-result-skeleton" key={item}><Skeleton /><div><Skeleton /><Skeleton /></div><Skeleton /></div>)}</div>
        : error ? <div className="attendance-inline-error" role="alert">{error}</div>
          : members.length ? <div className="attendance-results" role="list" aria-label="Matching members">{members.map(member => {
            const status = memberStatus(member)
            const isSelected = selected?.id === member.id
            const rowError = member.error
            return <article className={`attendance-result ${isSelected ? 'attendance-result-selected' : ''} ${member.success ? 'attendance-result-success' : ''}`} key={member.id} role="listitem">
              <button className="attendance-result-main" type="button" aria-expanded={isSelected} aria-label={`${member.name}${isSelected ? ', press Enter to check in' : ', press Enter to select'}`} onKeyDown={event => {
                if (event.key === 'Enter' && isSelected) { event.preventDefault(); onCheckIn(member) }
              }} onClick={() => onSelect(member)}>
                <Avatar name={member.name} photoUrl={member.photoUrl} size="sm" />
                <span className="attendance-member-copy"><strong>{member.name}</strong><small>{member.plan?.name || 'No plan'} · {member.phone}</small></span>
                <Badge status={status}>{status === 'pending' ? 'No plan' : undefined}</Badge>
              </button>
              {isSelected && <div className="attendance-confirm">
                <div className="attendance-membership-date"><span>Membership ends</span><strong>{formatDate(member.membershipEnd)}</strong></div>
                {rowError && <p className="attendance-row-error" role="alert">{rowError}</p>}
                <Button variant="primary" className="attendance-check-button" loading={busyId === member.id} onClick={() => onCheckIn(member)}><Check size={15} />Check in</Button>
              </div>}
              {!isSelected && rowError && <p className="attendance-row-error attendance-row-error-compact" role="alert">{rowError}</p>}
            </article>
          })}</div>
            : <EmptyState icon={Users} title="No members found" description="Try another name or phone number." />}
  </section>
}

function TodayLog({ rows, loading, error, onRetry }) {
  return <section className="attendance-panel attendance-log-panel" aria-labelledby="today-log-title">
    <header className="attendance-panel-heading"><div><p className="eyebrow">VISITS / TODAY</p><h2 id="today-log-title">Today's log</h2></div><span className="attendance-count"><strong>{loading ? '—' : rows.length}</strong><span>checked in</span></span></header>
    {loading ? <div className="attendance-log-loading" aria-label="Loading today's attendance">{[0, 1, 2, 3, 4].map(item => <div key={item}><Skeleton /><Skeleton /><Skeleton /></div>)}</div>
      : error ? <div className="attendance-log-error" role="alert"><span>{error}</span><Button variant="ghost" onClick={onRetry}>Retry</Button></div>
        : rows.length ? <div className="attendance-log-scroll"><table className="attendance-log-table"><thead><tr><th>Time</th><th>Member</th><th>Plan</th><th>Status</th></tr></thead><tbody>{rows.map(row => <tr key={row.id}><td className="attendance-log-time"><Clock3 size={14} />{formatTime(row.checkInAt)}</td><td><span className="attendance-log-member"><Avatar name={row.name} size="sm" /><strong>{row.name}</strong></span></td><td>{row.plan || <span className="attendance-muted">No plan</span>}</td><td><Badge status="active">Active</Badge></td></tr>)}</tbody></table></div>
          : <EmptyState icon={Clock3} title="No check-ins yet" description="Today's visits will appear here as members arrive." />}
  </section>
}

export default function AttendancePage() {
  const [date] = useState(localDate)
  const [search, setSearch] = useState('')
  const [debouncedSearch, setDebouncedSearch] = useState('')
  const [members, setMembers] = useState([])
  const [memberLoading, setMemberLoading] = useState(false)
  const [memberError, setMemberError] = useState('')
  const [selected, setSelected] = useState(null)
  const [rows, setRows] = useState([])
  const [logLoading, setLogLoading] = useState(true)
  const [logError, setLogError] = useState('')
  const [busyId, setBusyId] = useState(null)
  const [toast, setToast] = useState('')
  const [flashId, setFlashId] = useState(null)
  const searchRequest = useRef(0)
  const logRequest = useRef(0)

  useEffect(() => { const timer = setTimeout(() => setDebouncedSearch(search.trim()), 300); return () => clearTimeout(timer) }, [search])

  const loadLog = useCallback(async () => {
    const id = ++logRequest.current
    setLogLoading(true); setLogError('')
    try {
      const result = await api.get(`/attendance?date=${date}`)
      if (id === logRequest.current) setRows(result.items || [])
    } catch (error) {
      if (id === logRequest.current) setLogError(error.message || "Today's log could not be loaded.")
    } finally { if (id === logRequest.current) setLogLoading(false) }
  }, [date])

  useEffect(() => { loadLog() }, [loadLog])

  useEffect(() => {
    const id = ++searchRequest.current
    if (!debouncedSearch) { setMembers([]); setSelected(null); setMemberError(''); setMemberLoading(false); return }
    setMemberLoading(true); setMemberError('')
    api.get(`/members?search=${encodeURIComponent(debouncedSearch)}&page=1&limit=20`).then(result => {
      if (id === searchRequest.current) { setMembers(result.items || []); setSelected(null) }
    }).catch(error => { if (id === searchRequest.current) setMemberError(error.message || 'Members could not be searched.') })
      .finally(() => { if (id === searchRequest.current) setMemberLoading(false) })
  }, [debouncedSearch])

  function updateSearch(value) { setSearch(value); setMembers(current => current.map(member => ({ ...member, error: undefined }))); setSelected(null) }
  function selectMember(member) { setSelected(current => current?.id === member.id ? null : member); setMembers(current => current.map(item => ({ ...item, error: undefined }))) }

  async function checkIn(member) {
    setBusyId(member.id)
    setMembers(current => current.map(item => ({ ...item, error: undefined })))
    try {
      await api.post('/attendance/checkin', { memberId: member.id })
      setToast(`${member.name} checked in`)
      setFlashId(member.id)
      window.setTimeout(() => setFlashId(null), 600)
      setSelected(null)
      const checkedSearch = search
      window.setTimeout(() => { if (search === checkedSearch) { setSearch(''); setDebouncedSearch(''); setMembers([]) } }, 600)
      loadLog()
    } catch (error) {
      let message = error.message || 'Could not check in this member.'
      if (error.status === 400) {
        if (message.includes('expired')) message = 'Membership expired — renew to check in'
        else if (message.includes('archived')) message = 'This member is archived.'
        else if (message.includes('No plan')) message = 'No plan assigned.'
      }
      if (error.status === 409 || error.status === 400) setMembers(current => current.map(item => item.id === member.id ? { ...item, error: message } : item))
      else setMemberError(message)
    } finally { setBusyId(null) }
  }

  return <section className="attendance-page" aria-label="Attendance">
    <div className="attendance-heading"><div><p className="eyebrow">GYM OPERATIONS / ATTENDANCE</p><p>Keep arrivals moving and today's visits in view.</p></div><span className="attendance-date attendance-heading-date">{formatDate(date)}</span></div>
    <div className="attendance-layout">
      <CheckInPanel date={date} search={search} onSearch={updateSearch} members={members.map(member => ({ ...member, success: flashId === member.id }))} loading={memberLoading} error={memberError} selected={selected} onSelect={selectMember} onCheckIn={checkIn} busyId={busyId} />
      <TodayLog rows={rows} loading={logLoading} error={logError} onRetry={loadLog} />
    </div>
    <Toast message={toast} onClose={() => setToast('')} />
  </section>
}
