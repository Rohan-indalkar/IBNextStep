import { useCallback, useEffect, useState } from 'react';
import PageHeader from '../../components/admin/PageHeader';
import { KpiSkeleton, ErrorState } from '../../components/admin/States';
import Button from '../../components/Button';
import Toast from '../../components/Toast';
import * as placementAnalyticsApi from '../../api/placementAnalyticsApi';
import { downloadBlob } from '../../utils/format';
import { IconStudents, IconPlacement, IconDownload, IconRefresh } from '../../components/admin/icons';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
  PieChart,
  Pie,
  Cell,
  LineChart,
  Line,
} from 'recharts';

const PIE_COLORS = ['#cb3244', '#10b981', '#efdee0'];

function objToChartData(map) {
  return Object.entries(map || {}).map(([name, value]) => ({ name, value }));
}

export default function PlacementAnalytics() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [exporting, setExporting] = useState(null);
  const [toast, setToast] = useState(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await placementAnalyticsApi.getPlacementAnalytics();
      setData(res.data.data);
    } catch (err) {
      setError(err);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  async function handleExport(format) {
    setExporting(format);
    try {
      const res =
        format === 'excel'
          ? await placementAnalyticsApi.exportPlacementAnalyticsExcel()
          : await placementAnalyticsApi.exportPlacementAnalyticsPdf();
      downloadBlob(res.data, `placement-analytics.${format === 'excel' ? 'xlsx' : 'pdf'}`);
    } catch (err) {
      setToast({ type: 'error', message: err.message || 'Export failed.' });
    } finally {
      setExporting(null);
    }
  }

  const statusSplit = data
    ? [
        { name: 'Placed', value: data.placedStudents },
        { name: 'Unplaced', value: data.unplacedStudents },
      ]
    : [];

  const monthlyTrend = data
    ? Object.entries(data.monthlyPlacementTrend || {})
        .sort(([a], [b]) => (a > b ? 1 : -1))
        .map(([month, count]) => ({ month, selections: count }))
    : [];

  const departmentData = data ? objToChartData(data.departmentWisePlacement) : [];
  const companyData = data
    ? objToChartData(data.companyWisePlacement)
        .sort((a, b) => b.value - a.value)
        .slice(0, 8)
    : [];

  return (
    <div>
      <PageHeader
        title="Placement Analytics"
        subtitle="Read-only institute-wide placement overview. Drive and application management belongs to HR."
        actions={
          <>
            <Button variant="outline" onClick={load}>
              <IconRefresh width={15} height={15} /> Refresh
            </Button>
            <Button
              variant="outline"
              onClick={() => handleExport('excel')}
              disabled={exporting === 'excel'}
            >
              <IconDownload width={15} height={15} /> Excel
            </Button>
            <Button variant="outline" onClick={() => handleExport('pdf')} disabled={exporting === 'pdf'}>
              <IconDownload width={15} height={15} /> PDF
            </Button>
          </>
        }
      />

      {loading ? (
        <KpiSkeleton count={6} />
      ) : error ? (
        <div className="admin-card admin-mb-16">
          <ErrorState error={error} onRetry={load} />
        </div>
      ) : (
        <div className="admin-kpi-grid">
          <div className="admin-kpi-card">
            <div>
              <div className="admin-kpi-label">Total Students</div>
              <div className="admin-kpi-value">{data.totalStudents}</div>
            </div>
            <div className="admin-kpi-icon">
              <IconStudents width={20} height={20} />
            </div>
          </div>
          <div className="admin-kpi-card">
            <div>
              <div className="admin-kpi-label">Placed</div>
              <div className="admin-kpi-value">{data.placedStudents}</div>
            </div>
            <div className="admin-kpi-icon">
              <IconPlacement width={20} height={20} />
            </div>
          </div>
          <div className="admin-kpi-card">
            <div>
              <div className="admin-kpi-label">Placement %</div>
              <div className="admin-kpi-value">{data.placementPercentage?.toFixed(1)}%</div>
            </div>
            <div className="admin-kpi-icon">
              <IconPlacement width={20} height={20} />
            </div>
          </div>
          <div className="admin-kpi-card">
            <div>
              <div className="admin-kpi-label">Active Companies</div>
              <div className="admin-kpi-value">{data.activeCompanies}</div>
            </div>
            <div className="admin-kpi-icon">
              <IconPlacement width={20} height={20} />
            </div>
          </div>
          <div className="admin-kpi-card">
            <div>
              <div className="admin-kpi-label">Selections</div>
              <div className="admin-kpi-value">{data.selections}</div>
            </div>
            <div className="admin-kpi-icon">
              <IconPlacement width={20} height={20} />
            </div>
          </div>
          <div className="admin-kpi-card">
            <div>
              <div className="admin-kpi-label">Highest Package (LPA)</div>
              <div className="admin-kpi-value">{data.highestPackageLpa ?? '—'}</div>
            </div>
            <div className="admin-kpi-icon">
              <IconPlacement width={20} height={20} />
            </div>
          </div>
        </div>
      )}

      {!loading && !error && (
        <>
          <div className="admin-grid-2">
            <div className="admin-card">
              <div className="admin-card-head">
                <span className="admin-card-title">Placement Status</span>
              </div>
              <div className="admin-card-body">
                {statusSplit.every((s) => s.value === 0) ? (
                  <p style={{ fontSize: 13.5, color: 'var(--color-text-muted)' }}>
                    No student placement data yet.
                  </p>
                ) : (
                  <ResponsiveContainer width="100%" height={240}>
                    <PieChart>
                      <Pie
                        data={statusSplit}
                        dataKey="value"
                        nameKey="name"
                        innerRadius={55}
                        outerRadius={90}
                      >
                        {statusSplit.map((_, i) => (
                          <Cell key={i} fill={PIE_COLORS[i % PIE_COLORS.length]} />
                        ))}
                      </Pie>
                      <Tooltip />
                    </PieChart>
                  </ResponsiveContainer>
                )}
              </div>
            </div>

            <div className="admin-card">
              <div className="admin-card-head">
                <span className="admin-card-title">Monthly Placement Trend</span>
              </div>
              <div className="admin-card-body">
                {monthlyTrend.length === 0 ? (
                  <p style={{ fontSize: 13.5, color: 'var(--color-text-muted)' }}>
                    No selections recorded yet.
                  </p>
                ) : (
                  <ResponsiveContainer width="100%" height={240}>
                    <LineChart data={monthlyTrend}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#eee" />
                      <XAxis dataKey="month" tick={{ fontSize: 12 }} />
                      <YAxis allowDecimals={false} tick={{ fontSize: 12 }} />
                      <Tooltip />
                      <Line
                        type="monotone"
                        dataKey="selections"
                        stroke="#cb3244"
                        strokeWidth={2.5}
                        dot={{ r: 3 }}
                      />
                    </LineChart>
                  </ResponsiveContainer>
                )}
              </div>
            </div>
          </div>

          <div className="admin-grid-2 admin-mt-16">
            <div className="admin-card">
              <div className="admin-card-head">
                <span className="admin-card-title">Department-wise Placed Students</span>
              </div>
              <div className="admin-card-body">
                {departmentData.length === 0 ? (
                  <p style={{ fontSize: 13.5, color: 'var(--color-text-muted)' }}>
                    No department data yet.
                  </p>
                ) : (
                  <ResponsiveContainer width="100%" height={260}>
                    <BarChart data={departmentData}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#eee" />
                      <XAxis dataKey="name" tick={{ fontSize: 11 }} />
                      <YAxis allowDecimals={false} tick={{ fontSize: 12 }} />
                      <Tooltip />
                      <Bar dataKey="value" fill="#cb3244" radius={[6, 6, 0, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                )}
              </div>
            </div>

            <div className="admin-card">
              <div className="admin-card-head">
                <span className="admin-card-title">Top Companies by Selections</span>
              </div>
              <div className="admin-card-body">
                {companyData.length === 0 ? (
                  <p style={{ fontSize: 13.5, color: 'var(--color-text-muted)' }}>
                    No company data yet.
                  </p>
                ) : (
                  <ResponsiveContainer width="100%" height={260}>
                    <BarChart data={companyData} layout="vertical" margin={{ left: 24 }}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#eee" />
                      <XAxis type="number" allowDecimals={false} tick={{ fontSize: 12 }} />
                      <YAxis type="category" dataKey="name" tick={{ fontSize: 11 }} width={110} />
                      <Tooltip />
                      <Bar dataKey="value" fill="#0f172a" radius={[0, 6, 6, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                )}
              </div>
            </div>
          </div>
        </>
      )}

      <Toast toast={toast} onDismiss={() => setToast(null)} />
    </div>
  );
}
