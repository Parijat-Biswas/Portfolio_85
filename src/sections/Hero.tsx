import { useEffect, useState } from 'react';
import { jumpTo } from '../components/ProgressRail';
import { profile } from '../content/portfolio';
import { heroTimeline } from '../motion/chapterTimeline';
import { still } from '../motion/mode';
import { useTimeline } from '../motion/useTimeline';

const CODE = ['const seed = plant(curiosity);', "seed.branch(['ece', 'ai', 'cs']);", 'seed.grow().bloom();'];
const TOTAL = CODE.join('').length;

/** The code the tree grows out of. Decorative, so it's hidden from screen readers. */
function RootCode() {
  const [typed, setTyped] = useState(still ? TOTAL : 0);
  useEffect(() => {
    if (still) return;
    const timer = setInterval(() => {
      if (document.documentElement.dataset.stage !== 'ready') return;
      setTyped((n) => {
        if (n >= TOTAL) clearInterval(timer);
        return Math.min(TOTAL, n + 1);
      });
    }, 34);
    return () => clearInterval(timer);
  }, []);
  let left = typed;
  return (
    <pre className="root-code" data-code aria-hidden="true">
      {CODE.map((line) => {
        const shown = line.slice(0, Math.max(0, left));
        const writing = left > 0 && left <= line.length && typed < TOTAL;
        left -= line.length;
        return <code key={line} data-writing={writing || undefined}>{shown}</code>;
      })}
    </pre>
  );
}

export function Hero() {
  const ref = useTimeline(heroTimeline, 0);
  const [first, ...rest] = profile.name.split(' ');
  return (
    <section id="hero" className="act act-hero" ref={ref}>
      <div className="pin">
        <RootCode />
        <div className="hero-text" data-live-from="0" data-live-to="0.3">
          <h1 data-exit>
            {first} <span>{rest.join(' ')}</span>
          </h1>
          <p className="intro" data-exit data-empty={!profile.intro || undefined}>
            {profile.intro || 'Your one-line introduction goes here: what you do, and the role you want.'}
          </p>
          <div className="actions" data-exit>
            <a className="button" href="#ece" onClick={jumpTo(2, 0.86)}>View projects</a>
            {profile.resume && <a className="button button-quiet" href={profile.resume} download>Download resume</a>}
          </div>
        </div>
      </div>
    </section>
  );
}
