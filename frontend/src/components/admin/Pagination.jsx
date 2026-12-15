import { IconChevronLeft } from './icons';

export default function Pagination({ pageNumber, totalPages, totalElements, pageSize, onPageChange }) {
  if (totalElements === 0) return null;

  const start = pageNumber * pageSize + 1;
  const end = Math.min(totalElements, (pageNumber + 1) * pageSize);

  const pages = [];
  const maxButtons = 5;
  let from = Math.max(0, pageNumber - Math.floor(maxButtons / 2));
  let to = Math.min(totalPages - 1, from + maxButtons - 1);
  from = Math.max(0, to - maxButtons + 1);
  for (let i = from; i <= to; i++) pages.push(i);

  return (
    <div className="admin-pagination">
      <span className="admin-pagination-info">
        Showing {start}–{end} of {totalElements}
      </span>
      <div className="admin-pagination-controls">
        <button
          className="admin-page-btn"
          disabled={pageNumber === 0}
          onClick={() => onPageChange(pageNumber - 1)}
          aria-label="Previous page"
        >
          <IconChevronLeft width={14} height={14} />
        </button>
        {from > 0 && <span className="admin-pagination-info">…</span>}
        {pages.map((p) => (
          <button
            key={p}
            className={`admin-page-btn${p === pageNumber ? ' is-active' : ''}`}
            onClick={() => onPageChange(p)}
          >
            {p + 1}
          </button>
        ))}
        {to < totalPages - 1 && <span className="admin-pagination-info">…</span>}
        <button
          className="admin-page-btn"
          disabled={pageNumber >= totalPages - 1}
          onClick={() => onPageChange(pageNumber + 1)}
          aria-label="Next page"
        >
          <IconChevronLeft width={14} height={14} style={{ transform: 'rotate(180deg)' }} />
        </button>
      </div>
    </div>
  );
}
