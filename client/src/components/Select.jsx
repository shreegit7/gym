export function Select({ label, className = '', children, ...props }) {
  return <label className={`field ${className}`}>{label && <span className="field-label">{label}</span>}<select className="input select" {...props}>{children}</select></label>
}
