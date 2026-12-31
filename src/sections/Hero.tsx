import { jumpTo } from '../components/ProgressRail';
import { profile } from '../content/portfolio';
import { heroTimeline } from '../motion/chapterTimeline';
import { useTimeline } from '../motion/useTimeline';

export function Hero() {
  const ref = useTimeline(heroTimeline, 0);
  const [first, ...rest] = profile.name.split(' ');
  return (
    <section id="hero" className="act act-hero" ref={ref}>
      <div className="pin">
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
