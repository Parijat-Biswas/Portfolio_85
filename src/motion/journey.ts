/**
 * Where the 3D stage should be for any scroll position. Pure functions, so scrolling
 * up is always the exact reverse of scrolling down.
 *
 * `u` is the journey position: 0-1 hero, 1-2 split, 2-3 ECE, 3-4 AI, 4-5 CS, 5-6 contact.
 */
export const SECTION_IDS = ['hero', 'split', 'ece', 'ai', 'cs', 'contact'] as const;

type Keys = readonly (readonly [at: number, value: number])[];

export interface Pose {
  /** 0 tree, 1 three limbs, 2 chip, 3 network, 4 lattice, 5 tree again */
  shape: number;
  ascii: number;
  rotation: number;
  /** Offset as a fraction of half the visible width / height. */
  x: number;
  y: number;
  zoom: number;
  ring: number;
  ringX: number;
}

export function track(keys: Keys, u: number): number {
  if (u <= keys[0][0]) return keys[0][1];
  for (let i = 1; i < keys.length; i++) {
    const [b, vb] = keys[i];
    if (u <= b) {
      const [a, va] = keys[i - 1];
      const t = (u - a) / (b - a);
      return va + (vb - va) * t * t * (3 - 2 * t);
    }
  }
  return keys[keys.length - 1][1];
}

/** The one motion every chapter shares, repeated for ECE, AI and CS. */
const perChapter = (keys: Keys): Keys =>
  [2, 3, 4].flatMap((start) => keys.map(([p, v]) => [start + p, v] as const));

const SHAPE: Keys = [
  [0.25, 0], [1.2, 1], [1.72, 1], [2.13, 2], [2.92, 2], [3.13, 3], [3.92, 3], [4.13, 4], [4.92, 4], [5.6, 5],
];
const ASCII: Keys = [[0.12, 1], [0.7, 0], [5.15, 0], [5.75, 1]];
const ROTATION: Keys = [
  [0, 0], [1.2, 0.35], [1.7, 0],
  ...perChapter([[0.13, -0.45], [0.27, -0.1], [0.5, 0.98], [0.6, 1.05], [0.84, 0.3], [0.95, 0.12]]),
  [5.6, 0],
];
const RING: Keys = [
  [1.95, 0],
  ...perChapter([[0.08, 0], [0.18, 1], [0.3, 1], [0.48, 0], [0.66, 0], [0.82, 0.9], [0.9, 0.9], [0.97, 0]]),
];
const RING_X: Keys = [[2, 0.26], ...perChapter([[0.02, 0.26], [0.24, 0.26], [0.5, 1.35], [0.62, 1.35], [0.82, 0.62], [0.98, 0.62]])];

const X_WIDE: Keys = [
  [0.1, 0.42], [1.1, 0], [1.7, 0],
  ...perChapter([[0.1, 0.26], [0.24, 0.26], [0.5, 0.52], [0.62, 0.52], [0.84, 0.6], [0.94, 0.5]]),
  [5.6, 0.4],
];
const Y_WIDE: Keys = [[0.1, -0.1], [1.1, 0], [5, 0], [5.6, -0.1]];
const ZOOM_WIDE: Keys = [
  [0, 0.8], [0.9, 1.35], [1.25, 1], [1.7, 1],
  ...perChapter([[0.13, 0.95], [0.27, 1.05], [0.5, 1], [0.62, 1], [0.84, 1.55], [0.96, 1.2]]),
  [5.6, 0.8],
];

const X_NARROW: Keys = [[0, 0], [6, 0]];
const Y_NARROW: Keys = [
  [0.1, 0.24], [1.2, 0], [1.7, 0],
  ...perChapter([[0.1, 0.1], [0.24, 0.12], [0.46, 0.56], [0.62, 0.56], [0.84, 0.69], [0.95, 0.4]]),
  [5.6, 0.28],
];
const ZOOM_NARROW: Keys = [
  [0, 0.86], [0.9, 1.3], [1.25, 1], [1.7, 1],
  ...perChapter([[0.13, 0.95], [0.27, 1.05], [0.46, 0.62], [0.62, 0.62], [0.84, 0.62], [0.96, 0.9]]),
  [5.6, 0.82],
];

export function poseAt(u: number, narrow: boolean): Pose {
  return {
    shape: track(SHAPE, u),
    ascii: track(ASCII, u),
    rotation: track(ROTATION, u),
    x: track(narrow ? X_NARROW : X_WIDE, u),
    y: track(narrow ? Y_NARROW : Y_WIDE, u),
    zoom: track(narrow ? ZOOM_NARROW : ZOOM_WIDE, u),
    ring: track(RING, u),
    ringX: narrow ? 0 : track(RING_X, u),
  };
}

const tops = () =>
  SECTION_IDS.map((id) => {
    const el = document.getElementById(id);
    return el ? el.getBoundingClientRect().top + window.scrollY : 0;
  });

const lastScroll = () => document.documentElement.scrollHeight - window.innerHeight;

/** Turns the current scroll position into `u`. */
export function readJourney(): number {
  const t = [...tops(), lastScroll()];
  const y = window.scrollY;
  for (let i = SECTION_IDS.length - 1; i >= 0; i--) {
    if (y >= t[i] - 1) return i + Math.min(1, Math.max(0, (y - t[i]) / Math.max(1, t[i + 1] - t[i])));
  }
  return 0;
}

/** Scrolls so that section `index` is `progress` of the way through its motion. */
export function scrollToSection(index: number, progress: number, smooth = true) {
  const t = [...tops(), lastScroll()];
  window.scrollTo({ top: t[index] + (t[index + 1] - t[index]) * progress, behavior: smooth ? 'smooth' : 'instant' });
}
