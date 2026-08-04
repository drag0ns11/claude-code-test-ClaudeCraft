import { describe, it, expect } from 'vitest';
import { World } from '../src/world/world.js';
import { moveAxis, PLAYER } from '../src/player/physics.js';

function flatWorld() {
  const w = new World(1);
  w.getChunk(0, 0).data.fill(0);
  for (let x = 0; x < 16; x++)
    for (let z = 0; z < 16; z++) w.setBlock(x, 10, z, 3); // y=10 地板
  return w;
}

const SIZE = { x: PLAYER.w, y: PLAYER.h, z: PLAYER.w };

describe('physics', () => {
  it('falling clamps onto floor top and reports collision', () => {
    const w = flatWorld();
    const box = { x: 5, y: 10.3, z: 5 }; // 最小角，比地板顶 (11) 低
    const hit = moveAxis(w, box, SIZE, 'y', -1.0);
    expect(hit).toBe(true);
    expect(box.y).toBeCloseTo(11, 3); // 站在 y=10 方块顶面
  });

  it('free fall without floor reports no collision', () => {
    const w = flatWorld();
    const box = { x: 5, y: 30, z: 5 };
    const hit = moveAxis(w, box, SIZE, 'y', -0.5);
    expect(hit).toBe(false);
    expect(box.y).toBeCloseTo(29.5, 3);
  });

  it('horizontal movement clamps at wall', () => {
    const w = flatWorld();
    w.setBlock(8, 11, 5, 3);
    w.setBlock(8, 12, 5, 3); // 两格高的墙
    const box = { x: 7.2, y: 11, z: 5.1 };
    const hit = moveAxis(w, box, SIZE, 'x', 0.5); // 7.7 + 0.6 宽 → 进入 x=8
    expect(hit).toBe(true);
    expect(box.x + SIZE.x).toBeLessThanOrEqual(8.001);
  });

  it('movement between blocks is free', () => {
    const w = flatWorld();
    const box = { x: 5, y: 11, z: 5 };
    const hit = moveAxis(w, box, SIZE, 'z', 0.4);
    expect(hit).toBe(false);
    expect(box.z).toBeCloseTo(5.4, 3);
  });
});
