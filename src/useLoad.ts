import { useCallback, useEffect, useRef, useState } from "react";

/**
 * Loads data, and keeps reloading while `keepPolling` says it is still changing.
 * Answers that arrive after the page has moved on are dropped.
 */
export function useLoad<T>(load: () => Promise<T>, key: string, keepPolling?: (data: T) => boolean) {
  const [data, setData] = useState<T | null>(null);
  const [error, setError] = useState<Error | null>(null);
  const [round, setRound] = useState(0);
  const latest = useRef({ load, keepPolling });
  latest.current = { load, keepPolling };

  useEffect(() => {
    setData(null);
    setError(null);
  }, [key]);

  useEffect(() => {
    let active = true;
    let timer: ReturnType<typeof setTimeout>;
    const run = async () => {
      let again = false;
      try {
        const next = await latest.current.load();
        if (!active) return;
        setData(next);
        setError(null);
        again = latest.current.keepPolling?.(next) ?? false;
      } catch (caught) {
        if (!active) return;
        setError(caught as Error);
        again = latest.current.keepPolling !== undefined;
      }
      if (again) timer = setTimeout(run, 1500);
    };
    run();
    return () => {
      active = false;
      clearTimeout(timer);
    };
  }, [key, round]);

  const reload = useCallback(() => setRound((n) => n + 1), []);
  return { data, error, reload };
}
