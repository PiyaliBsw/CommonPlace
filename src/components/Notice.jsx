import styles from './Notice.module.css'

export function Notice({ children, tone = 'error', role = 'alert' }) {
  if (!children) return null
  return <p className={`${styles.notice} ${tone === 'success' ? styles.success : ''}`} role={role}>{children}</p>
}

export function Loading({ label = 'Loading' }) {
  return <div className={styles.loading} role="status"><span className={styles.spinner} />{label}…</div>
}

export function EmptyState({ title, children, action }) {
  return (
    <div className={styles.empty}>
      <span className={styles.emptyIcon} aria-hidden="true">✳</span>
      <h2>{title}</h2>
      <p>{children}</p>
      {action}
    </div>
  )
}
