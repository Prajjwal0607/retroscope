import { get, set } from 'idb-keyval';
import { useEffect, useRef, useState } from 'react';
import { SAVE_DEBOUNCE_MS } from '../config';

export interface PersistentMeta {
  ready: boolean;
  saveError: string | null;
}

/** Format storage errors, giving a clear message on QuotaExceededError. */
function formatSaveError(err: unknown): string {
  if (err instanceof DOMException && err.name === 'QuotaExceededError') {
    return 'Storage quota exceeded. Remove large files or free browser space to save changes.';
  }
  if (err instanceof Error && err.name === 'QuotaExceededError') {
    return 'Storage quota exceeded. Remove large files or free browser space to save changes.';
  }
  return 'Failed to save data to browser storage.';
}

/** Persist React state in IndexedDB via idb-keyval with debounced writes. */
export function usePersistentState<T>(
  key: string,
  initialValue: T,
): [T, React.Dispatch<React.SetStateAction<T>>, PersistentMeta] {
  const [value, setValue] = useState<T>(initialValue);
  const [ready, setReady] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);
  const loadedRef = useRef(false);

  useEffect(() => {
    let cancelled = false;
    if (typeof indexedDB === 'undefined') {
      loadedRef.current = true;
      setReady(true);
      return;
    }
    get<T>(key)
      .then((stored) => {
        if (!cancelled && stored !== undefined) {
          setValue(stored);
        }
      })
      .catch(() => {
        if (!cancelled) {
          setSaveError('Failed to load saved data from browser storage.');
        }
      })
      .finally(() => {
        if (!cancelled) {
          loadedRef.current = true;
          setReady(true);
        }
      });
    return () => {
      cancelled = true;
    };
  }, [key]);

  useEffect(() => {
    if (!loadedRef.current || typeof indexedDB === 'undefined') return;
    const timer = window.setTimeout(() => {
      set(key, value)
        .then(() => setSaveError(null))
        .catch((err: unknown) => setSaveError(formatSaveError(err)));
    }, SAVE_DEBOUNCE_MS);

    return () => window.clearTimeout(timer);
  }, [key, value]);

  return [value, setValue, { ready, saveError }];
}
