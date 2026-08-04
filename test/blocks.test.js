import { describe, it, expect } from 'vitest';
import { BLOCKS, getTile, TILE_NAMES } from '../src/render/blocks.js';

describe('blocks registry', () => {
  it('has exactly 9 placeable blocks (ids 1-9)', () => {
    expect(Object.keys(BLOCKS).map(Number).sort()).toEqual([1, 2, 3, 4, 5, 6, 7, 8, 9]);
  });

  it('grass has different top/side/bottom tiles', () => {
    const t = getTile(1, 'top'), s = getTile(1, 'side'), b = getTile(1, 'bottom');
    expect(new Set([t, s, b]).size).toBe(3);
    expect(b).toBe(getTile(2, 'side')); // 草方块底面 = 泥土
  });

  it('log has ring tile on top/bottom and bark on side', () => {
    expect(getTile(5, 'top')).toBe(getTile(5, 'bottom'));
    expect(getTile(5, 'top')).not.toBe(getTile(5, 'side'));
  });

  it('every referenced tile has a name and only glass is transparent', () => {
    for (const [id, b] of Object.entries(BLOCKS)) {
      for (const f of ['top', 'bottom', 'side']) {
        expect(TILE_NAMES[b.tiles[f]], `block ${id} face ${f}`).toBeTruthy();
      }
      expect(b.transparent).toBe(Number(id) === 9);
    }
  });
});
