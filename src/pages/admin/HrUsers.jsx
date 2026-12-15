import UserListPage from '../../components/admin/UserListPage';

export default function HrUsers() {
  return (
    <UserListPage
      role="HR"
      roleLabel="HR User"
      addLabel="Add HR User"
      title="HR Users"
      subtitle="Manage HR / placement officer accounts and account status."
    />
  );
}
