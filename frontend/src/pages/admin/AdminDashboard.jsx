import Highlights, { Count } from '../../components/Highlights';
import { useEffect, useState, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import PageHeader from '../../components/admin/PageHeader';
import { KpiSkeleton, ErrorState } from '../../components/admin/States';
import Button from '../../components/Button';
import * as adminApi from '../../api/adminApi';
import * as placementAnalyticsApi from '../../api/placementAnalyticsApi';
import {
  IconStudents,
  IconTrainer,
  IconBatch,
  IconCourse,
  IconPlacement,
  IconRefresh,
} from '../../components/admin/icons';
import {
  ResponsiveContainer,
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

const PIE_COLORS = ['#cb3244', '#ad2033', '#da4557', '#64748b', '#efdee0'];

function Kpi({ icon: Icon, label, value }) {
  return (
    <div className="admin-kpi-card">
      <div>
        <div className="admin-kpi-label">{label}</div>
        <div className="admin-kpi-value">
          <Count value={value ?? 0} />
        </div>
      </div>
      <div className="admin-kpi-icon">
        <Icon width={20} height={20} />
      </div>
    </div>
  );
}

import monitorApi from '../../api/axiosInstance';
export function Monitor() {
  const [state, update] = useState(null);
  useEffect(() => {
    let live = true;
    const load = () =>
      Promise.all(
        ['/health', '/admin/service-counters'].map((path) =>
          monitorApi.get(path).then((r) => r.data.data),
        ),
      )
        .then(([health, counts]) => {
          if (live) update({ ...health, ...counts });
        })
        .catch(() => {
          if (live) update({ failed: true });
        });
    load();
    const id = setInterval(() => {
      if (!document.hidden) load();
    }, 60000);
    return () => {
      live = false;
      clearInterval(id);
    };
  }, []);
  return (
    <section className="panel stack">
      <h2>Service health</h2>
      {!state ? (
        <p className="softLoading">Checking services...</p>
      ) : state.failed ? (
        <p>Health data unavailable</p>
      ) : (
        <>
          <div className="row">
            <strong className="tone resource">API {state.app}</strong>
            <strong className={'tone ' + (state.mysql === 'UP' ? 'PRESENT' : 'ABSENT')}>
              Database {state.mysql}
            </strong>
            {state.release && <span>Backend release <code>{state.release}</code></span>}
            <span>{state.requests} requests</span>
            <span>{state.errors} server errors</span>
            <span>{state.slow} over 2 seconds</span>
          </div>
          <small>Current instance since startup. Refreshes every minute.</small>
        </>
      )}
    </section>
  );
}
export default function AdminDashboard() {
  const navigate = useNavigate();
  const [stats, setStats] = useState(null);
  const [statsLoading, setStatsLoading] = useState(true);
  const [statsError, setStatsError] = useState(null);

  const [placement, setPlacement] = useState(null);
  const [placementLoading, setPlacementLoading] = useState(true);
  const [placementError, setPlacementError] = useState(null);

  const loadStats = useCallback(async () => {
    setStatsLoading(true);
    setStatsError(null);
    try {
      const res = await adminApi.getDashboardStats();
      setStats(res.data.data);
    } catch (err) {
      setStatsError(err);
    } finally {
      setStatsLoading(false);
    }
  }, []);

  const loadPlacement = useCallback(async () => {
    setPlacementLoading(true);
    setPlacementError(null);
    try {
      const res = await placementAnalyticsApi.getPlacementAnalytics();
      setPlacement(res.data.data);
    } catch (err) {
      setPlacementError(err);
    } finally {
      setPlacementLoading(false);
    }
  }, []);

  useEffect(() => {
    loadStats();
    loadPlacement();
  }, [loadStats, loadPlacement]);

  const monthlyTrend = placement
    ? Object.entries(placement.monthlyPlacementTrend || {})
        .sort(([a], [b]) => (a > b ? 1 : -1))
        .map(([month, count]) => ({ month, selections: count }))
    : [];

  const departmentSplit = placement
    ? Object.entries(placement.departmentWisePlacement || {}).map(([name, value]) => ({
        name,
        value,
      }))
    : [];

  return (
    <div>
      <PageHeader
        title="Admin Dashboard"
        subtitle="Monitor institute activity, student progress, training, and placements."
        actions={
          <Button
            variant="outline"
            onClick={() => {
              loadStats();
              loadPlacement();
            }}
          >
            <IconRefresh width={15} height={15} /> Refresh
          </Button>
        }
      />

      <div className="flowActions">
        <Button variant="outline" onClick={() => navigate('/admin/work/system')}>
          System health
        </Button>
        <Button variant="outline" onClick={() => navigate('/admin/work/comparison')}>
          Compare batches
        </Button>
        <Button variant="outline" onClick={() => navigate('/admin/work/outcomes')}>
          Hiring outcomes
        </Button>
      </div>
      {stats && <Highlights role="ADMIN" stats={stats} />}
      {statsLoading ? (
        <KpiSkeleton count={6} />
      ) : statsError ? (
        <div className="admin-card admin-mb-16">
          <ErrorState error={statsError} onRetry={loadStats} />
        </div>
      ) : (
        <div className="admin-kpi-grid">
          <Kpi icon={IconStudents} label="Total Students" value={stats.totalStudents} />
          <Kpi icon={IconTrainer} label="Total Trainers" value={stats.totalTrainers} />
          <Kpi icon={IconTrainer} label="Total HR" value={stats.totalHr} />
          <Kpi icon={IconBatch} label="Active Batches" value={stats.activeBatches} />
          <Kpi icon={IconCourse} label="Total Courses" value={stats.totalCourses} />
          <Kpi
            icon={IconPlacement}
            label="Active Placement Drives"
            value={stats.activePlacementDrives}
          />
        </div>
      )}

      <div className="admin-grid-2">
        <div className="admin-card">
          <div className="admin-card-head">
            <span className="admin-card-title">Monthly Placement Trend</span>
          </div>
          <div className="admin-card-body">
            {placementLoading ? (
              <div className="admin-skel" style={{ height: 260 }} />
            ) : placementError ? (
              <ErrorState error={placementError} onRetry={loadPlacement} />
            ) : monthlyTrend.length === 0 ? (
              <p style={{ color: 'var(--color-text-muted)', fontSize: 13.5 }}>
                No placement selections recorded yet.
              </p>
            ) : (
              <ResponsiveContainer width="100%" height={260}>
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

        <div className="admin-card">
          <div className="admin-card-head">
            <span className="admin-card-title">Department-wise Placements</span>
          </div>
          <div className="admin-card-body">
            {placementLoading ? (
              <div className="admin-skel" style={{ height: 260 }} />
            ) : placementError ? (
              <ErrorState error={placementError} onRetry={loadPlacement} />
            ) : departmentSplit.length === 0 ? (
              <p style={{ color: 'var(--color-text-muted)', fontSize: 13.5 }}>
                No department placement data yet.
              </p>
            ) : (
              <ResponsiveContainer width="100%" height={260}>
                <PieChart>
                  <Pie
                    data={departmentSplit}
                    dataKey="value"
                    nameKey="name"
                    innerRadius={55}
                    outerRadius={90}
                  >
                    {departmentSplit.map((_, i) => (
                      <Cell key={i} fill={PIE_COLORS[i % PIE_COLORS.length]} />
                    ))}
                  </Pie>
                  <Tooltip />
                </PieChart>
              </ResponsiveContainer>
            )}
          </div>
        </div>
      </div>

      <div className="admin-card admin-mt-16">
        <div className="admin-card-head">
          <span className="admin-card-title">Quick Access</span>
        </div>
        <div className="admin-card-body" style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
          <Button variant="outline" onClick={() => navigate('/admin/students')}>
            Manage Students
          </Button>
          <Button variant="outline" onClick={() => navigate('/admin/trainers')}>
            Manage Trainers
          </Button>
          <Button variant="outline" onClick={() => navigate('/admin/batches')}>
            Manage Batches
          </Button>
          <Button variant="outline" onClick={() => navigate('/admin/notifications')}>
            Send Notification
          </Button>
          <Button variant="outline" onClick={() => navigate('/admin/reports')}>
            View Reports
          </Button>
        </div>
      </div>
    </div>
  );
}
