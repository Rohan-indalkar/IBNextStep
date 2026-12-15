import { titleCase } from '../../utils/format';

// Maps real backend enum values to a visual tone. Unknown values still
// render (title-cased) instead of being silently dropped.
const TONE_MAP = {
  APPROVED: 'success',
  PLACED: 'success',
  VERIFIED: 'success',
  NEEDS_CHANGES: 'danger',
  REJECTED: 'danger',
  PENDING_REVIEW: 'warning',
  ACTIVE: 'success',
  INACTIVE: 'neutral',
  PUBLISHED: 'success',
  DRAFT: 'neutral',
  SCHEDULED: 'info',
  CLOSED: 'danger',
  PENDING: 'warning',
  COMPLETED: 'success',
  CANCELLED: 'danger',
  ADMIN: 'danger',
  HR: 'info',
  TRAINER: 'warning',
  STUDENT: 'success',
  TECHNICAL: 'info',
  SOFT_SKILL: 'warning',
};

export default function StatusBadge({ value, tone }) {
  if (value === undefined || value === null || value === '') {
    return <span className="admin-badge neutral">—</span>;
  }
  const resolvedTone = tone || TONE_MAP[value] || 'neutral';
  return <span className={`admin-badge ${resolvedTone}`}>{titleCase(value)}</span>;
}
