import { Routes, Route, Navigate } from 'react-router-dom';
import PublicRoute from '../components/PublicRoute';
import ProtectedRoute from '../components/ProtectedRoute';
import RoleBasedRoute from '../components/RoleBasedRoute';

import Home from '../pages/Home';
import Login from '../pages/Login';
import AccessDenied from '../pages/AccessDenied';

const Students = lazy(() => import('../pages/admin/Students'));
const Trainers = lazy(() => import('../pages/admin/Trainers'));
const HrUsers = lazy(() => import('../pages/admin/HrUsers'));
const UserDetails = lazy(() => import('../pages/admin/UserDetails'));
const Departments = lazy(() => import('../pages/admin/Departments'));
const Batches = lazy(() => import('../pages/admin/Batches'));
const BatchDetails = lazy(() => import('../pages/admin/BatchDetails'));
const Courses = lazy(() => import('../pages/admin/Courses'));
const EvaluationRubrics = lazy(() => import('../pages/admin/EvaluationRubrics'));

const Notifications = lazy(() => import('../pages/admin/Notifications'));
const Reports = lazy(() => import('../pages/admin/Reports'));
const AuditLogs = lazy(() => import('../pages/admin/AuditLogs'));
const Profile = lazy(() => import('../pages/admin/Profile'));
const Settings = lazy(() => import('../pages/admin/Settings'));

import { lazy, Suspense } from 'react';
import DashboardShell from '../layouts/DashboardShell';
import { Loading } from '../components/Loading';
const Module = lazy(() => import('../pages/Work'));
const PublicHealth = lazy(() => import('../pages/Work').then((m) => ({ default: m.PublicHealth })));
const VerifyCertificate = lazy(() => import('../pages/VerifyCertificate'));
import Overview from '../pages/Overview';
import PushSettings from '../components/PushSettings';
import { useAuth } from '../context/session';
const Dashboard = lazy(() => import('../pages/admin/AdminDashboard'));
const Analytics = lazy(() => import('../pages/admin/PlacementAnalytics'));

export default function AppRoutes() {
  const { role } = useAuth();
  return (
    <Suspense fallback={<Loading />}>
      <Routes>
        <Route
          path="/"
          element={
            <PublicRoute>
              <Home />
            </PublicRoute>
          }
        />
        <Route
          path="/login"
          element={
            <PublicRoute>
              <Login />
            </PublicRoute>
          }
        />
        <Route path="/verify" element={<VerifyCertificate />} />
        <Route path="/health" element={<PublicHealth />} />
        <Route
          path="/inbox"
          element={
            <Navigate to={role ? '/' + role.toLowerCase() + '/work/notifications' : '/login'} replace />
          }
        />
        <Route path="/access-denied" element={<AccessDenied />} />
        {['ADMIN', 'TRAINER', 'STUDENT', 'HR'].map((r) => (
          <Route
            key={r}
            path={'/' + r.toLowerCase()}
            element={
              <ProtectedRoute>
                <RoleBasedRoute allow={[r]}>
                  <DashboardShell />
                </RoleBasedRoute>
              </ProtectedRoute>
            }
          >
            <Route index element={<Navigate to="dashboard" replace />} />
            <Route path="dashboard" element={r === 'ADMIN' ? <Dashboard /> : <Overview />} />
            <Route path="profile" element={<Profile />} />
            <Route
              path="settings"
              element={
                <div className="stack">
                  <Settings />
                  <PushSettings />
                </div>
              }
            />
            <Route path="work/:group" element={<Module />} />
            {r === 'ADMIN' && (
              <>
                <Route path="students" element={<Students />} />
                <Route path="trainers" element={<Trainers />} />
                <Route path="hr-users" element={<HrUsers />} />
                <Route path="users/:id" element={<UserDetails />} />
                <Route path="departments" element={<Departments />} />
                <Route path="batches" element={<Batches />} />
                <Route path="batches/:id" element={<BatchDetails />} />
                <Route path="courses" element={<Courses />} />
                <Route path="evaluation-rubrics" element={<EvaluationRubrics />} />
                <Route path="placement-analytics" element={<Analytics />} />
                <Route path="notifications" element={<Notifications />} />
                <Route path="reports" element={<Reports />} />
                <Route path="audit-logs" element={<AuditLogs />} />
              </>
            )}
            {r !== 'ADMIN' &&
              ['assignments', 'attendance', 'assessments', 'quizzes', 'study-materials'].map((group) => (
                <Route
                  key={group}
                  path={group + '/*'}
                  element={<Navigate to={'/' + r.toLowerCase() + '/work/' + group} replace />}
                />
              ))}
          </Route>
        ))}
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </Suspense>
  );
}
