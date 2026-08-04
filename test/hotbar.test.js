import { describe, it, expect } from 'vitest';
import { HotbarState } from '../src/ui/hotbar.js';
import { HOTBAR_IDS } from '../src/render/blocks.js';

describe('HotbarState', () => {
  it('starts at slot 0 and selects by index', () => {
    const h = new HotbarState(HOTBAR_IDS);
    expect(h.getSelected()).toBe(1);
    h.select(4);
    expect(h.getSelected()).toBe(5);
  });

  it('clamps invalid index', () => {
    const h = new HotbarState(HOTBAR_IDS);
    h.select(99);
    expect(h.getSelected()).toBe(1);
    h.select(-1);
    expect(h.getSelected()).toBe(1);
  });

  it('wheel cycles with wraparound', () => {
    const h = new HotbarState(HOTBAR_IDS);
    h.cycle(-1);
    expect(h.getSelected()).toBe(9); // 0 - 1 → 回绕到末位
    h.cycle(1);
    expect(h.getSelected()).toBe(1);
  });
});
