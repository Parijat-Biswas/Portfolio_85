import { ProjectSlot } from '../components/ProjectSlot';
import { SkillBranch } from '../components/SkillBranch';
import { WaveText } from '../components/WaveText';
import { PROJECT_SLOTS, type Field } from '../content/portfolio';
import { chapterTimeline } from '../motion/chapterTimeline';
import { useNarrow } from '../motion/useNarrow';
import { useTimeline } from '../motion/useTimeline';

export function FieldChapter({ field, index }: { field: Field; index: number }) {
  const narrow = useNarrow();
  const ref = useTimeline(chapterTimeline, index, narrow);
  return (
    <section id={field.id} className="act act-chapter" ref={ref} aria-labelledby={`${field.id}-title`}>
      <div className="pin">
        <div className="phase phase-title" data-title>
          <h2 id={`${field.id}-title`}><WaveText text={field.short} /></h2>
          <p data-title-note>{field.name}</p>
        </div>
        <div className="phase phase-skills" data-skills data-live-from="0.36" data-live-to="0.63">
          <h3 data-skills-title><WaveText text={`${field.short} skills`} /></h3>
          <SkillBranch skills={field.skills} field={field.short} />
        </div>
        <div className="phase phase-projects" data-projects data-live-from="0.7" data-live-to="0.95" data-focus-at="0.86">
          <h3 data-projects-title><WaveText text={`${field.short} projects`} /></h3>
          <ul className="slots">
            {Array.from({ length: PROJECT_SLOTS }, (_, i) => (
              <ProjectSlot key={i} project={field.projects[i]} large={i === 0} />
            ))}
          </ul>
        </div>
      </div>
    </section>
  );
}
