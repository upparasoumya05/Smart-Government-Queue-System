import { useEffect, useRef } from 'react'
import { AlertTriangle } from 'lucide-react'

function ConfirmDialog({
  open,
  title = 'Confirm Action',
  message = 'Are you sure you want to proceed?',
  confirmLabel = 'Delete',
  cancelLabel = 'Cancel',
  variant = 'danger',
  onConfirm,
  onCancel
}) {
  const cancelBtnRef = useRef(null)

  useEffect(() => {
    if (!open) return
    cancelBtnRef.current?.focus()
    const handleKeyDown = (event) => {
      if (event.key === 'Escape' && onCancel) {
        onCancel()
      }
    }
    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [open, onCancel])

  if (!open) return null

  const isWarning = variant === 'warning'

  return (
    <div
      className="modal-overlay"
      role="dialog"
      aria-modal="true"
      aria-labelledby="confirm-dialog-title"
      aria-describedby="confirm-dialog-desc"
      onClick={(e) => {
        if (e.target === e.currentTarget && onCancel) {
          onCancel()
        }
      }}
    >
      <div className={`modal-dialog ${isWarning ? 'modal-warning' : ''}`}>
        <div className="modal-header">
          <div className={isWarning ? 'modal-icon-warning' : 'modal-icon-danger'}>
            <AlertTriangle size={22} aria-hidden="true" />
          </div>
          <h3 id="confirm-dialog-title">{title}</h3>
        </div>
        <p id="confirm-dialog-desc" className="modal-body">{message}</p>
        <div className="modal-actions">
          <button
            ref={cancelBtnRef}
            type="button"
            className="btn btn-ghost"
            onClick={onCancel}
          >
            {cancelLabel}
          </button>
          <button
            type="button"
            className={`btn ${isWarning ? 'btn-warning' : 'btn-danger'}`}
            onClick={onConfirm}
          >
            {confirmLabel}
          </button>
        </div>
      </div>
    </div>
  )
}

export default ConfirmDialog
