import { describe, it, expect, beforeEach } from 'vitest';
import { World } from '../src/world/world.js';
import { saveWorld, loadWorld, clearSave, SAVE_KEY } from '../src/world/storage.js';

function memStorage() {
  const m = new Map();
  return {
    getItem: (k) => (m.has(k) ? m.get(k) : null),
    setItem: (k, v) => m.set(k, String(v)),
    removeItem: (k) => m.delete(k),
  };
}

describe('storage', () => {
  let store;
  beforeEach(() => { store = memStorage(); });

  it('roundtrips overrides', () => {
    const w = new World(42);
    w.setBlock(3, 40, 3, 8);
    w.setBlock(-5, 30, 2, 0);
    saveWorld(w, store);
    const loaded = loadWorld(store);
    expect(loaded).not.toBeNull();
    expect(loaded.seed).toBe(42);
    const w2 = new World(1); // 不同 seed，应被存档 seed 覆盖
    w2.seed = loaded.seed;
    w2.overrides = loaded.overrides;
    expect(w2.getBlock(3, 40, 3)).toBe(8);
  });

  it('returns null when no save', () => {
    expect(loadWorld(store)).toBeNull();
  });

  it('clearSave removes the key', () => {
    const w = new World(1);
    w.setBlock(1, 40, 1, 9);
    saveWorld(w, store);
    clearSave(store);
    expect(store.getItem(SAVE_KEY)).toBeNull();
  });

  it('returns null when storage throws', () => {
    const bad = { getItem() { throw new Error('SecurityError'); }, setItem() {}, removeItem() {} };
    expect(loadWorld(bad)).toBeNull();
  });

  it('returns null for malformed save with non-number seed', () => {
    store.setItem(SAVE_KEY, JSON.stringify({ seed: 'abc', chunks: {} }));
    expect(loadWorld(store)).toBeNull();
  });
});
