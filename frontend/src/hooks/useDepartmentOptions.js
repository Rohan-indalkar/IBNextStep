import { useEffect, useState } from 'react';
import * as departmentApi from '../api/departmentApi';

export default function useDepartmentOptions() {
  const [departments, setDepartments] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const res = await departmentApi.searchDepartments({ page: 0, size: 200 });
        if (!cancelled) setDepartments(res.data.data.content || []);
      } catch {
        if (!cancelled) setDepartments([]);
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  return { departments, loading };
}
