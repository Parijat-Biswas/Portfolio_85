import gsap from 'gsap';
import { useLayoutEffect, useRef } from 'react';
import { still } from './mode';
import { scrollToSection } from './journey';

/** Connects a section to its timeline, and keeps keyboard focus and scroll in step. */
export function useTimeline(build: (root: Element) => unknown, index: number, rebuildOn?: unknown) {
  const ref = useRef<HTMLElement>(null);
  useLayoutEffect(() => {
    const root = ref.current;
    if (!root || still) return;
    const context = gsap.context(() => void build(root), root);
    // Tabbing to something that hasn't appeared yet scrolls to where it's visible.
    const onFocus = (e: FocusEvent) => {
      const phase = (e.target as Element).closest<HTMLElement>('[data-live-from]');
      if (!phase || phase.hasAttribute('data-live')) return;
      scrollToSection(index, Number(phase.dataset.focusAt ?? phase.dataset.liveFrom), false);
    };
    root.addEventListener('focusin', onFocus);
    return () => {
      root.removeEventListener('focusin', onFocus);
      context.revert();
    };
  }, [build, index, rebuildOn]);
  return ref;
}
