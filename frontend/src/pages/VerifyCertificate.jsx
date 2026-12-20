import { Link, useSearchParams } from 'react-router-dom';
import { Badge, DataState } from '../components/Flow';
import { idFor, useData, when, words } from '../utils/workflow';

export default function VerifyCertificate() {
  const [params, set] = useSearchParams();
  const code = params.get('code')?.trim();
  const query = useData(code ? '/readiness/verify/' + idFor(code) : null);
  const result = query.data;
  return (
    <main className="publicTool stack">
      <Link to="/">← IBNextStep</Link>
      <section className="panel stack">
        <h1>Verify certificate</h1>
        <form
          className="stack"
          onSubmit={(e) => {
            e.preventDefault();
            set({ code: e.currentTarget.code.value.trim() });
          }}
        >
          <label>
            Certificate code
            <input key={code || ''} name="code" defaultValue={code || ''} required maxLength={64} />
          </label>
          <button className="primary">Verify certificate</button>
        </form>
        <DataState query={query}>
          {result && (
            <div className="flowCard">
              <Badge tone={result.status === 'VALID' ? 'good' : 'alert'}>{words(result.status)}</Badge>
              <h2>{result.recipient}</h2>
              <p>{result.program}</p>
              <p>Issued {when(result.issued_at || result.issuedAt)}</p>
            </div>
          )}
        </DataState>
      </section>
    </main>
  );
}
