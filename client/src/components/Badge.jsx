const statusNames = { active: 'Active', expiring: 'Expiring', expired: 'Expired', archived: 'Archived', paid: 'Paid', pending: 'Pending' }
export function Badge({ status, children }) {
  const value = String(status || 'pending').toLowerCase()
  return <span className={`badge badge-${value}`}>{children || statusNames[value] || status}</span>
}
