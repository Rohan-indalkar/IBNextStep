import DashboardShell from './DashboardShell';

export default function StudentLayout({ children }) {
  return <DashboardShell roleLabel="Student">{children}</DashboardShell>;
}
