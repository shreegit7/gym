export function Button({ variant = 'primary', className = '', children, loading = false, disabled, ...props }) {
  return <button className={`button button-${variant} ${className}`} disabled={disabled || loading} aria-busy={loading || undefined} {...props}>{loading ? <><span className="button-loading-block" aria-hidden="true" /><span className="sr-only">Working</span></> : children}</button>
}
