import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';

gsap.registerPlugin(ScrollTrigger);

const all = (root: Element, selector: string) => Array.from(root.querySelectorAll<HTMLElement>(selector));

/** Marks which phase can be clicked, so invisible content never blocks what's on screen. */
function livePhases(root: Element) {
  const phases = all(root, '[data-live-from]');
  return (progress: number) => {
    for (const el of phases) {
      const live = progress >= Number(el.dataset.liveFrom) && progress <= Number(el.dataset.liveTo);
      el.toggleAttribute('data-live', live);
    }
  };
}

function scrubbed(root: Element) {
  const setLive = livePhases(root);
  setLive(0);
  return gsap.timeline({
    defaults: { ease: 'none' },
    scrollTrigger: {
      trigger: root,
      start: 'top top',
      end: 'bottom bottom',
      scrub: 0.5,
      onUpdate: (self) => setLive(self.progress),
      onRefresh: (self) => setLive(self.progress),
    },
  });
}

/** Pads a timeline so its positions read as fractions of the section's scroll. */
const toFullLength = (tl: gsap.core.Timeline) => tl.set({}, {}, 1);

const letters = (tl: gsap.core.Timeline, targets: Element[], at: number, length: number) =>
  tl.fromTo(
    targets,
    { yPercent: 70, rotation: 14, opacity: 0 },
    { yPercent: 0, rotation: 0, opacity: 1, duration: length * 0.55, stagger: { amount: length * 0.45 }, ease: 'power2.out' },
    at,
  );

export function heroTimeline(root: Element) {
  const tl = scrubbed(root);
  tl.to(all(root, '[data-exit]'), { yPercent: -60, opacity: 0, duration: 0.4, stagger: 0.05 }, 0.08);
  tl.to(all(root, '[data-code]'), { opacity: 0, duration: 0.2 }, 0.05);
  return toFullLength(tl);
}

export function splitTimeline(root: Element) {
  const tl = scrubbed(root);
  tl.fromTo(all(root, '[data-words]'), { opacity: 0 }, { opacity: 1, duration: 0.08 }, 0.06);
  tl.fromTo(all(root, '[data-word]'), { opacity: 0.28 }, { opacity: 1, duration: 0.07, stagger: 0.055 }, 0.12);
  tl.fromTo(all(root, '[data-limb]'), { yPercent: 60, opacity: 0 }, { yPercent: 0, opacity: 1, duration: 0.14, stagger: 0.07, ease: 'power2.out' }, 0.26);
  tl.to(all(root, '[data-words], [data-limb]'), { y: -70, opacity: 0, duration: 0.13, stagger: 0.012 }, 0.76);
  return toFullLength(tl);
}

/** The single timeline behind ECE, AI and CS. Change it here and all three change together. */
export function chapterTimeline(root: Element) {
  const tl = scrubbed(root);

  // Name: letters arrive as a wave, then lift away as the object turns.
  letters(tl, all(root, '[data-title] [data-letter]'), 0.05, 0.12);
  tl.fromTo(all(root, '[data-title-note]'), { y: 24, opacity: 0 }, { y: 0, opacity: 1, duration: 0.05 }, 0.12);
  tl.to(all(root, '[data-title]'), { yPercent: -45, opacity: 0, duration: 0.08 }, 0.24);

  // Skills: the stem grows, and each twig opens as the stem reaches it.
  letters(tl, all(root, '[data-skills-title] [data-letter]'), 0.31, 0.08);
  tl.fromTo(all(root, '[data-stem]'), { strokeDashoffset: 1 }, { strokeDashoffset: 0, duration: 0.2 }, 0.31);
  const twigs = all(root, '[data-twig]');
  const labels = all(root, '[data-skill]');
  const buds = all(root, '[data-bud]');
  const gap = 0.16 / Math.max(1, twigs.length);
  twigs.forEach((twig, i) => {
    const at = 0.335 + i * gap;
    tl.fromTo(twig, { strokeDashoffset: 1 }, { strokeDashoffset: 0, duration: 0.045 }, at);
    tl.fromTo(buds[i], { scale: 0, rotation: -120 }, { scale: 1, rotation: 0, duration: 0.05, ease: 'back.out(1.8)' }, at + 0.035);
    tl.fromTo(labels[i], { y: 18, opacity: 0 }, { y: 0, opacity: 1, duration: 0.04, ease: 'power2.out' }, at + 0.04);
  });
  tl.to(all(root, '[data-skills]'), { yPercent: -22, opacity: 0, duration: 0.07 }, 0.61);

  // Projects: slots arrive one after another as the object comes closer.
  letters(tl, all(root, '[data-projects-title] [data-letter]'), 0.665, 0.08);
  tl.fromTo(all(root, '[data-project]'), { y: 90, rotationX: -24, opacity: 0 }, { y: 0, rotationX: 0, opacity: 1, duration: 0.075, stagger: 0.03, ease: 'power2.out' }, 0.68);
  tl.to(all(root, '[data-projects]'), { yPercent: -18, opacity: 0, duration: 0.07 }, 0.92);
  return toFullLength(tl);
}

export function contactTimeline(root: Element) {
  const tl = scrubbed(root);
  letters(tl, all(root, '[data-letter]'), 0.25, 0.3);
  tl.fromTo(all(root, '[data-row]'), { y: 40, opacity: 0 }, { y: 0, opacity: 1, duration: 0.2, stagger: 0.08, ease: 'power2.out' }, 0.4);
  return toFullLength(tl);
}
