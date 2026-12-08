import { useCallback, useEffect, useState } from "react";

// Loads a list from the database on mount and whenever `deps` change.
// `load` returns a promise of an array, or of a page ({ items }).
export function useCollection(load, deps = []) {
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [nonce, setNonce] = useState(0);

  useEffect(() => {
    let alive = true;
    setLoading(true);
    Promise.resolve()
      .then(load)
      .then((result) => {
        if (!alive) return;
        setItems(Array.isArray(result) ? result : result?.items || []);
        setError(null);
      })
      .catch((err) => {
        if (alive) setError(err);
      })
      .finally(() => {
        if (alive) setLoading(false);
      });
    return () => {
      alive = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [...deps, nonce]);

  const refresh = useCallback(() => setNonce((n) => n + 1), []);

  return { items, loading, error, refresh };
}