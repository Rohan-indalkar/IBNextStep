import UserListPage from '../../components/admin/UserListPage';

export default function Students() {
  return (
    <UserListPage
      role="STUDENT"
      roleLabel="Student"
      addLabel="Add Student"
      title="Students"
      subtitle="Manage student accounts, departments, and account status."
    />
  );
}
