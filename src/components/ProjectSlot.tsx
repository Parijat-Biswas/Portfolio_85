import type { PointerEvent } from 'react';
import type { Project } from '../content/portfolio';
import { still } from '../motion/mode';

function tilt(e: PointerEvent<HTMLElement>) {
  if (still || e.pointerType === 'touch') return;
  const box = e.currentTarget.getBoundingClientRect();
  const x = (e.clientX - box.left) / box.width;
  const y = (e.clientY - box.top) / box.height;
  const style = e.currentTarget.style;
  style.setProperty('--tilt-x', `${(0.5 - y) * 5}deg`);
  style.setProperty('--tilt-y', `${(x - 0.5) * 6}deg`);
  style.setProperty('--light-x', `${x * 100}%`);
  style.setProperty('--light-y', `${y * 100}%`);
}

function settle(e: PointerEvent<HTMLElement>) {
  e.currentTarget.style.removeProperty('--tilt-x');
  e.currentTarget.style.removeProperty('--tilt-y');
}

export function ProjectSlot({ project, large }: { project?: Project; large: boolean }) {
  return (
    <li data-project className={large ? 'slot-wrap slot-wrap-large' : 'slot-wrap'}>
      <article className="slot" data-empty={!project || undefined} onPointerMove={tilt} onPointerLeave={settle}>
        <div className="slot-media">
          {project?.image && <img src={project.image} alt={project.imageAlt ?? ''} loading="lazy" decoding="async" />}
        </div>
        <div className="slot-text">
          <h4>{project ? project.title : 'In progress'}</h4>
          <p>{project ? project.summary : large ? 'This project is being built. Its story, stack and links will go here.' : 'Reserved for an upcoming project.'}</p>
          {project?.stack && project.stack.length > 0 && <p className="slot-stack">{project.stack.join(', ')}</p>}
          {(project?.liveUrl || project?.codeUrl) && (
            <p className="slot-links">
              {project.liveUrl && <a href={project.liveUrl} target="_blank" rel="noreferrer">Open project<span className="sr-only">: {project.title}</span></a>}
              {project.codeUrl && <a href={project.codeUrl} target="_blank" rel="noreferrer">View code<span className="sr-only">: {project.title}</span></a>}
            </p>
          )}
        </div>
      </article>
    </li>
  );
}
