import { useState, useEffect } from 'react';

// FileUpload displays selected files and shows per-file progress if
// `overallPercent` is provided. The per-file percent is estimated by
// distributing the overall progress across files weighted by size.
export default function FileUpload({ onFilesChange, multiple = true, overallPercent = null }) {
  const [files, setFiles] = useState([]);

  useEffect(() => {
    onFilesChange?.(files);
  }, [files, onFilesChange]);

  function handleChange(e) {
    const list = Array.from(e.target.files || []);
    setFiles(list);
  }

  function perFilePercent(idx) {
    if (overallPercent == null || files.length === 0) return null;
    const total = files.reduce((s, f) => s + (f.size || 0), 0) || 1;
    const upto = files.slice(0, idx).reduce((s, f) => s + (f.size || 0), 0);
    const fileSize = files[idx].size || 0;
    // approximate: how much of overallPercent maps into this file's bytes
    const loadedBytes = (overallPercent / 100) * total;
    const before = Math.max(0, Math.min(fileSize, loadedBytes - upto));
    const percent = fileSize === 0 ? 100 : (before / fileSize) * 100;
    return Math.max(0, Math.min(100, percent));
  }

  return (
    <div>
      <input type="file" multiple={multiple} onChange={handleChange} />
      {files.length > 0 && (
        <div style={{ marginTop: 8 }}>
          {files.map((f, i) => (
            <div key={i} style={{ fontSize: 13, marginBottom: 6 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                <div>{f.name}</div>
                <div style={{ color: '#666', fontSize: 12 }}>{(f.size / 1024).toFixed(1)} KB</div>
              </div>
              {overallPercent != null && (
                <div
                  style={{
                    height: 6,
                    background: '#eee',
                    borderRadius: 6,
                    overflow: 'hidden',
                    marginTop: 6,
                  }}
                >
                  <div
                    style={{
                      width: `${perFilePercent(i)}%`,
                      height: '100%',
                      background: 'var(--color-primary)',
                    }}
                  />
                </div>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
