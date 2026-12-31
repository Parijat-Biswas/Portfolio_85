import { expect, test } from 'vitest';
import { poseAt, track } from './journey';

test('track holds before the first key and after the last, and eases between', () => {
  const keys = [[1, 10], [2, 20]] as const;
  expect(track(keys, 0)).toBe(10);
  expect(track(keys, 1.5)).toBe(15);
  expect(track(keys, 9)).toBe(20);
});

test('all three chapters share the same motion', () => {
  for (const narrow of [false, true]) {
    for (let p = 0.14; p <= 0.9; p += 0.04) {
      const [ece, ai, cs] = [2, 3, 4].map((c) => ({ ...poseAt(c + p, narrow), shape: 0 }));
      for (const key of Object.keys(ece) as (keyof typeof ece)[]) {
        expect(ai[key]).toBeCloseTo(ece[key], 6);
        expect(cs[key]).toBeCloseTo(ece[key], 6);
      }
    }
  }
});

test('nothing jumps anywhere in the journey', () => {
  let last = poseAt(0, false);
  for (let u = 0.002; u <= 6; u += 0.002) {
    const next = poseAt(u, false);
    for (const key of Object.keys(next) as (keyof typeof next)[]) {
      expect(Math.abs(next[key] - last[key])).toBeLessThan(0.05);
    }
    last = next;
  }
});
