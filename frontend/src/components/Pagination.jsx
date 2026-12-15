export default function Pagination({ pageNumber = 0, totalPages = 0, onPageChange }) {
  if (totalPages <= 1) return null;
  const pages = [];
  for (let i = 0; i < totalPages; i++) pages.push(i);

  return (
    <div style={{ display: 'flex', gap: 8, marginTop: 12, alignItems: 'center' }}>
      <button onClick={() => onPageChange && onPageChange(Math.max(0, pageNumber - 1))} disabled={pageNumber <= 0} style={{ padding: '6px 10px', borderRadius: 6 }}>&lt; Prev</button>
      {pages.map((p) => (
        <button key={p} onClick={() => onPageChange && onPageChange(p)} style={{ padding: '6px 10px', background: p === pageNumber ? 'var(--color-primary)' : 'transparent', color: p === pageNumber ? '#fff' : '#333', border: '1px solid #eee', borderRadius: 6 }}>{p + 1}</button>
      ))}
      <button onClick={() => onPageChange && onPageChange(Math.min(totalPages - 1, pageNumber + 1))} disabled={pageNumber >= totalPages - 1} style={{ padding: '6px 10px', borderRadius: 6 }}>Next &gt;</button>
    </div>
  );
}
