export function Input({ label, error, className = '', ...props }) {
  return <label className={`field ${className}`}>{label && <span className="field-label">{label}</span>}<input className={`input ${error ? 'input-error' : ''}`} {...props} />{error && <span className="field-error" role="alert">{error}</span>}</label>
}
