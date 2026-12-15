import { useEffect, useState } from 'react';
import * as userApi from '../api/userApi';

export default function useUsersByRole(role, size = 500) {
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    (async () => {
      try {
        const res = await userApi.searchUsers({ role, page: 0, size });
        if (!cancelled) setUsers(res.data.data.content || []);
      } catch {
        if (!cancelled) setUsers([]);
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [role, size]);

  return { users, loading };
}
