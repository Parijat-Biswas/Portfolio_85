/**
 * Every 3D form on the site, generated as points. Particle `i` keeps its identity across
 * shapes, which is what lets one form turn into the next.
 */
export type RGB = readonly [number, number, number];

export interface Shape {
  /** x, y, z, size */
  points: Float32Array;
  colors: Float32Array;
}

export interface TreeShape extends Shape {
  /** kind, birth (0-1, when it grows), seed, height (0-1) */
  meta: Float32Array;
  /** Which of the three limbs a particle belongs to, or -1. */
  limb: Int8Array;
}

export const KIND = { wood: 0, blossom: 1, petal: 2, ground: 3, figure: 4, star: 5, rock: 6, ring: 7 } as const;

export const GROUND_Y = -2.35;

const hex = (h: string): RGB => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16) / 255) as unknown as RGB;

const PETAL_WHITE = hex('#F7E9EC');
const DUSK = hex('#A88D99');
const BLOSSOM = hex('#F58FB0');
const DEEP_BLOSSOM = hex('#D9588A');
const BARK = hex('#7A5240');

type Vec = [number, number, number];

function random(seed: number) {
  let a = seed;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const add = (a: Vec, b: Vec, s = 1): Vec => [a[0] + b[0] * s, a[1] + b[1] * s, a[2] + b[2] * s];
const lerp3 = (a: Vec, b: Vec, t: number): Vec => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
const cross = (a: Vec, b: Vec): Vec => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const unit = (a: Vec): Vec => {
  const l = Math.hypot(...a) || 1;
  return [a[0] / l, a[1] / l, a[2] / l];
};
const mixColor = (a: RGB, b: RGB, t: number): RGB => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
const shade = (c: RGB, s: number): RGB => [c[0] * s, c[1] * s, c[2] * s];

/** A point on the surface of a tapered tube. */
function onTube(a: Vec, b: Vec, ra: number, rb: number, t: number, angle: number): Vec {
  const dir = unit(add(b, a, -1));
  const side = unit(cross(dir, Math.abs(dir[1]) > 0.9 ? [1, 0, 0] : [0, 1, 0]));
  const up = cross(dir, side);
  const r = ra + (rb - ra) * t;
  return add(add(lerp3(a, b, t), side, Math.cos(angle) * r), up, Math.sin(angle) * r);
}

function pickBy<T>(items: T[], weight: (item: T) => number) {
  const sums: number[] = [];
  let total = 0;
  for (const item of items) sums.push((total += weight(item)));
  return (r: number) => {
    const target = r * total;
    let lo = 0;
    let hi = sums.length - 1;
    while (lo < hi) {
      const mid = (lo + hi) >> 1;
      if (sums[mid] < target) lo = mid + 1;
      else hi = mid;
    }
    return items[lo];
  };
}

interface Segment {
  a: Vec;
  b: Vec;
  ra: number;
  rb: number;
  birthA: number;
  birthB: number;
  depth: number;
  limb: number;
}

function growTree() {
  const rnd = random(85);
  const segments: Segment[] = [];
  const MAX = 7;

  const grow = (a: Vec, dir: Vec, len: number, ra: number, depth: number, travelled: number, limb: number) => {
    const b = add(a, dir, len);
    const rb = ra * 0.7;
    segments.push({ a, b, ra, rb, birthA: travelled, birthB: travelled + len, depth, limb });
    if (depth >= MAX) return;
    const children = rnd() < 0.42 ? 3 : 2;
    const turn = rnd() * Math.PI * 2;
    for (let c = 0; c < children; c++) {
      const around = turn + (c / children) * Math.PI * 2;
      const spread = 0.42 + rnd() * 0.3;
      const side = unit(cross(dir, [0.31, 0.2, 0.93]));
      const up = cross(dir, side);
      let next = add(add([dir[0], dir[1], dir[2]], side, Math.cos(around) * spread), up, Math.sin(around) * spread);
      // Cherry trees spread wide and flat rather than reaching straight up.
      next = unit([next[0] * 1.08, next[1] * 0.92 + 0.13, next[2] * 1.08]);
      grow(b, next, len * (0.74 + rnd() * 0.12), rb * 0.86, depth + 1, travelled + len, limb);
    }
  };

  // A leaning trunk, then exactly three main limbs: ECE, AI and CS.
  const trunk: Vec[] = [[0, 0, 0], [0.1, 0.62, 0.03], [0.02, 1.16, -0.02], [0.1, 1.66, 0]];
  const radii = [0.36, 0.25, 0.21, 0.19];
  for (let i = 0; i < 3; i++) {
    segments.push({ a: trunk[i], b: trunk[i + 1], ra: radii[i], rb: radii[i + 1], birthA: i * 0.56, birthB: (i + 1) * 0.56, depth: 0, limb: -1 });
  }
  const limbs: Vec[] = [[-0.8, 0.72, 0.18], [0.06, 1, -0.3], [0.84, 0.66, 0.12]];
  limbs.forEach((dir, limb) => grow(trunk[limb === 1 ? 3 : 2], unit(dir), limb === 1 ? 0.62 : 0.94, 0.15, 1, 1.5, limb));

  const last = Math.max(...segments.map((s) => s.birthB));
  for (const s of segments) {
    s.birthA /= last;
    s.birthB /= last;
  }
  return segments;
}

const hill = (x: number, z: number) => {
  const r = Math.hypot(x, z);
  const rise = Math.min(1, Math.max(0, (r - 1.6) / 7));
  return rise * rise * (0.85 * Math.sin(x * 0.38 + z * 0.22 + 0.6) + 0.6 * Math.sin(x * 0.19 - z * 0.46 + 1.4) + 0.35);
};

const CLOTH = shade(DUSK, 1.05);

/**
 * Someone sitting against the trunk with a book open on their knees, facing left.
 * [from, to, radiusFrom, radiusTo, colour]
 */
const READER: [Vec, Vec, number, number, RGB][] = [
  [[-0.68, 0.2, 0.25], [-0.6, 0.86, 0.25], 0.15, 0.15, shade(PETAL_WHITE, 0.84)], // torso
  [[-0.62, 1.04, 0.25], [-0.72, 1.24, 0.25], 0.045, 0.045, shade(PETAL_WHITE, 0.8)], // neck
  [[-0.78, 1.42, 0.25], [-0.83, 1.46, 0.25], 0.165, 0.165, PETAL_WHITE], // bowed head
  [[-0.78, 0.18, 0.36], [-1.5, 0.74, 0.38], 0.14, 0.11, CLOTH], // near leg
  [[-1.5, 0.74, 0.38], [-1.76, 0.1, 0.38], 0.105, 0.08, CLOTH],
  [[-1.74, 0.07, 0.38], [-2.02, 0.07, 0.38], 0.075, 0.065, PETAL_WHITE],
  [[-0.6, 0.92, 0.46], [-0.86, 0.6, 0.5], 0.085, 0.07, PETAL_WHITE], // near arm
  [[-0.86, 0.6, 0.5], [-1.22, 0.92, 0.46], 0.065, 0.055, PETAL_WHITE],
];

/** The open book: two leaves meeting at a spine. [spine, outer edge] */
const BOOK: [Vec, Vec][] = [
  [[-1.36, 0.96, 0.3], [-1.74, 1.24, 0.3]],
  [[-1.36, 0.96, 0.3], [-1.08, 1.32, 0.3]],
];

export function createShapes(count: number) {
  const segments = growTree();
  const cache = new Map<number, Shape>();

  const blank = (): Shape => ({ points: new Float32Array(count * 4), colors: new Float32Array(count * 3) });
  const write = (s: Shape, i: number, p: Vec, size: number, c: RGB) => {
    s.points.set([p[0], p[1], p[2], size], i * 4);
    s.colors.set(c, i * 3);
  };

  const buildTree = (): TreeShape => {
    const rnd = random(12);
    const gauss = () => (rnd() + rnd() + rnd() - 1.5) / 1.5;
    const tree: TreeShape = { ...blank(), meta: new Float32Array(count * 4), limb: new Int8Array(count).fill(-1) };
    const wood = pickBy(segments, (s) => Math.hypot(...add(s.b, s.a, -1)) * ((s.ra + s.rb) / 2 + 0.022));
    // Blossom gathers in clumps with their own brightness, and bare gaps between them.
    const clumps = segments.filter((s) => s.depth >= 5 && s.b[1] > 1.75).map((s) => ({ ...s, tone: rnd(), full: rnd() }));
    const twig = pickBy(clumps, (s) => (s.full < 0.25 ? 0.08 : 0.5 + s.full));
    const bone = pickBy(READER, ([a, b, ra, rb]) => (Math.hypot(...add(b, a, -1)) + ra + rb) * (ra + rb));
    const put = (i: number, kind: number, p: Vec, size: number, c: RGB, birth = 0) => {
      write(tree, i, [p[0], p[1] + GROUND_Y, p[2]], size, c);
      tree.meta.set([kind, birth, rnd(), Math.min(1, Math.max(0, p[1] / 4.6))], i * 4);
    };

    for (let i = 0; i < count; i++) {
      // Fixed proportions, so phones get the same scene with fewer points.
      const f = i / count;
      if (f < 0.25) {
        const s = wood(rnd());
        const t = rnd();
        // Most points sit on evenly spaced strands, which reads as wireframe while it grows.
        const strands = s.ra > 0.12 ? 14 : 6;
        const angle = rnd() < 0.7 ? (Math.floor(rnd() * strands) / strands) * Math.PI * 2 : rnd() * Math.PI * 2;
        const p = onTube(s.a, s.b, s.ra, s.rb, t, angle);
        put(i, KIND.wood, p, s.depth === 0 ? 0.03 : 0.024, shade(BARK, 0.8 + rnd() * 0.75), s.birthA + (s.birthB - s.birthA) * t);
        tree.limb[i] = s.limb;
      } else if (f < 0.6) {
        const s = twig(rnd());
        const at = lerp3(s.a, s.b, rnd());
        const p: Vec = [at[0] + gauss() * 0.17, at[1] + gauss() * 0.13, at[2] + gauss() * 0.17];
        const r = rnd();
        const base = r < 0.56 ? BLOSSOM : r < 0.7 ? mixColor(BLOSSOM, PETAL_WHITE, 0.6) : DEEP_BLOSSOM;
        put(i, KIND.blossom, p, 0.03 + rnd() * 0.026, shade(base, 0.34 + 0.46 * s.tone + 0.3 * Math.min(1, Math.max(0, (p[1] - 1.8) / 2.4))), s.birthB);
        tree.limb[i] = s.limb;
      } else if (f < 0.622) {
        const s = twig(rnd());
        put(i, KIND.petal, add(s.b, [gauss() * 0.4, 0, gauss() * 0.4]), 0.03 + rnd() * 0.02, mixColor(BLOSSOM, PETAL_WHITE, rnd() * 0.6));
      } else if (f < 0.905) {
        let x: number;
        let z: number;
        let lift = 1;
        if (rnd() < 0.42) {
          // Dense lines along the crests, thin dust between them.
          const crest = Math.floor(rnd() * 11);
          x = (rnd() * 2 - 1) * 15;
          z = -9 + crest * 1.55 + Math.sin(x * 0.3 + crest * 1.7) * 1.5 + gauss() * 0.16;
          lift = 1.25;
        } else {
          const a = rnd() * Math.PI * 2;
          const r = 0.4 + Math.pow(rnd(), 0.7) * 15;
          x = Math.cos(a) * r;
          z = Math.sin(a) * r;
        }
        put(i, KIND.ground, [x, hill(x, z), z], 0.022 + rnd() * 0.014, shade(mixColor(DUSK, PETAL_WHITE, rnd()), (0.42 + rnd() * 0.4) * lift));
      } else if (f < 0.965) {
        if (rnd() < 0.3) {
          const [spine, edge] = BOOK[Math.floor(rnd() * 2)];
          const cover = rnd() < 0.4;
          const p = lerp3(spine, edge, rnd());
          put(i, KIND.figure, [p[0], p[1] - (cover ? 0.1 + rnd() * 0.03 : rnd() * 0.05), p[2] + (rnd() - 0.5) * 0.45], 0.022, cover ? BLOSSOM : PETAL_WHITE);
        } else {
          const [a, b, ra, rb, color] = bone(rnd());
          // Rounded ends keep the head, knees and elbows from looking cut off.
          const end = rnd();
          const ball = unit([gauss(), gauss(), gauss()]);
          const p = end < 0.2 ? add(a, ball, ra) : end < 0.4 ? add(b, ball, rb) : onTube(a, b, ra, rb, rnd(), rnd() * Math.PI * 2);
          put(i, KIND.figure, p, 0.022, shade(color, 0.88 + rnd() * 0.12));
        }
      } else if (f < 0.975) {
        const a = rnd() * Math.PI * 2;
        const y = rnd() * 0.95 + 0.03;
        const r = 17 * Math.sqrt(1 - y * y * 0.7);
        put(i, KIND.star, [Math.cos(a) * r, y * 12, Math.sin(a) * r], 0.03 + Math.pow(rnd(), 4) * 0.07, mixColor(PETAL_WHITE, BLOSSOM, rnd() * 0.4));
      } else if (f < 0.993) {
        // Rocks: points along the edges of small rough solids.
        const n = Math.floor(rnd() * 13);
        const a = n * 2.4;
        const r = 0.5 + ((n * 37) % 10) * 0.075;
        const size = 0.1 + ((n * 53) % 10) * 0.012;
        const u = Math.floor(rnd() * 5) * 1.257 + n;
        const v = Math.floor(rnd() * 3) - 1;
        const from: Vec = [Math.cos(u + v * 0.6), v * 0.75, Math.sin(u + v * 0.6)];
        const to: Vec = [Math.cos(u + 1.257 + v), -v * 0.75, Math.sin(u + 1.257 + v)];
        const e = lerp3(from, to, rnd());
        // Rocks on the reader's side move across to the other one.
        const rx = Math.cos(a) * r;
        put(i, KIND.rock, [(Math.sin(a) > -0.4 ? Math.abs(rx) + 0.15 : rx) + e[0] * size, 0.09 + e[1] * size, Math.sin(a) * r + e[2] * size], 0.024, shade(DUSK, 0.6 + rnd() * 0.5), rnd() * 0.05);
      } else {
        const a = rnd() * Math.PI * 2;
        put(i, KIND.ring, [Math.cos(a) * 1.75, 0.03, Math.sin(a) * 1.75], 0.022, PETAL_WHITE, rnd() * 0.05);
      }
    }
    return tree;
  };

  const tree = buildTree();

  /** Stars never move, and part of the ground stays as a quiet floor. Returns true if handled. */
  const backdrop = (s: Shape, i: number): boolean => {
    const kind = tree.meta[i * 4];
    if (kind !== KIND.star && !(kind === KIND.ground && i % 5 < 2)) return false;
    const [x, y, z, size] = tree.points.subarray(i * 4, i * 4 + 4);
    const dim = kind === KIND.star ? 1 : 0.5;
    write(s, i, [x, kind === KIND.star ? y : y - 0.55, z], size, shade([...tree.colors.subarray(i * 3, i * 3 + 3)] as unknown as RGB, dim));
    return true;
  };

  const buildSplit = (): Shape => {
    const s = blank();
    const rnd = random(31);
    const bases = [0, 1, 2].map((l) => segments.find((g) => g.limb === l)!.a);
    const sum = [0, 1, 2].map(() => ({ x: 0, y: 0, z: 0, n: 0 }));
    for (let i = 0; i < count; i++) {
      const l = tree.limb[i];
      if (l < 0) continue;
      sum[l].x += tree.points[i * 4];
      sum[l].y += tree.points[i * 4 + 1];
      sum[l].z += tree.points[i * 4 + 2];
      sum[l].n++;
    }
    for (let i = 0; i < count; i++) {
      const kind = tree.meta[i * 4];
      const l = tree.limb[i];
      const color = [...tree.colors.subarray(i * 3, i * 3 + 3)] as unknown as RGB;
      if (l >= 0) {
        const c = sum[l];
        const p: Vec = [
          (tree.points[i * 4] - c.x / c.n) * 0.72 + (l - 1) * 4,
          (tree.points[i * 4 + 1] - c.y / c.n) * 0.72 + 0.95,
          (tree.points[i * 4 + 2] - c.z / c.n) * 0.72,
        ];
        write(s, i, p, tree.points[i * 4 + 3], kind === KIND.wood ? mixColor(color, PETAL_WHITE, 0.35) : color);
      } else if (!backdrop(s, i)) {
        // Everything else becomes the three strands that join the limbs to one root.
        const limb = i % 3;
        const t = rnd();
        const c = sum[limb];
        const endX = (bases[limb][0] - c.x / c.n) * 0.72 + (limb - 1) * 4;
        const endY = (bases[limb][1] + GROUND_Y - c.y / c.n) * 0.72 + 0.95;
        const x = endX * Math.pow(t, 1.5);
        const y = -1.75 + (endY + 1.75) * Math.pow(t, 0.8);
        const wide = 0.1 * (1 - t) + 0.07 * t;
        const a = rnd() * Math.PI * 2;
        write(s, i, [x + Math.cos(a) * wide, y + Math.sin(a) * wide, Math.sin(a + limb) * wide], 0.019, shade(mixColor(DUSK, PETAL_WHITE, t), 0.7 + rnd() * 0.3));
      }
    }
    return s;
  };

  type Part = { share: number; make: (rnd: () => number) => [Vec, number, RGB] };
  const buildFrom = (seed: number, tilt: number, parts: Part[]): Shape => {
    const s = blank();
    const rnd = random(seed);
    const pick = pickBy(parts, (p) => p.share);
    const cos = Math.cos(tilt);
    const sin = Math.sin(tilt);
    for (let i = 0; i < count; i++) {
      if (backdrop(s, i)) continue;
      const [p, size, color] = pick(rnd()).make(rnd);
      write(s, i, [p[0], p[1] * cos - p[2] * sin, p[1] * sin + p[2] * cos], size, color);
    }
    return s;
  };

  /** A point on the surface of a box, with its faces ruled into a grid. */
  const onBox = (rnd: () => number, w: number, h: number, d: number, grid = 0): Vec => {
    const areas = [h * d, w * d, w * h];
    let r = rnd() * (areas[0] + areas[1] + areas[2]);
    const axis = r < areas[0] ? 0 : (r -= areas[0]) < areas[1] ? 1 : 2;
    const p: Vec = [rnd() - 0.5, rnd() - 0.5, rnd() - 0.5];
    if (grid && rnd() < 0.55) {
      const other = (axis + 1 + Math.floor(rnd() * 2)) % 3;
      p[other] = Math.round(p[other] * grid) / grid;
    }
    p[axis] = rnd() < 0.5 ? -0.5 : 0.5;
    return [p[0] * w, p[1] * h, p[2] * d];
  };

  const buildChip = (): Shape => {
    const PINS = 9;
    const traces = Array.from({ length: PINS * 4 }, (_, n) => {
      const side = Math.floor(n / PINS);
      const off = ((n % PINS) - (PINS - 1) / 2) * 0.3;
      const reach = 0.5 + ((n * 7) % 5) * 0.16;
      const bend = Math.sign(off || 1) * (0.25 + ((n * 3) % 4) * 0.13);
      const path: [number, number][] = [[1.72, off], [1.72 + reach, off], [1.72 + reach + Math.abs(bend), off + bend], [2.5 + reach, off + bend]];
      return { side, path };
    });
    const turn = (side: number, x: number, y: number): [number, number] =>
      side === 0 ? [x, y] : side === 1 ? [-y, x] : side === 2 ? [-x, -y] : [y, -x];
    return buildFrom(41, -0.72, [
      {
        share: 40,
        make: (rnd) => {
          const p = onBox(rnd, 2.8, 2.8, 0.34, 14);
          return [p, 0.02, shade(mixColor(DUSK, PETAL_WHITE, p[2] > 0.16 ? 0.35 : 0), 0.45 + rnd() * 0.45)];
        },
      },
      {
        share: 17,
        make: (rnd) => {
          const p = onBox(rnd, 1.24, 1.24, 0.16, 10);
          return [[p[0], p[1], p[2] + 0.27], 0.021, shade(rnd() < 0.25 ? PETAL_WHITE : BLOSSOM, 0.75 + rnd() * 0.3)];
        },
      },
      {
        share: 15,
        make: (rnd) => {
          const n = Math.floor(rnd() * PINS * 4);
          const [w, h, d] = onBox(rnd, 0.36, 0.13, 0.1);
          const [x, y] = turn(Math.floor(n / PINS), 1.56 + w, ((n % PINS) - (PINS - 1) / 2) * 0.3 + h);
          return [[x, y, d - 0.08], 0.018, shade(PETAL_WHITE, 0.7 + rnd() * 0.3)];
        },
      },
      {
        share: 20,
        make: (rnd) => {
          const { side, path } = traces[Math.floor(rnd() * traces.length)];
          const end = rnd() < 0.22;
          const k = Math.floor(rnd() * 3);
          const t = rnd();
          let x = end ? path[3][0] : path[k][0] + (path[k + 1][0] - path[k][0]) * t;
          let y = end ? path[3][1] : path[k][1] + (path[k + 1][1] - path[k][1]) * t;
          if (end) {
            const a = rnd() * Math.PI * 2;
            x += Math.cos(a) * 0.055;
            y += Math.sin(a) * 0.055;
          }
          const [px, py] = turn(side, x, y);
          return [[px, py, -0.13], 0.017, end ? BLOSSOM : shade(DUSK, 0.6 + rnd() * 0.4)];
        },
      },
    ]);
  };

  const buildNetwork = (): Shape => {
    const layers = [4, 7, 9, 7, 3].map((n, l) =>
      Array.from({ length: n }, (_, k): Vec => {
        const a = (k / n) * Math.PI * 2 + l * 0.5;
        const r = n < 5 ? 0.85 : k === 0 ? 0 : 1.5;
        return [(l - 2) * 1.12, Math.sin(a) * r, Math.cos(a) * r];
      }),
    );
    const nodes = layers.flatMap((layer, l) => layer.map((p) => ({ p, l })));
    const links = layers.slice(1).flatMap((layer, l) => layer.flatMap((b) => layers[l].map((a) => ({ a, b }))));
    const lit = new Set(links.filter((_, n) => n % 9 === 0));
    return buildFrom(53, 0.12, [
      {
        share: 50,
        make: (rnd) => {
          const { p, l } = nodes[Math.floor(rnd() * nodes.length)];
          const a = rnd() * Math.PI * 2;
          const y = rnd() * 2 - 1;
          const r = 0.17;
          const c = Math.sqrt(1 - y * y);
          const at: Vec = [p[0] + Math.cos(a) * c * r, p[1] + y * r, p[2] + Math.sin(a) * c * r];
          return [at, 0.019, shade(l === 4 || l === 0 ? BLOSSOM : PETAL_WHITE, 0.6 + 0.4 * rnd())];
        },
      },
      {
        share: 50,
        make: (rnd) => {
          const link = links[Math.floor(rnd() * links.length)];
          return [lerp3(link.a, link.b, rnd()), 0.013, lit.has(link) ? BLOSSOM : shade(DUSK, 0.4 + rnd() * 0.4)];
        },
      },
    ]);
  };

  const buildLattice = (): Shape => {
    const STEP = 1.12;
    const cubes: Vec[] = [];
    for (let x = -1; x <= 1; x++)
      for (let y = -1; y <= 1; y++)
        for (let z = -1; z <= 1; z++) if (x || y || z) cubes.push([x * STEP, y * STEP, z * STEP]);
    const edge = (rnd: () => number, size: number): Vec => {
      const p = [rnd() < 0.5 ? -0.5 : 0.5, rnd() < 0.5 ? -0.5 : 0.5, rnd() < 0.5 ? -0.5 : 0.5] as Vec;
      p[Math.floor(rnd() * 3)] = rnd() - 0.5;
      return [p[0] * size, p[1] * size, p[2] * size];
    };
    return buildFrom(67, 0.42, [
      { share: 58, make: (rnd) => [add(cubes[Math.floor(rnd() * cubes.length)], edge(rnd, 0.78)), 0.018, shade(PETAL_WHITE, 0.45 + rnd() * 0.5)] },
      { share: 20, make: (rnd) => [onBox(rnd, 0.8, 0.8, 0.8, 8), 0.021, shade(BLOSSOM, 0.75 + rnd() * 0.3)] },
      {
        share: 12,
        make: (rnd) => {
          const n = Math.floor(rnd() * 5);
          return [add(cubes[(n * 11 + 3) % cubes.length], onBox(rnd, 0.76, 0.76, 0.76, 8)), 0.017, shade(DUSK, 0.6 + rnd() * 0.4)];
        },
      },
      {
        share: 10,
        make: (rnd) => {
          const p: Vec = [Math.floor(rnd() * 3 - 1) * STEP, Math.floor(rnd() * 3 - 1) * STEP, Math.floor(rnd() * 3 - 1) * STEP];
          p[Math.floor(rnd() * 3)] = (rnd() * 2 - 1) * STEP;
          return [p, 0.012, shade(DUSK, 0.6)];
        },
      },
    ]);
  };

  const builders: (() => Shape)[] = [() => tree, buildSplit, buildChip, buildNetwork, buildLattice, () => tree];

  return {
    tree,
    /** Shapes are only generated when the journey gets close to them. */
    get(index: number): Shape {
      const i = Math.min(builders.length - 1, Math.max(0, index));
      let shape = cache.get(i);
      if (!shape) cache.set(i, (shape = builders[i]()));
      return shape;
    },
    last: builders.length - 1,
  };
}
