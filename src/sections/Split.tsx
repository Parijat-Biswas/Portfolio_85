import { jumpTo } from '../components/ProgressRail';
import { fields } from '../content/portfolio';
import { splitTimeline } from '../motion/chapterTimeline';
import { useTimeline } from '../motion/useTimeline';

const LINE = 'One root, three branches';

export function Split() {
  const ref = useTimeline(splitTimeline, 1);
  return (
    <section id="split" className="act act-split" ref={ref}>
      <div className="pin">
        <h2 data-words>
          {LINE.split(' ').map((word, i) => (
            <span key={i}><span data-word>{word}</span> </span>
          ))}
        </h2>
        <ul className="limbs" data-live-from="0.3" data-live-to="0.78" data-focus-at="0.55">
          {fields.map((f, i) => (
            <li key={f.id} data-limb>
              <a href={`#${f.id}`} onClick={jumpTo(2 + i, 0.2)}>
                <strong>{f.short}</strong>
                <span>{f.name}</span>
              </a>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
