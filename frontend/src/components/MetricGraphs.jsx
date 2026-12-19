import { Link } from 'react-router-dom';
import { ArrowUpRight } from 'lucide-react';

export function Ring({ value, total, label }) {
  const percent = total ? Math.min(100, (100 * value) / total) : 0;
  return (
    <div className="metricRing" style={{ '--amount': percent + '%' }}>
      <div>
        <strong>
          {value} / {total}
        </strong>
        <small>{label}</small>
      </div>
    </div>
  );
}

export default function MetricGraphs({ role, stats, batches }) {
  const trainer = role === 'TRAINER';
  const rows = trainer
    ? (batches || []).map((b) => [b.name, b.studentCount, b.id])
    : role === 'HR'
      ? [
          ['Applications received', stats.applicationsReceived],
          ['Candidates selected', stats.selected],
        ]
      : [
          ['On-campus openings', stats.campusOpenCount],
          ['Off-campus openings', stats.offCampusOpenCount],
        ];
  const max = Math.max(1, ...rows.map(([, v]) => Number(v) || 0));
  return (
    <section className="panel insight">
      {trainer && (
        <div className="batchRatio">
          <Ring
            value={stats.activeBatches ?? 0}
            total={stats.myBatches ?? 0}
            label="active batches"
          />
          <strong>{stats.totalStudents} students</strong>
        </div>
      )}
      <div className="chartBars">
        <h2>
          {trainer
            ? 'Students by batch'
            : role === 'HR'
              ? 'Applications and selections'
              : 'Open opportunities'}
        </h2>
        {trainer && (
          <small>
            {batches === null
              ? 'Batch data unavailable'
              : !batches
                ? 'Loading batches...'
                : !rows.length
                  ? 'No batches assigned yet.'
                  : 'Choose a batch to take attendance.'}
          </small>
        )}
        {rows.map(([name, value, id]) => {
          const bar = (
            <>
              <span>{name}</span>
              <strong>{value ?? 'Unavailable'}</strong>
              {id && <ArrowUpRight size={16} />}
              <i>
                <b style={{ width: (100 * (value || 0)) / max + '%' }} />
              </i>
            </>
          );
          return id ? (
            <Link
              key={id}
              className="metricBar"
              to={'/trainer/work/attendance?batch=' + encodeURIComponent(id)}
            >
              {bar}
            </Link>
          ) : (
            <div key={name} className="metricBar">
              {bar}
            </div>
          );
        })}
      </div>
    </section>
  );
}
