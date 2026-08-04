import { describe, it, expect } from 'vitest';
import { World } from '../src/world/world.js';
import { Player } from '../src/player/player.js';
import { Builder, lookDir } from '../src/interaction/builder.js';

function setup() {
  const w = new World(1);
  w.getChunk(0, 0).data.fill(0);
  w.setBlock(8, 10, 8, 3);
  const p = new Player(w);
  p.pos = { x: 8.5, y: 14, z: 8.5 };
  return { w, p };
}

describe('builder', () => {
  it('lookDir straight down when pitch=-PI/2', () => {
    const d = lookDir(0, -Math.PI / 2);
    expect(d.y).toBeCloseTo(-1, 5);
  });

  it('dig removes targeted block', () => {
    const { w, p } = setup();
    p.pitch = -Math.PI / 2; // 直视脚下
    const b = new Builder(w, p);
    expect(b.target()).toMatchObject({ x: 8, y: 10, z: 8 });
    expect(b.dig()).toBe(true);
    expect(w.getBlock(8, 10, 8)).toBe(0);
  });

  it('dig fails when no target', () => {
    const { w, p } = setup();
    p.pitch = Math.PI / 2; // 朝天看
    expect(new Builder(w, p).dig()).toBe(false);
  });

  it('place puts block on targeted face', () => {
    const { w, p } = setup();
    p.pitch = -Math.PI / 2;
    const b = new Builder(w, p);
    expect(b.place(8)).toBe(true);
    expect(w.getBlock(8, 11, 8)).toBe(8);
  });

  it('refuses to place a block inside the player', () => {
    const { w, p } = setup();
    // 玩家站在 14 脚下即 y=14，占据 y 14..15.8；目标方块顶面在 y=11，不冲突
    p.pos = { x: 8.5, y: 11, z: 8.5 }; // 玩家占据 y 11..12.8
    p.pitch = -Math.PI / 2;
    const b = new Builder(w, p);
    expect(b.place(8)).toBe(false); // y=11 与玩家相交
    expect(w.getBlock(8, 11, 8)).toBe(0);
  });
});
