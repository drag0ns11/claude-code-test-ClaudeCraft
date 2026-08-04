import { describe, it, expect } from 'vitest';
import { World } from '../src/world/world.js';
import { raycast } from '../src/interaction/raycast.js';

function worldWith(blocks) {
  const w = new World(1);
  w.getChunk(0, 0).data.fill(0);
  for (const [x, y, z, id] of blocks) w.setBlock(x, y, z, id);
  return w;
}

describe('raycast', () => {
  it('hits block straight below with +y normal', () => {
    const w = worldWith([[3, 10, 3, 3]]);
    const hit = raycast(w, { x: 3.5, y: 15, z: 3.5 }, { x: 0, y: -1, z: 0 });
    expect(hit).toMatchObject({ x: 3, y: 10, z: 3, nx: 0, ny: 1, nz: 0 });
    expect(hit.dist).toBeCloseTo(4, 1);
  });

  it('hits side face with -x normal when looking +x', () => {
    const w = worldWith([[8, 10, 3, 3]]);
    const hit = raycast(w, { x: 3.5, y: 10.5, z: 3.5 }, { x: 1, y: 0, z: 0 });
    expect(hit).toMatchObject({ x: 8, y: 10, z: 3, nx: -1, ny: 0, nz: 0 });
  });

  it('returns null when nothing in range', () => {
    const w = worldWith([[3, 10, 3, 3]]);
    expect(raycast(w, { x: 3.5, y: 15, z: 3.5 }, { x: 0, y: 1, z: 0 })).toBeNull();
    expect(raycast(w, { x: 3.5, y: 30, z: 3.5 }, { x: 0, y: -1, z: 0 }, 5)).toBeNull();
  });

  it('skips air and hits diagonal block', () => {
    const w = worldWith([[5, 12, 5, 8]]);
    const hit = raycast(w, { x: 3.5, y: 10.5, z: 3.5 }, { x: 2, y: 2, z: 2 });
    expect(hit).toMatchObject({ x: 5, y: 12, z: 5 });
  });
});
