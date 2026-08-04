import * as THREE from 'three';

const TILE = 16;
const COLS = 4;
const SIZE = TILE * COLS; // 64

// 确定性伪随机（纹理与种子无关，固定即可）
function rng(seed) {
  let a = seed >>> 0;
  return () => {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function speckle(ctx, ox, oy, base, variants, rand) {
  ctx.fillStyle = base;
  ctx.fillRect(ox, oy, TILE, TILE);
  for (let i = 0; i < 90; i++) {
    ctx.fillStyle = variants[(rand() * variants.length) | 0];
    ctx.fillRect(ox + ((rand() * TILE) | 0), oy + ((rand() * TILE) | 0), 1, 1);
  }
}

const DRAWERS = {
  grass_top(ctx, x, y, r) { speckle(ctx, x, y, '#6ab04c', ['#5da242', '#79bd59', '#548c3b'], r); },
  dirt(ctx, x, y, r) { speckle(ctx, x, y, '#8a5f3c', ['#7a5233', '#9b6f4a', '#6e4a2e'], r); },
  grass_side(ctx, x, y, r) {
    DRAWERS.dirt(ctx, x, y, r);
    ctx.fillStyle = '#6ab04c';
    ctx.fillRect(x, y, TILE, 3);
    for (let i = 0; i < TILE; i++) {
      const d = 3 + ((r() * 2) | 0);
      ctx.fillRect(x + i, y, 1, d);
    }
  },
  stone(ctx, x, y, r) { speckle(ctx, x, y, '#8d8d8d', ['#7f7f7f', '#9a9a9a', '#747474'], r); },
  sand(ctx, x, y, r) { speckle(ctx, x, y, '#e6d8a8', ['#d9cb96', '#f2e4b8', '#cfc088'], r); },
  log_side(ctx, x, y, r) {
    speckle(ctx, x, y, '#6b4f2a', ['#5d4423', '#7a5c33'], r);
    ctx.fillStyle = '#4e3a1e';
    for (let i = 0; i < TILE; i += 4) ctx.fillRect(x + i, y, 1, TILE);
  },
  log_top(ctx, x, y, r) {
    speckle(ctx, x, y, '#b18a52', ['#a37e48', '#c09a60'], r);
    ctx.strokeStyle = '#6b4f2a';
    ctx.strokeRect(x + 2.5, y + 2.5, 11, 11);
    ctx.strokeRect(x + 5.5, y + 5.5, 5, 5);
  },
  leaves(ctx, x, y, r) { speckle(ctx, x, y, '#3e7a2e', ['#2f6123', '#4c8f39', '#275420'], r); },
  planks(ctx, x, y, r) {
    speckle(ctx, x, y, '#a9834f', ['#9c7745', '#b58f59'], r);
    ctx.fillStyle = '#7d5f36';
    for (let i = 0; i < TILE; i += 4) ctx.fillRect(x, y + i, TILE, 1);
  },
  brick(ctx, x, y, r) {
    speckle(ctx, x, y, '#9c4a3c', ['#8f4235', '#aa5546'], r);
    ctx.fillStyle = '#c9c9c9';
    for (let row = 0; row < TILE; row += 4) {
      ctx.fillRect(x, y + row, TILE, 1);
      const off = (row / 4) % 2 === 0 ? 0 : 4;
      for (let col = off; col < TILE; col += 8) ctx.fillRect(x + col, y + row, 1, 4);
    }
  },
  glass(ctx, x, y) {
    ctx.clearRect(x, y, TILE, TILE);
    ctx.fillStyle = 'rgba(220,240,255,0.9)';
    ctx.fillRect(x, y, TILE, 1); ctx.fillRect(x, y + TILE - 1, TILE, 1);
    ctx.fillRect(x, y, 1, TILE); ctx.fillRect(x + TILE - 1, y, 1, TILE);
    ctx.fillStyle = 'rgba(255,255,255,0.5)';
    for (let i = 2; i < 8; i++) ctx.fillRect(x + i, y + 8 - i, 1, 1);
  },
};

export function createAtlas() {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = SIZE;
  const ctx = canvas.getContext('2d');
  const rand = rng(42);
  const order = ['grass_top', 'grass_side', 'dirt', 'stone', 'sand',
    'log_side', 'log_top', 'leaves', 'planks', 'brick', 'glass'];
  order.forEach((name, i) => {
    const ox = (i % COLS) * TILE;
    const oy = ((i / COLS) | 0) * TILE;
    DRAWERS[name](ctx, ox, oy, rand);
  });
  const texture = new THREE.CanvasTexture(canvas);
  texture.magFilter = THREE.NearestFilter;
  texture.minFilter = THREE.NearestFilter;
  texture.flipY = false;
  texture.generateMipmaps = false;
  return { canvas, texture };
}
