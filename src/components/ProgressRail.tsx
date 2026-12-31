import { useEffect, useState, type MouseEvent } from 'react';
import { fields } from '../content/portfolio';
import { readJourney, scrollToSection } from '../motion/journey';
import { still } from '../motion/mode';

/** Where in each section its content is on screen. */
const STOPS = [
  { id: 'hero', label: 'Home', index: 0, at: 0 },
  ...fields.map((f, i) => ({ id: f.id, label: f.short, index: 2 + i, at: 0.2 })),
  { id: 'contact', label: 'Contact', index: 5, at: 1 },
];

export const jumpTo = (index: number, at: number) => (e: MouseEvent<HTMLAnchorElement>) => {
  if (still) return; // The plain link already does the right thing.
  e.preventDefault();
  scrollToSection(index, at);
};

export function ProgressRail() {
  const [current, setCurrent] = useState(0);
  useEffect(() => {
    let queued = 0;
    const read = () => {
      queued = 0;
      const u = readJourney();
      setCurrent(u < 2 ? 0 : u >= 5.2 || (still && u >= 5) ? 4 : Math.min(3, Math.floor(u) - 1));
    };
    const onScroll = () => (queued ||= requestAnimationFrame(read));
    read();
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll);
    return () => {
      cancelAnimationFrame(queued);
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onScroll);
    };
  }, []);

  return (
    <nav className="rail" aria-label="Sections">
      <ol>
        {STOPS.map((s, i) => (
          <li key={s.id}>
            <a href={`#${s.id}`} aria-current={current === i ? 'true' : undefined} onClick={jumpTo(s.index, s.at)}>
              <span className="rail-tick" aria-hidden="true" />
              <span className="rail-label">{s.label}</span>
            </a>
          </li>
        ))}
      </ol>
    </nav>
  );
}
