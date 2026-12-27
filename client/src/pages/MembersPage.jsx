import { useCallback, useEffect, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Archive, ChevronLeft, ChevronRight, MoreHorizontal, Pencil, Plus, Search, Users, X } from 'lucide-react'
import { api } from '../lib/api.js'
import { formatDate } from '../lib/format.js'
import { Avatar } from '../components/Avatar.jsx'
import { Badge } from '../components/Badge.jsx'
import { Button } from '../components/Button.jsx'
import { EmptyState } from '../components/EmptyState.jsx'
import { Input } from '../components/Input.jsx'
import MemberDrawer from '../components/MemberDrawer.jsx'
import { Modal } from '../components/Modal.jsx'
import { Skeleton } from '../components/Skeleton.jsx'
import { Toast } from '../components/Toast.jsx'

const filters = [
  { id: 'all', label: 'All' }, { id: 'active', label: 'Active' },
  { id: 'expired', label: 'Expired' }, { id: 'expiring', label: 'Expiring' },
  { id: 'archived', label: 'Archived' },
]

function MemberRows({ members, onEdit, onArchive, onOpen }) {
  const [menuId, setMenuId] = useState(null)
  return <div className="members-table-scroll"><table className="members-table"><thead><tr><th>Member</th><th>Phone</th><th>Plan</th><th>Status</th><th>Expires</th><th><span className="sr-only">Actions</span></th></tr></thead><tbody>
    {members.map(member => {
      const status = member.archived ? 'archived' : !member.plan ? 'pending' : member.isExpiring ? 'expiring' : member.status.toLowerCase()
      const statusLabel = !member.archived && !member.plan ? 'No plan' : status
      return <tr key={member.id} className="member-row" onClick={() => onOpen(member.id)} tabIndex="0" onKeyDown={event => { if (event.target === event.currentTarget && (event.key === 'Enter' || event.key === ' ')) { event.preventDefault(); onOpen(member.id) } }}>
        <td><div className="member-identity"><Avatar name={member.name} size="sm" /><span className="member-name">{member.name}</span></div></td>
        <td className="member-phone">{member.phone}</td><td>{member.plan?.name || <span className="member-muted">No plan</span>}</td>
        <td><Badge status={status}>{statusLabel}</Badge></td>
        <td><span className="member-expiry">{formatDate(member.membershipEnd)}</span><small className="member-days">{member.daysRemaining == null ? 'No membership' : member.daysRemaining < 0 ? `${Math.abs(member.daysRemaining)} days ago` : `in ${member.daysRemaining} days`}</small></td>
        <td className="member-action-cell"><div className="member-actions" onClick={event => event.stopPropagation()}>
          <button className="member-menu-button" aria-label={`Actions for ${member.name}`} aria-haspopup="menu" aria-expanded={menuId === member.id} onClick={() => setMenuId(menuId === member.id ? null : member.id)}><MoreHorizontal size={18} /></button>
          {menuId === member.id && <div className="member-action-menu" role="menu"><button role="menuitem" onClick={() => { setMenuId(null); onEdit(member) }}><Pencil size={14} />Edit</button>{!member.archived && <button role="menuitem" className="member-archive-action" onClick={() => { setMenuId(null); onArchive(member) }}><Archive size={14} />Archive</button>}</div>}
        </div></td>
      </tr>
    })}
  </tbody></table></div>
}

export default function MembersPage() {
  const navigate = useNavigate()
  const [search, setSearch] = useState('')
  const [debouncedSearch, setDebouncedSearch] = useState('')
  const [filter, setFilter] = useState('all')
  const [page, setPage] = useState(1)
  const [limit, setLimit] = useState(10)
  const [result, setResult] = useState({ items: [], total: 0 })
  const [counts, setCounts] = useState({ all: 0, active: 0, expired: 0, expiring: 0, archived: 0 })
  const [metrics, setMetrics] = useState({ totalMembers: 0, activeMembers: 0, expiringSoon: 0 })
  const [plans, setPlans] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [drawerOpen, setDrawerOpen] = useState(false)
  const [editing, setEditing] = useState(null)
  const [archiving, setArchiving] = useState(null)
  const [busy, setBusy] = useState(false)
  const [toast, setToast] = useState('')
  const requestId = useRef(0)

  useEffect(() => { const timer = setTimeout(() => { setDebouncedSearch(search.trim()); setPage(1) }, 300); return () => clearTimeout(timer) }, [search])

  const refresh = useCallback(async ({ countsToo = false } = {}) => {
    const id = ++requestId.current
    setLoading(true); setError('')
    let extrasJob = null
    try {
      const status = filter === 'all' ? '' : filter
      const params = new URLSearchParams({ page: String(page), limit: String(limit) })
      if (status) params.set('status', status)
      if (debouncedSearch) params.set('search', debouncedSearch)
      if (countsToo) {
        const extras = [api.get('/dashboard'), api.get('/plans')]
        for (const key of ['all', 'active', 'expired', 'expiring', 'archived']) {
          const query = new URLSearchParams({ page: '1', limit: '1' })
          if (key !== 'all') query.set('status', key)
          if (debouncedSearch) query.set('search', debouncedSearch)
          extras.push(api.get(`/members?${query}`))
        }
        extrasJob = Promise.allSettled(extras)
      }
      const value = await api.get(`/members?${params}`)
      if (id !== requestId.current) return
      setResult(value)
    } catch (requestError) {
      if (id === requestId.current) setError(requestError.message || 'Members could not be loaded.')
    } finally { if (id === requestId.current) setLoading(false) }

    if (extrasJob) {
      const extras = await extrasJob
      if (id !== requestId.current) return
      if (extras[0].status === 'fulfilled') setMetrics(extras[0].value)
      if (extras[1].status === 'fulfilled') setPlans(extras[1].value)
      const keys = ['all', 'active', 'expired', 'expiring', 'archived']
      setCounts(current => Object.fromEntries(keys.map((key, index) => [key, extras[index + 2].status === 'fulfilled' ? extras[index + 2].value.total : current[key]])))
    }
  }, [filter, page, limit, debouncedSearch])

  useEffect(() => { refresh({ countsToo: true }) }, [refresh])

  function saved(_member, message) { setToast(message); setDrawerOpen(false); setEditing(null); refresh({ countsToo: true }) }
  function openAdd() { setEditing(null); setDrawerOpen(true) }
  function openEdit(member) { setEditing(member); setDrawerOpen(true) }
  async function confirmArchive() {
    setBusy(true)
    try { await api.del(`/members/${archiving.id}`); setToast('Member archived. History is kept.'); setArchiving(null); refresh({ countsToo: true }) }
    catch (requestError) { setError(requestError.message || 'Could not archive member.'); setArchiving(null) }
    finally { setBusy(false) }
  }

  const start = result.total ? (page - 1) * limit + 1 : 0
  const end = Math.min(page * limit, result.total)
  const pages = Math.max(1, Math.ceil(result.total / limit))
  const hasActiveFilters = Boolean(search || filter !== 'all')
  function clearFilters() { setSearch(''); setFilter('all'); setPage(1) }

  return <section className="members-page">
    <div className="members-heading"><div><p className="eyebrow">PEOPLE / DIRECTORY</p><p className="members-intro">Find and manage every membership from one place.</p></div><Button variant="accent" onClick={openAdd}><Plus size={16} />Add member</Button></div>
    <div className="members-metrics" aria-label="Member summary">
      <div className="members-metric"><span>Total members</span><strong>{loading && !result.total ? <Skeleton className="metric-skeleton" /> : metrics.totalMembers}</strong></div>
      <div className="members-metric members-metric-ink"><span>Active members</span><strong>{loading && !result.total ? <Skeleton className="metric-skeleton" /> : metrics.activeMembers}</strong></div>
      <div className="members-metric"><span>Expiring soon</span><strong>{loading && !result.total ? <Skeleton className="metric-skeleton" /> : metrics.expiringSoon}</strong></div>
    </div>
    <div className="members-toolbar"><div className="members-search-wrap"><Search size={17} aria-hidden="true" /><Input aria-label="Search members by name or phone" placeholder="Search name or phone" value={search} onChange={event => setSearch(event.target.value)} />{search && <button className="clear-search" aria-label="Clear search" onClick={() => setSearch('')}><X size={15} /></button>}</div>
      <div className="member-filter-list" role="group" aria-label="Filter members">{filters.map(item => <button key={item.id} aria-pressed={filter === item.id} className={`member-filter ${filter === item.id ? 'member-filter-selected' : ''}`} onClick={() => { setFilter(item.id); setPage(1) }}>{item.label}<span>{counts[item.id]}</span></button>)}</div>
    </div>
    <section className="members-list-card" aria-label="Members">
      {loading ? <div className="members-loading" aria-label="Loading members" style={{ '--members-loading-rows': limit }}><div className="members-loading-head" />{Array.from({ length: limit }, (_, index) => <div className="member-skeleton-row" key={index}><Skeleton /><Skeleton /><Skeleton /><Skeleton /><Skeleton /></div>)}<div className="members-loading-foot" /> </div>
        : error ? <div className="members-error" role="alert"><span>{error}</span><Button variant="ghost" onClick={() => refresh({ countsToo: true })}>Retry</Button></div>
          : result.items.length ? <MemberRows members={result.items} onEdit={openEdit} onArchive={setArchiving} onOpen={id => navigate(`/members/${id}`)} />
            : <EmptyState icon={Users} title="No members match" description={hasActiveFilters ? 'Try a different search or filter to find the member.' : 'Add your first member to start building your directory.'} action={hasActiveFilters ? <Button variant="secondary" onClick={clearFilters}>Clear filters</Button> : <Button variant="secondary" onClick={openAdd}>Add member</Button>} />}
      {!loading && !error && result.total > 0 && <footer className="members-pagination"><label className="members-page-size">Rows <select value={limit} onChange={event => { setLimit(Number(event.target.value)); setPage(1) }} aria-label="Rows per page"><option value="10">10</option><option value="20">20</option></select></label><span>{start}–{end} of {result.total}</span><div><Button variant="ghost" disabled={page <= 1} onClick={() => setPage(value => value - 1)} aria-label="Previous page"><ChevronLeft size={16} />Prev</Button><Button variant="ghost" disabled={page >= pages} onClick={() => setPage(value => value + 1)} aria-label="Next page">Next<ChevronRight size={16} /></Button></div></footer>}
    </section>
    <MemberDrawer member={editing} plans={plans} open={drawerOpen} onClose={() => { setDrawerOpen(false); setEditing(null) }} onSaved={saved} />
    <Modal open={Boolean(archiving)} title="Archive member?" onClose={() => !busy && setArchiving(null)} footer={<><Button variant="secondary" disabled={busy} onClick={() => setArchiving(null)}>Cancel</Button><Button className="button-destructive" loading={busy} onClick={confirmArchive}>Archive member</Button></>}>
      <p className="archive-copy">Archive {archiving?.name}? Their attendance and payment history will be kept.</p>
    </Modal>
    <Toast message={toast} onClose={() => setToast('')} />
  </section>
}
