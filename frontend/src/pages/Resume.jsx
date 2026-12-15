import { useState, useEffect, useContext } from 'react';
import api from '../api/axiosInstance';
import { ToastContext } from '../context/alerts';
import StatusBadge from '../components/admin/StatusBadge';
import Records from '../components/Records';
import { Loading } from '../components/Loading';
export default function Resume() {
  const [doc, set] = useState(null),
    [busy, wait] = useState(true),
    [error, fail] = useState(''),
    [percent, progress] = useState(0);
  const { show } = useContext(ToastContext);
  useEffect(() => {
    const c = new AbortController();
    api
      .get('/student/resume', { quiet404: true, signal: c.signal })
      .then((r) => set(r.data.data))
      .catch((e) => {
        if (!c.signal.aborted && e.response?.status !== 404) fail(e.message);
      })
      .finally(() => {
        if (!c.signal.aborted) wait(false);
      });
    return () => c.abort();
  }, []);
  async function upload(e) {
    e.preventDefault();
    const form = e.currentTarget;
    wait(true);
    fail('');
    try {
      const r = await api.post('/student/resume', new FormData(form), {
        onUploadProgress: (e) => progress(Math.round(100 * (e.progress || 0))),
      });
      set(r.data.data);
      show('Resume uploaded');
      form.reset();
    } catch (e) {
      fail(e.message);
    } finally {
      wait(false);
      progress(0);
    }
  }
  const versions = [...(doc?.versions || [])].sort((a, b) => b.versionNumber - a.versionNumber),
    latest = versions[0],
    ai = latest?.aiAnalysis;
  return (
    <div className="stack">
      <h1>My resume</h1>
      <form className="panel stack" onSubmit={upload}>
        <h2>{doc ? 'Upload a revision' : 'Upload your resume'}</h2>
        <p>Choose a text-based PDF so your trainer can request an AI review.</p>
        <div className="row">
          <input
            name="file"
            required
            type="file"
            accept=".pdf,application/pdf"
            aria-label="Resume PDF"
          />
          <button className="primary" disabled={busy} aria-busy={busy}>
            Upload PDF
          </button>
        </div>
        {percent > 0 && <progress value={percent} max="100" />}
        {error && <p className="error-text">{error}</p>}
      </form>
      {busy ? (
        <Loading />
      ) : latest ? (
        <>
          <section className="panel stack">
            <div className="row">
              <h2>{latest.fileName}</h2>
              <StatusBadge value={doc.currentStatus} />
            </div>
            <p>{latest.suggestions || 'Your trainer has not added feedback yet.'}</p>
            {latest.score != null && <strong>Trainer score · {latest.score}/100</strong>}
          </section>
          <section className="panel stack">
            <h2>AI review</h2>
            {ai ? (
              <Records data={ai} />
            ) : (
              <p>Analysis will appear here when your trainer completes an AI review.</p>
            )}
          </section>
          {versions.length > 1 && (
            <section className="panel">
              <h2>Version history</h2>
              <Records data={versions} />
            </section>
          )}
        </>
      ) : (
        !error && <p className="empty">No resume uploaded yet.</p>
      )}
    </div>
  );
}
