import { Inbox } from 'lucide-react'

function EmptyState({
  icon,
  title = 'Nothing here yet',
  message,
  actionLabel,
  onAction
}) {
  const IconComp = icon || Inbox

  return (
    <div className="empty-state">
      <div className="empty-state-icon">
        <IconComp size={24} />
      </div>
      <h3>{title}</h3>
      {message && <p>{message}</p>}
      {actionLabel && onAction && (
        <button
          type="button"
          className="btn btn-secondary btn-sm"
          onClick={onAction}
          style={{ marginTop: 6 }}
        >
          {actionLabel}
        </button>
      )}
    </div>
  )
}

export default EmptyState
