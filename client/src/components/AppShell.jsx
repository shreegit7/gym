import { NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom'
import { CalendarDays, ChevronDown, CreditCard, Dumbbell, LayoutDashboard, LogOut, Users } from 'lucide-react'
import { useAuth } from '../context/AuthContext.jsx'
import { Avatar } from './Avatar.jsx'

const navItems = [
  { to: '/dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { to: '/members', label: 'Members', icon: Users },
  { to: '/attendance', label: 'Attendance', icon: CalendarDays },
  { to: '/plans', label: 'Plans & Payments', icon: CreditCard },
]
const titles = { '/dashboard': 'Dashboard', '/members': 'Members', '/attendance': 'Attendance', '/plans': 'Plans & Payments' }

export default function AppShell() {
  const { user, logout } = useAuth()
  const location = useLocation()
  const navigate = useNavigate()
  const title = location.pathname.startsWith('/members/') ? 'Member details' : titles[location.pathname] || 'Dashboard'
  const today = new Intl.DateTimeFormat('en-GB', { weekday: 'short', day: '2-digit', month: 'short', year: 'numeric' }).format(new Date())
  return <div className="app-frame"><aside className="sidebar"><NavLink to="/dashboard" className="wordmark"><span className="brand-mark"><Dumbbell size={15} /></span><span className="wordmark-name">FORM <span>/ CLUB</span></span></NavLink><div className="nav-group-label">WORKSPACE</div><nav className="primary-nav" aria-label="Main navigation">{navItems.map(({ to, label, icon: Icon }) => <NavLink key={to} to={to} title={label} aria-label={label} className={({ isActive }) => `nav-item ${isActive ? 'nav-active' : ''}`}><Icon size={18} strokeWidth={1.7} /><span className="nav-label">{label}</span></NavLink>)}</nav><div className="sidebar-bottom"><div className="sidebar-divider" /><div className="admin-block"><Avatar name={user?.name} /><span className="admin-copy"><strong>{user?.name || 'Admin'}</strong><small>Front desk</small></span><button className="logout-button" title="Log out" aria-label="Log out" onClick={() => { logout(); navigate('/login', { replace: true }) }}><LogOut size={17} /></button></div></div></aside><main className="workspace"><header className="topbar"><div><p className="topbar-kicker">FORM / CLUB <span>·</span> FRONT DESK</p><h1>{title}</h1></div><div className="topbar-actions"><span className="date-pill"><CalendarDays size={15} />{today}</span><button className="profile-button" aria-label="Account"><Avatar name={user?.name} /><ChevronDown size={14} /></button></div></header><div className="page-content"><Outlet /></div><footer className="workspace-footer"><span>FORM / CLUB</span><span>MEMBERSHIP OPERATIONS</span></footer></main></div>
}
