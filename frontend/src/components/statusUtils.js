const CANONICAL_STATUS_KEYS = {
  waiting: 'Waiting',
  called: 'Called',
  in_progress: 'In Progress',
  inprogress: 'In Progress',
  'in progress': 'In Progress',
  completed: 'Completed',
  skipped: 'Skipped',
  cancelled: 'Cancelled',
  canceled: 'Cancelled',
  active: 'Active',
  inactive: 'Inactive'
}

export function normalizeStatusLabel(status = 'Waiting') {
  const raw = String(status || 'Waiting').trim()
  const key = raw.toLowerCase().replace(/-/g, '_')
  return CANONICAL_STATUS_KEYS[key] || raw
}
