import UserListPage from '../../components/admin/UserListPage';

export default function Trainers() {
  return (
    <UserListPage
      role="TRAINER"
      roleLabel="Trainer"
      addLabel="Add Trainer"
      title="Trainers"
      subtitle="Manage trainer accounts, specialization, and account status."
    />
  );
}
