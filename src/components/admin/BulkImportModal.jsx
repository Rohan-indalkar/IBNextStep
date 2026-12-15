import { useState } from 'react';
import Modal from './Modal';
import Button from '../Button';
import StatusBadge from './StatusBadge';

export default function BulkImportModal({ open, onClose, onImport, title = 'Bulk Import' }) {
  const [file, setFile] = useState(null);
  const [submitting, setSubmitting] = useState(false);
  const [result, setResult] = useState(null);
  const [error, setError] = useState('');

  function handleClose() {
    setFile(null);
    setResult(null);
    setError('');
    onClose();
  }

  async function handleSubmit() {
    if (!file) return;
    setSubmitting(true);
    setError('');
    try {
      const res = await onImport(file);
      setResult(res.data.data);
    } catch (err) {
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <Modal
      open={open}
      onClose={handleClose}
      title={title}
      footer={
        result ? (
          <Button variant="primary" onClick={handleClose}>
            Done
          </Button>
        ) : (
          <>
            <Button variant="ghost" onClick={handleClose} disabled={submitting}>
              Cancel
            </Button>
            <Button variant="primary" onClick={handleSubmit} disabled={!file || submitting}>
              {submitting ? 'Importing…' : 'Import'}
            </Button>
          </>
        )
      }
    >
      {result ? (
        <div>
          <div className="admin-info-row">
            <span className="admin-info-label">Total rows</span>
            <span className="admin-info-value">{result.totalRows}</span>
          </div>
          <div className="admin-info-row">
            <span className="admin-info-label">Succeeded</span>
            <span className="admin-info-value">
              <StatusBadge value="ACTIVE" tone="success" /> {result.successCount}
            </span>
          </div>
          <div className="admin-info-row">
            <span className="admin-info-label">Failed</span>
            <span className="admin-info-value">
              <StatusBadge value="INACTIVE" tone="danger" /> {result.failureCount}
            </span>
          </div>
          {result.errors?.length > 0 && (
            <div style={{ marginTop: 14, maxHeight: 200, overflowY: 'auto' }}>
              {result.errors.map((e, i) => (
                <div key={i} style={{ fontSize: 12.5, color: 'var(--color-danger)', padding: '4px 0' }}>
                  Row {e.rowNumber}: {e.reason}
                </div>
              ))}
            </div>
          )}
        </div>
      ) : (
        <div>
          {error && <p className="error-text" style={{ marginBottom: 12 }}>{error}</p>}
          <div className="field">
            <label htmlFor="bulk-file">CSV file</label>
            <input id="bulk-file" type="file" accept=".csv" onChange={(e) => setFile(e.target.files?.[0] || null)} />
          </div>
          <p className="hint-text">Rows that fail validation are skipped and reported individually — nothing is partially saved.</p>
        </div>
      )}
    </Modal>
  );
}
