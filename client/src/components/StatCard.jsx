import { Card } from './Card.jsx'

export function StatCard({ variant = 'white', label, value, caption, className = '' }) {
  return <Card className={`stat-card stat-${variant} ${className}`}><p className="eyebrow">{label}</p><p className="stat-value">{value}</p>{caption && <p className="stat-caption">{caption}</p>}</Card>
}
