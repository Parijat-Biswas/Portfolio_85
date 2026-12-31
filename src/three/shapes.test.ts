import { expect, test } from 'vitest';
import { createShapes } from './shapes';

test('every shape has a finite position, size and colour for every particle', () => {
  const shapes = createShapes(4000);
  for (let i = 0; i <= shapes.last; i++) {
    const { points, colors } = shapes.get(i);
    expect(points.length).toBe(16000);
    expect(colors.length).toBe(12000);
    expect(points.every(Number.isFinite)).toBe(true);
    expect(colors.every(Number.isFinite)).toBe(true);
  }
});

test('the tree is identical on every visit and has three limbs', () => {
  const a = createShapes(4000).tree;
  const b = createShapes(4000).tree;
  expect(a.points).toEqual(b.points);
  expect(new Set(a.limb)).toEqual(new Set([-1, 0, 1, 2]));
});
