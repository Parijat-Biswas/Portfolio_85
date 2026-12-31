import { useState } from 'react';
import { EMPTY_SKILL_SLOTS } from '../content/portfolio';
import { useNarrow } from '../motion/useNarrow';

const WIDE = { w: 620, h: 500 };
const NARROW = { w: 340, h: 330 };

function layout(count: number, narrow: boolean) {
  const { w, h } = narrow ? NARROW : WIDE;
  const stemX = (y: number) => (narrow ? 26 : w * 0.46) + Math.sin((y / h) * 4.4) * (narrow ? 9 : 22);
  const top = h * 0.07;
  const steps = 14;
  let stem = `M ${stemX(h)} ${h}`;
  for (let i = 1; i <= steps; i++) {
    const y = h + (top - h) * (i / steps);
    stem += ` L ${stemX(y).toFixed(1)} ${y.toFixed(1)}`;
  }
  const twigs = Array.from({ length: count }, (_, i) => {
    // Bottom first: twigs open in the order the stem reaches them.
    const y = h * 0.9 - (i * (h * 0.8)) / Math.max(1, count - 1);
    const side = narrow || i % 2 === 0 ? 1 : -1;
    const reach = narrow ? 40 + (i % 2) * 26 : 74 + (i % 3) * 22;
    const from = Math.min(h, y + (narrow ? 20 : 38));
    const x = stemX(y) + side * reach;
    return { x, y, side, d: `M ${stemX(from)} ${from} Q ${stemX(from) + side * reach * 0.35} ${y + 4} ${x} ${y}` };
  });
  return { w, h, stem, twigs };
}

const PETALS = [0, 72, 144, 216, 288];

export function SkillBranch({ skills, field }: { skills: string[]; field: string }) {
  const narrow = useNarrow();
  const [active, setActive] = useState(-1);
  const empty = skills.length === 0;
  const items = empty ? Array.from({ length: EMPTY_SKILL_SLOTS }, () => 'Your skill') : skills;
  const { w, h, stem, twigs } = layout(items.length, narrow);

  return (
    <div className="branch" style={{ aspectRatio: `${w} / ${h}` }} data-empty={empty || undefined}>
      <svg viewBox={`0 0 ${w} ${h}`} aria-hidden="true">
        <path data-stem className="stem" d={stem} pathLength={1} />
        {twigs.map((t, i) => (
          <g key={i} data-active={active === i || undefined}>
            <path data-twig className="twig" d={t.d} pathLength={1} />
            <g transform={`translate(${t.x} ${t.y})`}>
              <g data-bud className="bud">
                {PETALS.map((a) => (
                  <ellipse key={a} cy={-5.4} rx={3.3} ry={4.8} transform={`rotate(${a})`} />
                ))}
              </g>
            </g>
          </g>
        ))}
      </svg>
      <ul aria-label={`${field} skills`}>
        {items.map((skill, i) => {
          const t = twigs[i];
          const gap = 20;
          const place = t.side > 0 ? { left: `${((t.x + gap) / w) * 100}%` } : { right: `${((w - t.x + gap) / w) * 100}%` };
          return (
            <li
              key={i}
              style={{ ...place, top: `${(t.y / h) * 100}%` }}
              onPointerEnter={() => setActive(i)}
              onPointerLeave={() => setActive(-1)}
            >
              <span data-skill>{skill}</span>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
