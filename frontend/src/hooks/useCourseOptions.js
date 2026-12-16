import { useEffect, useState } from 'react';
import * as courseApi from '../api/courseApi';

export default function useCourseOptions(enabled = true) {
  const [courses, setCourses] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!enabled) return;
    let cancelled = false;
    (async () => {
      try {
        const res = await courseApi.searchCourses({ page: 0, size: 200 });
        if (!cancelled) setCourses(res.data.data.content || []);
      } catch {
        if (!cancelled) setCourses([]);
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [enabled]);

  return { courses, loading };
}
