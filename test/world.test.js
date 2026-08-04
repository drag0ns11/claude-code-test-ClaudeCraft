import { describe, it, expect } from 'vitest';
import { World } from '../src/world/world.js';

describe('World', () => {
  it('get/set works across chunk borders with negative coords', () => {
    const w = new World(1);
    w.setBlock(-1, 10, -1, 7);
    expect(w.getBlock(-1, 10, -1)).toBe(7);
    expect(w.getBlock(-16, 2, -16)).toBe(3); // 相邻 chunk 自动生成的桩地形（桩只填 y<3）
  });

  it('getBlock outside height range returns 0', () => {
    const w = new World(1);
    expect(w.getBlock(0, -1, 0)).toBe(0);
    expect(w.getBlock(0, 64, 0)).toBe(0);
  });

  it('setBlock marks own chunk dirty', () => {
    const w = new World(1);
    w.dirty.clear();
    w.setBlock(5, 10, 5, 1);
    expect(w.dirty.has('0,0')).toBe(true);
    expect(w.dirty.size).toBe(1);
  });

  it('setBlock on border marks neighbor chunks dirty', () => {
    const w = new World(1);
    w.dirty.clear();
    w.setBlock(0, 10, 5, 1);   // lx=0 → 邻居 (-1,0)
    expect(w.dirty.has('0,0')).toBe(true);
    expect(w.dirty.has('-1,0')).toBe(true);
    w.dirty.clear();
    w.setBlock(5, 10, 15, 1);  // lz=15 → 邻居 (0,1)
    expect(w.dirty.has('0,1')).toBe(true);
  });

  it('setBlock records overrides for persistence', () => {
    const w = new World(1);
    w.setBlock(3, 4, 3, 9);
    const idx = 4 * 256 + 3 * 16 + 3;
    expect(w.overrides.get('0,0').get(idx)).toBe(9);
  });
});
