import { describe, it, expect } from 'vitest';
import { Chunk, CHUNK_SIZE, CHUNK_HEIGHT } from '../src/world/chunk.js';

describe('Chunk', () => {
  it('stores and retrieves blocks', () => {
    const c = new Chunk(0, 0);
    c.set(1, 2, 3, 5);
    expect(c.get(1, 2, 3)).toBe(5);
    expect(c.get(3, 2, 1)).toBe(0);
  });

  it('out-of-range get returns 0, set is ignored', () => {
    const c = new Chunk(0, 0);
    expect(c.get(-1, 0, 0)).toBe(0);
    expect(c.get(0, CHUNK_HEIGHT, 0)).toBe(0);
    c.set(0, -1, 0, 1);
    c.set(CHUNK_SIZE, 0, 0, 1);
    expect(c.get(0, 0, 0)).toBe(0); // 裸 Chunk 默认为空气，越界 set 未生效
  });
});
