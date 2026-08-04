import { describe, it, expect, vi } from 'vitest';
import { applyLook, MAX_MOUSE_DELTA, SENSITIVITY } from '../src/player/controls.js';

function makePlayer() {
  return { yaw: 0, pitch: 0 };
}

describe('applyLook', () => {
  it('applies normal mouse deltas scaled by sensitivity', () => {
    const p = makePlayer();
    applyLook(p, 10, -5);
    expect(p.yaw).toBeCloseTo(-10 * SENSITIVITY, 10);
    expect(p.pitch).toBeCloseTo(5 * SENSITIVITY, 10);
  });

  it('ignores abnormally large spikes (browser pointer-lock bug)', () => {
    const p = makePlayer();
    const onSpike = vi.fn();
    applyLook(p, 4000, 8, onSpike);
    expect(p.yaw).toBe(0);
    expect(p.pitch).toBe(0);
    expect(onSpike).toHaveBeenCalledWith(4000, 8);
  });

  it('accepts deltas exactly at the threshold', () => {
    const p = makePlayer();
    applyLook(p, MAX_MOUSE_DELTA, -MAX_MOUSE_DELTA);
    expect(p.yaw).toBeCloseTo(-MAX_MOUSE_DELTA * SENSITIVITY, 10);
    expect(p.pitch).toBeCloseTo(MAX_MOUSE_DELTA * SENSITIVITY, 10);
  });

  it('clamps pitch to straight up/down', () => {
    const p = makePlayer();
    applyLook(p, 0, -MAX_MOUSE_DELTA); // 抬头
    for (let i = 0; i < 10; i++) applyLook(p, 0, -MAX_MOUSE_DELTA);
    expect(p.pitch).toBeLessThanOrEqual(Math.PI / 2);
    expect(p.pitch).toBeGreaterThan(Math.PI / 2 - 0.2);
  });
});
