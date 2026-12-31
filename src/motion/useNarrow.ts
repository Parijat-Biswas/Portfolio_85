import { useSyncExternalStore } from 'react';

const query = window.matchMedia('(max-width: 820px), (max-aspect-ratio: 9/10)');
const subscribe = (fn: () => void) => {
  query.addEventListener('change', fn);
  return () => query.removeEventListener('change', fn);
};

export const useNarrow = () => useSyncExternalStore(subscribe, () => query.matches);
