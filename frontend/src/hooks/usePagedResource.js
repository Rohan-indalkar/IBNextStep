import { useCallback, useEffect, useRef, useState } from 'react';

// Wraps any `search{X}(params)` API function that returns
// ApiResponse<PagedResponse<T>>. Handles loading/error/empty state and
// exposes refetch() so callers can reload after create/edit/delete without
// duplicating fetch logic on every admin page.
//
// fetchFn: (params) => Promise<axios response>
// params: plain object, re-fetches whenever its JSON representation changes
export default function usePagedResource(fetchFn, params) {
  const [state, setState] = useState({
    items: [],
    pageNumber: 0,
    pageSize: params.size || 10,
    totalElements: 0,
    totalPages: 0,
    loading: true,
    error: null,
  });
  const paramsKey = JSON.stringify(params);
  const fetchFnRef = useRef(fetchFn);
  fetchFnRef.current = fetchFn;
  const [reloadToken, setReloadToken] = useState(0);

  const load = useCallback(async () => {
    setState((prev) => ({ ...prev, loading: true, error: null }));
    try {
      const res = await fetchFnRef.current(JSON.parse(paramsKey));
      const paged = res.data.data;
      setState({
        items: paged.content || [],
        pageNumber: paged.pageNumber || 0,
        pageSize: paged.pageSize || params.size || 10,
        totalElements: paged.totalElements || 0,
        totalPages: paged.totalPages || 0,
        loading: false,
        error: null,
      });
    } catch (err) {
      setState((prev) => ({ ...prev, loading: false, error: err.message || 'Failed to load data.' }));
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [paramsKey]);

  useEffect(() => {
    load();
  }, [load, reloadToken]);

  const refetch = useCallback(() => setReloadToken((t) => t + 1), []);

  return { ...state, refetch };
}
