import { useSyncExternalStore } from 'react';

// Keep in sync with the `wide` variant in index.css
const query = window.matchMedia('(min-width: 900px)');

function subscribe(onChange: () => void): () => void {
  query.addEventListener('change', onChange);
  return () => query.removeEventListener('change', onChange);
}

export const useIsWide = (): boolean => useSyncExternalStore(subscribe, () => query.matches);
