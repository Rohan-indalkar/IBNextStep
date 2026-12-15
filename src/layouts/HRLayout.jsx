import DashboardShell from './DashboardShell';

export default function HRLayout({ children }) {
  return <DashboardShell roleLabel="HR">{children}</DashboardShell>;
}
