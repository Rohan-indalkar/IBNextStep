import { useCallback, useEffect, useState } from 'react';
import PageHeader from '../../components/admin/PageHeader';
import { KpiSkeleton, ErrorState, EmptyState } from '../../components/admin/States';
import Button from '../../components/Button';
import Toast from '../../components/Toast';
import * as reportApi from '../../api/reportApi';
import { downloadBlob } from '../../utils/format';
import { IconStudents, IconTrainer, IconBatch, IconCourse, IconPlacement, IconDownload, IconReports } from '../../components/admin/icons';

export default function Reports() {
  const [summary, setSummary] = useState(null);
  const [summaryLoading, setSummaryLoading] = useState(true);
  const [summaryError, setSummaryError] = useState(null);

  const [reports, setReports] = useState([]);
  const [reportsLoading, setReportsLoading] = useState(true);
  const [reportsError, setReportsError] = useState(null);

  const [exporting, setExporting] = useState(null);
  const [toast, setToast] = useState(null);

  const loadSummary = useCallback(async () => {
    setSummaryLoading(true);
    setSummaryError(null);
    try {
      const res = await reportApi.getReportsSummary();
      setSummary(res.data.data);
    } catch (err) {
      setSummaryError(err);
    } finally {
      setSummaryLoading(false);
    }
  }, []);

  const loadReports = useCallback(async () => {
    setReportsLoading(true);
    setReportsError(null);
    try {
      const res = await reportApi.listReports();
      setReports(res.data.data || []);
    } catch (err) {
      setReportsError(err);
    } finally {
      setReportsLoading(false);
    }
  }, []);

  useEffect(() => {
    loadSummary();
    loadReports();
  }, [loadSummary, loadReports]);

  async function handleExport(format) {
    setExporting(format);
    try {
      const res = format === 'excel' ? await reportApi.exportUsersExcel() : await reportApi.exportUsersPdf();
      downloadBlob(res.data, `ibnextstep-users-report.${format === 'excel' ? 'xlsx' : 'pdf'}`);
    } catch (err) {
      setToast({ type: 'error', message: err.message || 'Export failed.' });
    } finally {
      setExporting(null);
    }
  }

  return (
    <div>
      <PageHeader title="Reports" subtitle="Institute-wide summary and downloadable reports." />

      {summaryLoading ? (
        <KpiSkeleton count={6} />
      ) : summaryError ? (
        <div className="admin-card admin-mb-16">
          <ErrorState error={summaryError} onRetry={loadSummary} />
        </div>
      ) : (
        <div className="admin-kpi-grid">
          <div className="admin-kpi-card">
            <div>
              <div className="admin-kpi-label">Total Students</div>
              <div className="admin-kpi-value">{summary.totalStudents}</div>
            </div>
            <div className="admin-kpi-icon"><IconStudents width={20} height={20} /></div>
          </div>
          <div className="admin-kpi-card">
            <div>
              <div className="admin-kpi-label">Total Trainers</div>
              <div className="admin-kpi-value">{summary.totalTrainers}</div>
            </div>
            <div className="admin-kpi-icon"><IconTrainer width={20} height={20} /></div>
          </div>
          <div className="admin-kpi-card">
            <div>
              <div className="admin-kpi-label">Active Batches</div>
              <div className="admin-kpi-value">{summary.activeBatches}</div>
            </div>
            <div className="admin-kpi-icon"><IconBatch width={20} height={20} /></div>
          </div>
          <div className="admin-kpi-card">
            <div>
              <div className="admin-kpi-label">Total Courses</div>
              <div className="admin-kpi-value">{summary.totalCourses}</div>
            </div>
            <div className="admin-kpi-icon"><IconCourse width={20} height={20} /></div>
          </div>
          <div className="admin-kpi-card">
            <div>
              <div className="admin-kpi-label">Active Placement Drives</div>
              <div className="admin-kpi-value">{summary.activePlacementDrives}</div>
            </div>
            <div className="admin-kpi-icon"><IconPlacement width={20} height={20} /></div>
          </div>
        </div>
      )}

      <div className="admin-card admin-mb-16">
        <div className="admin-card-head">
          <span className="admin-card-title">Export Users Report</span>
        </div>
        <div className="admin-card-body" style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
          <Button variant="outline" onClick={() => handleExport('excel')} disabled={exporting === 'excel'}>
            <IconDownload width={15} height={15} /> {exporting === 'excel' ? 'Preparing…' : 'Export Excel'}
          </Button>
          <Button variant="outline" onClick={() => handleExport('pdf')} disabled={exporting === 'pdf'}>
            <IconDownload width={15} height={15} /> {exporting === 'pdf' ? 'Preparing…' : 'Export PDF'}
          </Button>
        </div>
      </div>

      <div className="admin-card">
        <div className="admin-card-head">
          <span className="admin-card-title">Available Reports</span>
        </div>
        {reportsLoading ? (
          <div className="admin-card-body">
            <div className="admin-skel" style={{ height: 160 }} />
          </div>
        ) : reportsError ? (
          <ErrorState error={reportsError} onRetry={loadReports} />
        ) : reports.length === 0 ? (
          <EmptyState title="No reports available" description="Reports will appear here once configured." icon={<IconReports width={22} height={22} />} />
        ) : (
          <div className="admin-card-body" style={{ display: 'grid', gap: 10 }}>
            {reports.map((r) => (
              <div key={r.id} className="admin-info-row">
                <span>
                  <div style={{ fontWeight: 700, fontSize: 13.5 }}>{r.name}</div>
                  <div style={{ fontSize: 12.5, color: 'var(--color-text-muted)' }}>{r.description}</div>
                </span>
                <span className="admin-badge neutral">{r.category}</span>
              </div>
            ))}
          </div>
        )}
      </div>

      <Toast toast={toast} onDismiss={() => setToast(null)} />
    </div>
  );
}
