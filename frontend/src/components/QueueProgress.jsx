import { Check, SkipForward, XCircle } from 'lucide-react'
import { normalizeStatusLabel } from './statusUtils'

const STEPS = ['Waiting', 'Called', 'In Progress', 'Completed']

function QueueProgress({ status = 'Waiting' }) {
  const normalized = normalizeStatusLabel(status)
  const isSkipped = normalized === 'Skipped'
  const isCancelled = normalized === 'Cancelled'
  const isHalted = isSkipped || isCancelled
  const activeIndex = isHalted ? 1 : Math.max(0, STEPS.indexOf(normalized))

  return (
    <div className="queue-progress" aria-label={`Queue status: ${normalized}`}>
      {STEPS.map((step, index) => {
        const isDone = !isHalted && index < activeIndex
        const isCurrent = !isHalted && index === activeIndex
        const stepSkipped = isSkipped && index === 1
        const stepCancelled = isCancelled && index === 1

        let stepClass = 'queue-step'
        if (isDone) stepClass += ' done'
        if (isCurrent) stepClass += ' current'
        if (stepSkipped) stepClass += ' skipped'
        if (stepCancelled) stepClass += ' cancelled'

        return (
          <div className={stepClass} key={step}>
            <div className="queue-step-track">
              <span className={`queue-step-connector ${index === 0 ? 'hidden' : ''} ${!isHalted && index <= activeIndex ? 'filled' : ''}`} />
              <div className="queue-step-dot">
                {isDone ? (
                  <Check size={12} aria-hidden="true" />
                ) : stepSkipped ? (
                  <SkipForward size={11} aria-hidden="true" />
                ) : stepCancelled ? (
                  <XCircle size={12} aria-hidden="true" />
                ) : (
                  index + 1
                )}
              </div>
              <span className={`queue-step-connector ${index === STEPS.length - 1 ? 'hidden' : ''} ${!isHalted && index < activeIndex ? 'filled' : ''}`} />
            </div>
            <span className="queue-step-label">
              {stepSkipped ? 'Skipped' : stepCancelled ? 'Cancelled' : step}
            </span>
          </div>
        )
      })}
    </div>
  )
}

export default QueueProgress
