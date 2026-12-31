/** True when the visitor's device asks for less motion. Read once at load. */
export const still =
  typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
