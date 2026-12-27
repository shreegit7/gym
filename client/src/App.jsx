import { Navigate, Route, Routes } from 'react-router-dom'
import { AuthProvider } from './context/AuthContext.jsx'
import AppShell from './components/AppShell.jsx'
import { ProtectedRoute } from './components/ProtectedRoute.jsx'
import { Card } from './components/Card.jsx'
import Login from './pages/Login.jsx'
import MembersPage from './pages/MembersPage.jsx'
import MemberDetailPage from './pages/MemberDetailPage.jsx'
import AttendancePage from './pages/AttendancePage.jsx'
import DashboardPage from './pages/DashboardPage.jsx'
import PlansPage from './pages/PlansPage.jsx'

function Placeholder({ title, label, description }) {
  return <div className="placeholder-page"><div className="placeholder-heading"><p className="eyebrow">GYM OPERATIONS / {label}</p><h2>{title}</h2><p>{description}</p></div><Card className="placeholder-card"><div className="placeholder-mark">G<span>.</span></div><div><h3>{title} workspace</h3><p>This space is ready for your {label.toLowerCase()} workflow.</p></div><span className="placeholder-note">WORKSPACE / 0{label === 'OVERVIEW' ? '1' : label === 'MEMBERS' ? '2' : label === 'ATTENDANCE' ? '3' : '4'}</span></Card></div>
}

export default function App() {
  return <AuthProvider><Routes><Route path="/login" element={<Login />} /><Route element={<ProtectedRoute />}><Route element={<AppShell />}><Route index element={<Navigate to="/dashboard" replace />} /><Route path="dashboard" element={<DashboardPage />} /><Route path="members" element={<MembersPage />} /><Route path="members/:id" element={<MemberDetailPage />} /><Route path="attendance" element={<AttendancePage />} /><Route path="plans" element={<PlansPage />} /></Route></Route><Route path="*" element={<Navigate to="/dashboard" replace />} /></Routes></AuthProvider>
}
