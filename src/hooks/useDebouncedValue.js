import { useEffect, useState } from 'react';

// Debounces a fast-changing value (e.g. a search box) so we don't hit the
// backend on every keystroke. Used wherever §13 requires debounced,
// server-side search.
export default function useDebouncedValue(value, delayMs = 400) {
  const [debounced, setDebounced] = useState(value);

  useEffect(() => {
    const timer = setTimeout(() => setDebounced(value), delayMs);
    return () => clearTimeout(timer);
  }, [value, delayMs]);

  return debounced;
}
