import { Dumbbell } from 'lucide-react'
export function EmptyState({ icon: Icon = Dumbbell, title, description, action }) {
  return <div className="empty-state"><span className="empty-icon"><Icon size={18} /></span><h3>{title}</h3>{description && <p>{description}</p>}{action}</div>
}
