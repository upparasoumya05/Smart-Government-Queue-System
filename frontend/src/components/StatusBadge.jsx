import {
  BellRing,
  CheckCircle2,
  Clock,
  PlayCircle,
  PowerOff,
  ShieldCheck,
  SkipForward,
  XCircle
} from 'lucide-react'
import { normalizeStatusLabel } from './statusUtils'

const STATUS_MAP = {
  Waiting: { className: 'status-waiting', icon: Clock, label: 'Waiting' },
  Called: { className: 'status-called', icon: BellRing, label: 'Called' },
  'In Progress': { className: 'status-progress', icon: PlayCircle, label: 'In Progress' },
  Completed: { className: 'status-completed', icon: CheckCircle2, label: 'Completed' },
  Skipped: { className: 'status-skipped', icon: SkipForward, label: 'Skipped' },
  Cancelled: { className: 'status-cancelled', icon: XCircle, label: 'Cancelled' },
  Active: { className: 'status-active', icon: ShieldCheck, label: 'Active' },
  Inactive: { className: 'status-inactive', icon: PowerOff, label: 'Inactive' }
}

function StatusBadge({ status = 'Waiting' }) {
  const normalized = normalizeStatusLabel(status)
  const config = STATUS_MAP[normalized] || STATUS_MAP.Waiting
  const Icon = config.icon

  return (
    <span className={`status-badge ${config.className}`}>
      <Icon size={13} aria-hidden="true" />
      {config.label || normalized}
    </span>
  )
}

export default StatusBadge
