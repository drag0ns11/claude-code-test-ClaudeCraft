# Minecraft 风格网页游戏实现计划

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** 在浏览器中实现 Minecraft 创造模式体验：无限程序地形、挖放方块、9 格物品栏、飞行、localStorage 存档。

**Architecture:** Vite + Three.js。世界按 16×64×16 chunk 存储（Uint8Array），mesher 把每个 chunk 的暴露面合并成一个 BufferGeometry；挖放只重建受影响 chunk。逻辑模块（world/terrain/mesher/raycast/physics/storage）与渲染解耦，全部可单测。

**Tech Stack:** Vite 5, Three.js 0.166, simplex-noise 4, Vitest 2。

## Global Constraints

- 不使用任何外部美术素材；纹理全部由 Canvas 运行时程序化生成。
- chunk 尺寸固定：16（宽）×64（高）×16（深），常量定义在 `src/world/chunk.js`。
- 方块 ID：0=空气，1=草，2=泥土，3=石头，4=沙子，5=原木，6=树叶，7=木板，8=砖块，9=玻璃。
- 所有测试用 `npm test`（vitest run）执行，必须全绿才能提交。
- 坐标约定：世界坐标为整数方块坐标；chunk 内局部坐标 `(lx, y, lz)`，范围 0-15 / 0-63 / 0-15。

---

### Task 1: 工程脚手架 + 空场景渲染

**Files:**
- Create: `package.json`
- Create: `vite.config.js`
- Create: `index.html`
- Create: `.gitignore`
- Create: `src/main.js`
- Create: `src/render/sky.js`

**Interfaces:**
- Produces: `setupSky(scene)` — 设置天空背景色与雾（后续 Task 6 的主循环使用）。
- Produces: `index.html` 中需有 `<div id="error" style="display:none"></div>` 和 `<canvas id="game"></canvas>`。

- [ ] **Step 1: 写 package.json 与配置文件**

`package.json`:
```json
{
  "name": "voxel-craft",
  "private": true,
  "version": "0.1.0",
  "type": "module",
  "scripts": {
    "dev": "vite",
    "build": "vite build",
    "test": "vitest run"
  },
  "dependencies": {
    "simplex-noise": "^4.0.3",
    "three": "^0.166.0"
  },
  "devDependencies": {
    "vite": "^5.4.0",
    "vitest": "^2.0.5"
  }
}
```

`vite.config.js`:
```js
import { defineConfig } from 'vite';

export default defineConfig({
  test: { environment: 'node' },
});
```

`.gitignore`:
```
node_modules/
dist/
```

`index.html`:
```html
<!doctype html>
<html lang="zh">
<head>
  <meta charset="utf-8" />
  <title>Voxel Craft</title>
  <style>
    html, body { margin: 0; height: 100%; overflow: hidden; }
    #game { display: block; width: 100%; height: 100%; }
    #error { position: fixed; inset: 0; display: flex; align-items: center;
             justify-content: center; color: #fff; background: #222; font-size: 20px; }
  </style>
</head>
<body>
  <canvas id="game"></canvas>
  <div id="error" style="display:none">你的浏览器不支持 WebGL，无法运行游戏。</div>
  <script type="module" src="/src/main.js"></script>
</body>
</html>
```

- [ ] **Step 2: 安装依赖**

Run: `npm install`
Expected: 成功生成 `node_modules` 与 `package-lock.json`

- [ ] **Step 3: 写 sky.js 与 main.js（空场景 + WebGL 检查）**

`src/render/sky.js`:
```js
import * as THREE from 'three';

export const SKY_COLOR = 0x87ceeb;
export const FOG_NEAR = 40;
export const FOG_FAR = 90;

export function setupSky(scene) {
  scene.background = new THREE.Color(SKY_COLOR);
  scene.fog = new THREE.Fog(SKY_COLOR, FOG_NEAR, FOG_FAR);
}
```

`src/main.js`:
```js
import * as THREE from 'three';
import { setupSky } from './render/sky.js';

let renderer;
try {
  renderer = new THREE.WebGLRenderer({ canvas: document.getElementById('game') });
} catch (e) {
  document.getElementById('error').style.display = 'flex';
  throw e;
}

renderer.setSize(window.innerWidth, window.innerHeight);
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));

const scene = new THREE.Scene();
setupSky(scene);

const camera = new THREE.PerspectiveCamera(75, window.innerWidth / window.innerHeight, 0.1, 200);
camera.position.set(8, 40, 30);
camera.lookAt(8, 24, 8);

window.addEventListener('resize', () => {
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(window.innerWidth, window.innerHeight);
});

renderer.setAnimationLoop(() => renderer.render(scene, camera));
```

- [ ] **Step 4: 验证构建**

Run: `npm run build`
Expected: 构建成功无报错

- [ ] **Step 5: Commit**

```bash
git add -A
git commit -m "chore: scaffold vite + three project with sky scene"
```

---

### Task 2: 方块注册表 + 程序化纹理图集

**Files:**
- Create: `src/render/blocks.js`
- Create: `src/render/textures.js`
- Test: `test/blocks.test.js`

**Interfaces:**
- Produces: `BLOCKS` — `{ [id]: { name, tiles: { top, bottom, side }, transparent } }`，tile 为图集 tile 序号。
- Produces: `getTile(id, face)` — face ∈ `'top'|'bottom'|'side'`，返回 tile 序号（mesher 使用）。
- Produces: `TILE_NAMES` — 长度为 11 的数组，tile 序号 → 名称（hotbar 图标使用）。
- Produces: `createAtlas()` — 返回 `{ canvas, texture }`（`THREE.CanvasTexture`，`flipY=false`，`NearestFilter`）。图集 4×4 tile，每 tile 16px，canvas 64×64。

- [ ] **Step 1: 写失败测试**

`test/blocks.test.js`:
```js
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
```

- [ ] **Step 2: 跑测试确认失败**

Run: `npm test`
Expected: FAIL — 模块不存在

- [ ] **Step 3: 实现 blocks.js**

`src/render/blocks.js`:
```js
// tile 序号（图集 4×4，按行优先）：
// 0 草顶 1 草侧 2 泥土 3 石头 4 沙子 5 原木侧 6 原木顶 7 树叶 8 木板 9 砖块 10 玻璃
export const TILE_NAMES = [
  'grass_top', 'grass_side', 'dirt', 'stone', 'sand',
  'log_side', 'log_top', 'leaves', 'planks', 'brick', 'glass',
];

export const BLOCKS = {
  1: { name: '草方块', tiles: { top: 0, bottom: 2, side: 1 }, transparent: false },
  2: { name: '泥土', tiles: { top: 2, bottom: 2, side: 2 }, transparent: false },
  3: { name: '石头', tiles: { top: 3, bottom: 3, side: 3 }, transparent: false },
  4: { name: '沙子', tiles: { top: 4, bottom: 4, side: 4 }, transparent: false },
  5: { name: '原木', tiles: { top: 6, bottom: 6, side: 5 }, transparent: false },
  6: { name: '树叶', tiles: { top: 7, bottom: 7, side: 7 }, transparent: false },
  7: { name: '木板', tiles: { top: 8, bottom: 8, side: 8 }, transparent: false },
  8: { name: '砖块', tiles: { top: 9, bottom: 9, side: 9 }, transparent: false },
  9: { name: '玻璃', tiles: { top: 10, bottom: 10, side: 10 }, transparent: true },
};

export const HOTBAR_IDS = [1, 2, 3, 4, 5, 6, 7, 8, 9];

export function getTile(id, face) {
  return BLOCKS[id].tiles[face];
}
```

- [ ] **Step 4: 实现 textures.js（无单测，视觉验证留给手动试玩）**

`src/render/textures.js`:
```js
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
```

- [ ] **Step 5: 跑测试确认通过**

Run: `npm test`
Expected: PASS（4 个 blocks 测试）

- [ ] **Step 6: Commit**

```bash
git add -A
git commit -m "feat: block registry and procedural texture atlas"
```

---

### Task 3: Chunk 数据结构 + World 坐标管理

**Files:**
- Create: `src/world/chunk.js`
- Create: `src/world/world.js`
- Test: `test/chunk.test.js`
- Test: `test/world.test.js`

**Interfaces:**
- Produces: `CHUNK_SIZE = 16`, `CHUNK_HEIGHT = 64`（从 chunk.js 导出）。
- Produces: `class Chunk { constructor(cx, cz); data: Uint8Array; get(lx,y,lz); set(lx,y,lz,id) }`。
- Produces: `class World { constructor(seed); getChunk(cx,cz): Chunk; getBlock(x,y,z): id; setBlock(x,y,z,id); dirty: Set<string>; overrides: Map<string, Map<number,number>> }`。`setBlock` 在 chunk 边界时会把相邻 chunk 的 key 也加入 `dirty`。
- Consumes: Task 4 将实现 `generateChunk(chunk, noise2D, seed)`，world.js 中先 `import { generateChunk } from './terrain.js'`（Task 4 创建该文件；本任务先写一个桩：直接返回，chunk 全为石头填充到 y<3 以便测试）。

注意：为避免 Task 间编译断裂，本任务创建 `src/world/terrain.js` 桩：
```js
export function generateChunk(chunk) {
  for (let lz = 0; lz < 16; lz++)
    for (let lx = 0; lx < 16; lx++)
      for (let y = 0; y < 3; y++) chunk.set(lx, y, lz, 3);
}
```
Task 4 会替换它。

- [ ] **Step 1: 写失败测试**

`test/chunk.test.js`:
```js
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
    expect(c.get(0, 0, 0)).toBe(3); // 桩地形填充的石头，未被破坏
  });
});
```

`test/world.test.js`:
```js
import { describe, it, expect } from 'vitest';
import { World } from '../src/world/world.js';

describe('World', () => {
  it('get/set works across chunk borders with negative coords', () => {
    const w = new World(1);
    w.setBlock(-1, 10, -1, 7);
    expect(w.getBlock(-1, 10, -1)).toBe(7);
    expect(w.getBlock(-16, 10, -16)).toBe(3); // 相邻 chunk 自动生成的桩地形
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
```

- [ ] **Step 2: 跑测试确认失败**

Run: `npm test`
Expected: FAIL — 模块不存在

- [ ] **Step 3: 实现 chunk.js、terrain.js 桩、world.js**

`src/world/chunk.js`:
```js
export const CHUNK_SIZE = 16;
export const CHUNK_HEIGHT = 64;

export class Chunk {
  constructor(cx, cz) {
    this.cx = cx;
    this.cz = cz;
    this.data = new Uint8Array(CHUNK_SIZE * CHUNK_HEIGHT * CHUNK_SIZE);
  }

  static index(lx, y, lz) {
    return y * CHUNK_SIZE * CHUNK_SIZE + lz * CHUNK_SIZE + lx;
  }

  inRange(lx, y, lz) {
    return lx >= 0 && lx < CHUNK_SIZE && lz >= 0 && lz < CHUNK_SIZE && y >= 0 && y < CHUNK_HEIGHT;
  }

  get(lx, y, lz) {
    if (!this.inRange(lx, y, lz)) return 0;
    return this.data[Chunk.index(lx, y, lz)];
  }

  set(lx, y, lz, id) {
    if (!this.inRange(lx, y, lz)) return;
    this.data[Chunk.index(lx, y, lz)] = id;
  }
}
```

`src/world/terrain.js`（桩，Task 4 替换）:
```js
export function generateChunk(chunk) {
  for (let lz = 0; lz < 16; lz++)
    for (let lx = 0; lx < 16; lx++)
      for (let y = 0; y < 3; y++) chunk.set(lx, y, lz, 3);
}
```

`src/world/world.js`:
```js
import { Chunk, CHUNK_SIZE, CHUNK_HEIGHT } from './chunk.js';
import { generateChunk } from './terrain.js';

export class World {
  constructor(seed = 1337) {
    this.seed = seed;
    this.chunks = new Map();      // key "cx,cz" -> Chunk
    this.dirty = new Set();       // 待重建 mesh 的 chunk key
    this.overrides = new Map();   // key -> Map(chunk内index -> id)，用于存档
  }

  key(cx, cz) {
    return cx + ',' + cz;
  }

  getChunk(cx, cz) {
    const k = this.key(cx, cz);
    let c = this.chunks.get(k);
    if (!c) {
      c = new Chunk(cx, cz);
      generateChunk(c, this.noise2D, this.seed);
      const ov = this.overrides.get(k);
      if (ov) for (const [idx, id] of ov) c.data[idx] = id;
      this.chunks.set(k, c);
      this.dirty.add(k);
    }
    return c;
  }

  getBlock(x, y, z) {
    if (y < 0 || y >= CHUNK_HEIGHT) return 0;
    const cx = Math.floor(x / CHUNK_SIZE);
    const cz = Math.floor(z / CHUNK_SIZE);
    return this.getChunk(cx, cz).get(x - cx * CHUNK_SIZE, y, z - cz * CHUNK_SIZE);
  }

  setBlock(x, y, z, id) {
    if (y < 0 || y >= CHUNK_HEIGHT) return;
    const cx = Math.floor(x / CHUNK_SIZE);
    const cz = Math.floor(z / CHUNK_SIZE);
    const lx = x - cx * CHUNK_SIZE;
    const lz = z - cz * CHUNK_SIZE;
    this.getChunk(cx, cz).set(lx, y, lz, id);

    const k = this.key(cx, cz);
    this.dirty.add(k);
    if (lx === 0) this.dirty.add(this.key(cx - 1, cz));
    if (lx === CHUNK_SIZE - 1) this.dirty.add(this.key(cx + 1, cz));
    if (lz === 0) this.dirty.add(this.key(cx, cz - 1));
    if (lz === CHUNK_SIZE - 1) this.dirty.add(this.key(cx, cz + 1));

    let ov = this.overrides.get(k);
    if (!ov) { ov = new Map(); this.overrides.set(k, ov); }
    ov.set(Chunk.index(lx, y, lz), id);
  }
}
```

- [ ] **Step 4: 跑测试确认通过**

Run: `npm test`
Expected: PASS

- [ ] **Step 5: Commit**

```bash
git add -A
git commit -m "feat: chunk storage and world block access with dirty tracking"
```

---

### Task 4: 地形生成（simplex 噪声 + 树）

**Files:**
- Modify: `src/world/terrain.js`（整体替换桩）
- Create: `src/world/noise.js`
- Test: `test/terrain.test.js`

**Interfaces:**
- Consumes: `Chunk`（chunk.js）。
- Produces: `generateChunk(chunk, noise2D, seed)` — 填充地形与树，签名与 Task 3 桩一致。
- Produces: `mulberry32(seed)` 与 `hash2(seed, x, z)`（0..1 确定性哈希）。
- World 需要在构造时创建 `this.noise2D`：**修改 world.js 构造函数**，在 `this.overrides` 后加：
```js
    this.noise2D = createNoise2D(mulberry32(seed));
```
并加 import：`import { createNoise2D } from 'simplex-noise'; import { mulberry32 } from './noise.js';`

- [ ] **Step 1: 写失败测试**

`test/terrain.test.js`:
```js
import { describe, it, expect } from 'vitest';
import { createNoise2D } from 'simplex-noise';
import { Chunk, CHUNK_HEIGHT } from '../src/world/chunk.js';
import { generateChunk, terrainHeight } from '../src/world/terrain.js';
import { mulberry32, hash2 } from '../src/world/noise.js';

describe('noise', () => {
  it('hash2 is deterministic and in [0,1)', () => {
    expect(hash2(7, 3, 5)).toBe(hash2(7, 3, 5));
    expect(hash2(7, 3, 5)).not.toBe(hash2(7, 3, 6));
    for (let i = 0; i < 100; i++) {
      const v = hash2(i, i * 3, -i);
      expect(v).toBeGreaterThanOrEqual(0);
      expect(v).toBeLessThan(1);
    }
  });
});

describe('terrain', () => {
  it('same seed generates identical chunks', () => {
    const a = new Chunk(2, -3);
    const b = new Chunk(2, -3);
    generateChunk(a, createNoise2D(mulberry32(99)), 99);
    generateChunk(b, createNoise2D(mulberry32(99)), 99);
    expect(Array.from(a.data)).toEqual(Array.from(b.data));
  });

  it('height stays within safe bounds', () => {
    const noise = createNoise2D(mulberry32(1));
    for (let i = 0; i < 500; i++) {
      const h = terrainHeight(noise, i * 13 - 1000, i * 7);
      expect(h).toBeGreaterThanOrEqual(2);
      expect(h).toBeLessThanOrEqual(CHUNK_HEIGHT - 16);
    }
  });

  it('surface is grass or sand, with dirt/stone below', () => {
    const c = new Chunk(0, 0);
    generateChunk(c, createNoise2D(mulberry32(5)), 5);
    for (let lx = 0; lx < 16; lx++) {
      for (let lz = 0; lz < 16; lz++) {
        let top = -1;
        for (let y = CHUNK_HEIGHT - 1; y >= 0; y--) {
          if (c.get(lx, y, lz) !== 0 && c.get(lx, y, lz) !== 6) { top = y; break; }
        }
        expect(top).toBeGreaterThanOrEqual(1);
        const topId = c.get(lx, top, lz);
        expect([1, 4, 5]).toContain(topId); // 草、沙、或原木（树干）
      }
    }
  });
});
```

- [ ] **Step 2: 跑测试确认失败**

Run: `npm test`
Expected: FAIL — terrain.js 没有 terrainHeight 导出

- [ ] **Step 3: 实现 noise.js 与 terrain.js**

`src/world/noise.js`:
```js
export function mulberry32(seed) {
  let a = seed >>> 0;
  return function () {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function hash2(seed, x, z) {
  let h = (seed ^ Math.imul(x, 374761393) ^ Math.imul(z, 668265263)) >>> 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177) >>> 0;
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}
```

`src/world/terrain.js`（替换整个文件）:
```js
import { CHUNK_SIZE, CHUNK_HEIGHT } from './chunk.js';
import { hash2 } from './noise.js';

const BASE = 24;
const AMP = 10;
const SEA_LEVEL = 20; // 低于等于此高度的地表为沙子

export function terrainHeight(noise2D, x, z) {
  const n = noise2D(x / 48, z / 48) + 0.5 * noise2D(x / 16, z / 16);
  const h = Math.round(BASE + n * AMP);
  return Math.max(2, Math.min(CHUNK_HEIGHT - 16, h));
}

export function generateChunk(chunk, noise2D, seed) {
  const x0 = chunk.cx * CHUNK_SIZE;
  const z0 = chunk.cz * CHUNK_SIZE;
  for (let lz = 0; lz < CHUNK_SIZE; lz++) {
    for (let lx = 0; lx < CHUNK_SIZE; lx++) {
      const wx = x0 + lx;
      const wz = z0 + lz;
      const h = terrainHeight(noise2D, wx, wz);
      const sandy = h <= SEA_LEVEL;
      for (let y = 0; y <= h; y++) {
        let id;
        if (y === h) id = sandy ? 4 : 1;
        else if (y >= h - 3) id = sandy ? 4 : 2;
        else id = 3;
        chunk.set(lx, y, lz, id);
      }
    }
  }
  // 树：只在 chunk 内部（2..13）生成，避免跨 chunk 写入
  for (let lz = 2; lz <= 13; lz++) {
    for (let lx = 2; lx <= 13; lx++) {
      const wx = x0 + lx;
      const wz = z0 + lz;
      const h = terrainHeight(noise2D, wx, wz);
      if (h <= SEA_LEVEL) continue;
      if (hash2(seed, wx, wz) > 0.02) continue;
      const trunk = 4 + ((hash2(seed + 1, wx, wz) * 2) | 0);
      for (let i = 1; i <= trunk; i++) chunk.set(lx, h + i, lz, 5);
      for (let dy = trunk - 2; dy <= trunk + 1; dy++) {
        const r = dy >= trunk ? 1 : 2;
        for (let dx = -r; dx <= r; dx++) {
          for (let dz = -r; dz <= r; dz++) {
            if (dx === 0 && dz === 0 && dy <= trunk) continue;
            if (chunk.get(lx + dx, h + dy, lz + dz) === 0) {
              chunk.set(lx + dx, h + dy, lz + dz, 6);
            }
          }
        }
      }
    }
  }
}
```

- [ ] **Step 4: 修改 world.js 接入 noise2D**

按 Interfaces 中的说明修改 `src/world/world.js` 构造函数与 import。

同时修正 Task 3 测试对桩地形的依赖：`test/world.test.js` 中 `getBlock(-16, 10, -16)` 期望 3、`c.get(0,0,0)` 期望 3 —— 真实地形在 y=10、y=0 处也是石头（高度 ≥2 的分层保证 y=0..h-4 是石头），但 chunk.test.js 的 `expect(c.get(0, 0, 0)).toBe(3)` 用的是 `new Chunk(0,0)` 未生成地形，应为 0。**修正 chunk.test.js 该断言为 `expect(c.get(0, 0, 0)).toBe(0)`**；world.test.js 的 `-16,10,-16` 断言改为先 `w.setBlock(-16, 10, -16, 8)` 再期望 8，并另起一行验证自动生成：`expect(w.getBlock(-16, 0, -16)).toBe(3)`（y=0 必为石头）。

- [ ] **Step 5: 跑测试确认通过**

Run: `npm test`
Expected: PASS

- [ ] **Step 6: Commit**

```bash
git add -A
git commit -m "feat: simplex terrain generation with trees"
```

---

### Task 5: Mesher —— chunk 数据转 BufferGeometry

**Files:**
- Create: `src/render/mesher.js`
- Test: `test/mesher.test.js`

**Interfaces:**
- Consumes: `World.getBlock(x,y,z)`、`getTile(id, face)`、`BLOCKS[id].transparent`。
- Produces: `buildChunkGeometry(world, cx, cz)` → `{ opaque: Buffers, glass: Buffers }`，其中 `Buffers = { positions: number[], normals: number[], uvs: number[], colors: number[], indices: number[] }`。面数 = `indices.length / 6`。
- UV 约定：图集 4×4，`U = (col + u) / 4`，`V = (row + v) / 4`（`row`、`col` 从 0 起，配合 `flipY=false`）。
- 面剔除规则：邻居为空气 → 生成面；邻居为玻璃且自身非玻璃 → 生成面；自身为玻璃且邻居为玻璃 → 不生成；其余（邻居不透明）→ 不生成。

- [ ] **Step 1: 写失败测试**

`test/mesher.test.js`:
```js
import { describe, it, expect } from 'vitest';
import { World } from '../src/world/world.js';
import { buildChunkGeometry } from '../src/render/mesher.js';

// 全空世界（绕过地形）：直接操作 chunk 数据
function emptyWorld() {
  const w = new World(1);
  const c = w.getChunk(0, 0);
  c.data.fill(0);
  return w;
}

function faceCount(buffers) {
  return buffers.indices.length / 6;
}

describe('mesher', () => {
  it('empty chunk produces no faces', () => {
    const w = emptyWorld();
    const g = buildChunkGeometry(w, 0, 0);
    expect(faceCount(g.opaque)).toBe(0);
    expect(faceCount(g.glass)).toBe(0);
  });

  it('single isolated block produces 6 faces with shading colors', () => {
    const w = emptyWorld();
    w.getChunk(0, 0).set(8, 30, 8, 3); // 石头，远离边界避免相邻 chunk 地形干扰
    const g = buildChunkGeometry(w, 0, 0);
    expect(faceCount(g.opaque)).toBe(6);
    expect(g.opaque.positions.length).toBe(6 * 4 * 3);
    const shades = new Set();
    for (let f = 0; f < 6; f++) shades.add(g.opaque.colors[f * 12]);
    expect(shades).toEqual(new Set([1.0, 0.5, 0.7, 0.8]));
  });

  it('buried block produces no faces', () => {
    const w = emptyWorld();
    const c = w.getChunk(0, 0);
    for (let x = 7; x <= 9; x++)
      for (let y = 29; y <= 31; y++)
        for (let z = 7; z <= 9; z++) c.set(x, y, z, 3);
    const g = buildChunkGeometry(w, 0, 0);
    // 3×3×3 只有外壳面：每方向 9 面 × 6 方向
    expect(faceCount(g.opaque)).toBe(54);
  });

  it('glass adjacent to glass culls shared face, opaque next to glass keeps it', () => {
    const w = emptyWorld();
    const c = w.getChunk(0, 0);
    c.set(4, 30, 4, 9);
    c.set(5, 30, 4, 9);  // 玻璃-玻璃：共享面剔除 → 6+6-2=10
    c.set(4, 30, 5, 3);  // 石头贴玻璃：两者都保留面 → +6
    const g = buildChunkGeometry(w, 0, 0);
    expect(faceCount(g.glass)).toBe(10);
    expect(faceCount(g.opaque)).toBe(6);
  });
});
```

注意：测试用的 `new World(1)` 会自动生成地形，只清空 `getChunk(0,0)` 的数据；方块放在 chunk 内部（坐标 4-9、y≈30）远离边界，相邻 chunk 的地形（y≤48 内有方块）不会影响这些位置……但相邻 chunk 的地形高度可达 48，y=30 处相邻 chunk 内部**有**方块，不过那只影响 chunk 边界列（lx=0/15）的剔除，测试方块都在内部，不受影响。

- [ ] **Step 2: 跑测试确认失败**

Run: `npm test`
Expected: FAIL — mesher.js 不存在

- [ ] **Step 3: 实现 mesher.js**

`src/render/mesher.js`:
```js
import { CHUNK_SIZE, CHUNK_HEIGHT } from '../world/chunk.js';
import { BLOCKS, getTile } from './blocks.js';

// corners: [x, y, z, u, v]，按逆时针（从外侧看）排列，索引 (0,1,2)(2,1,3)
const FACES = [
  { dir: [-1, 0, 0], shade: 0.7, face: 'side', corners: [[0, 1, 0, 0, 1], [0, 0, 0, 0, 0], [0, 1, 1, 1, 1], [0, 0, 1, 1, 0]] },
  { dir: [1, 0, 0], shade: 0.7, face: 'side', corners: [[1, 1, 1, 0, 1], [1, 0, 1, 0, 0], [1, 1, 0, 1, 1], [1, 0, 0, 1, 0]] },
  { dir: [0, -1, 0], shade: 0.5, face: 'bottom', corners: [[1, 0, 1, 1, 0], [0, 0, 1, 0, 0], [1, 0, 0, 1, 1], [0, 0, 0, 0, 1]] },
  { dir: [0, 1, 0], shade: 1.0, face: 'top', corners: [[0, 1, 1, 1, 1], [1, 1, 1, 0, 1], [0, 1, 0, 1, 0], [1, 1, 0, 0, 0]] },
  { dir: [0, 0, -1], shade: 0.8, face: 'side', corners: [[1, 0, 0, 0, 0], [0, 0, 0, 1, 0], [1, 1, 0, 0, 1], [0, 1, 0, 1, 1]] },
  { dir: [0, 0, 1], shade: 0.8, face: 'side', corners: [[0, 0, 1, 0, 0], [1, 0, 1, 1, 0], [0, 1, 1, 0, 1], [1, 1, 1, 1, 1]] },
];

function newBuffers() {
  return { positions: [], normals: [], uvs: [], colors: [], indices: [] };
}

export function buildChunkGeometry(world, cx, cz) {
  const opaque = newBuffers();
  const glass = newBuffers();
  const x0 = cx * CHUNK_SIZE;
  const z0 = cz * CHUNK_SIZE;

  for (let y = 0; y < CHUNK_HEIGHT; y++) {
    for (let lz = 0; lz < CHUNK_SIZE; lz++) {
      for (let lx = 0; lx < CHUNK_SIZE; lx++) {
        const id = world.getBlock(x0 + lx, y, z0 + lz);
        if (id === 0) continue;
        const selfGlass = BLOCKS[id].transparent;
        const out = selfGlass ? glass : opaque;

        for (const f of FACES) {
          const nx = x0 + lx + f.dir[0];
          const ny = y + f.dir[1];
          const nz = z0 + lz + f.dir[2];
          const nid = world.getBlock(nx, ny, nz);
          if (nid !== 0) {
            const nGlass = BLOCKS[nid].transparent;
            if (!nGlass) continue;              // 邻居不透明 → 剔除
            if (selfGlass && nGlass) continue;  // 玻璃-玻璃 → 剔除
          }
          const tile = getTile(id, f.face);
          const col = tile % 4;
          const row = (tile / 4) | 0;
          const base = out.positions.length / 3;
          for (const [px, py, pz, u, v] of f.corners) {
            out.positions.push(x0 + lx + px, y + py, z0 + lz + pz);
            out.normals.push(f.dir[0], f.dir[1], f.dir[2]);
            out.uvs.push((col + u) / 4, (row + v) / 4);
            out.colors.push(f.shade, f.shade, f.shade);
          }
          out.indices.push(base, base + 1, base + 2, base + 2, base + 1, base + 3);
        }
      }
    }
  }
  return { opaque, glass };
}
```

- [ ] **Step 4: 跑测试确认通过**

Run: `npm test`
Expected: PASS（注意 3×3×3 测试中 54 = 6 方向 × 9 面）

- [ ] **Step 5: Commit**

```bash
git add -A
git commit -m "feat: chunk mesher with face culling and baked shading"
```

---

### Task 6: 渲染接线 —— chunk 网格管理 + 无限地形

**Files:**
- Create: `src/render/chunkMeshes.js`
- Modify: `src/main.js`（整体替换为游戏主循环）
- Test: `test/chunkMeshes.test.js`

**Interfaces:**
- Consumes: `buildChunkGeometry`、`createAtlas`、`World`。
- Produces: `class ChunkMeshes { constructor(scene, world); ensureAround(px, pz, radius); processQueue(budgetMs); rebuildDirty() }`。`ensureAround` 把缺 mesh 的 chunk 入队；`processQueue` 按毫秒预算构建；`rebuildDirty` 处理 `world.dirty` 并清空。
- Produces（main.js）：临时固定相机环绕观察地形（Task 8 替换为第一人称控制）。

- [ ] **Step 1: 写失败测试（队列与脏重建逻辑，mock geometry 构建）**

`test/chunkMeshes.test.js`:
```js
import { describe, it, expect, vi } from 'vitest';
import { ChunkMeshes } from '../src/render/chunkMeshes.js';
import { World } from '../src/world/world.js';

// 不创建真实 THREE.Scene —— 传入最小桩
function fakeScene() {
  return { added: [], removed: [], add(o) { this.added.push(o); }, remove(o) { this.removed.push(o); } };
}

describe('ChunkMeshes', () => {
  it('ensureAround enqueues missing chunks once', () => {
    const w = new World(1);
    const cm = new ChunkMeshes(fakeScene(), w);
    cm.ensureAround(0, 0, 2);
    const n = cm.queue.length;
    expect(n).toBeGreaterThan(0);
    cm.ensureAround(0, 0, 2);
    expect(cm.queue.length).toBe(n); // 不重复入队
  });

  it('processQueue builds meshes within budget and drains queue', () => {
    const w = new World(1);
    const cm = new ChunkMeshes(fakeScene(), w);
    cm.ensureAround(0, 0, 1);
    cm.processQueue(1000);
    expect(cm.queue.length).toBe(0);
    expect(cm.meshes.size).toBeGreaterThan(0);
  });

  it('rebuildDirty rebuilds modified chunk and clears dirty set', () => {
    const w = new World(1);
    const cm = new ChunkMeshes(fakeScene(), w);
    cm.ensureAround(0, 0, 1);
    cm.processQueue(1000);
    w.setBlock(3, 40, 3, 8); // 在地形之上放一个砖块
    expect(w.dirty.size).toBeGreaterThan(0);
    cm.rebuildDirty();
    expect(w.dirty.size).toBe(0);
  });
});
```

- [ ] **Step 2: 跑测试确认失败**

Run: `npm test`
Expected: FAIL — chunkMeshes.js 不存在

- [ ] **Step 3: 实现 chunkMeshes.js**

`src/render/chunkMeshes.js`:
```js
import * as THREE from 'three';
import { buildChunkGeometry } from './mesher.js';
import { createAtlas } from './textures.js';

function toGeometry(b) {
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(b.positions, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(b.normals, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(b.uvs, 2));
  g.setAttribute('color', new THREE.Float32BufferAttribute(b.colors, 3));
  g.setIndex(b.indices);
  return g;
}

export class ChunkMeshes {
  constructor(scene, world) {
    this.scene = scene;
    this.world = world;
    this.meshes = new Map();   // key -> { opaque: Mesh, glass: Mesh }
    this.queue = [];           // 待构建的 "cx,cz"
    this.queued = new Set();
    const { texture } = createAtlas();
    this.opaqueMat = new THREE.MeshBasicMaterial({ map: texture, vertexColors: true });
    this.glassMat = new THREE.MeshBasicMaterial({
      map: texture, vertexColors: true, transparent: true, depthWrite: false,
    });
  }

  ensureAround(px, pz, radius = 6) {
    const ccx = Math.floor(px / 16);
    const ccz = Math.floor(pz / 16);
    for (let dz = -radius; dz <= radius; dz++) {
      for (let dx = -radius; dx <= radius; dx++) {
        if (dx * dx + dz * dz > radius * radius) continue;
        const k = this.world.key(ccx + dx, ccz + dz);
        if (!this.meshes.has(k) && !this.queued.has(k)) {
          this.queue.push(k);
          this.queued.add(k);
        }
      }
    }
  }

  buildChunk(k) {
    const [cx, cz] = k.split(',').map(Number);
    this.world.getChunk(cx, cz); // 确保数据已生成
    const { opaque, glass } = buildChunkGeometry(this.world, cx, cz);
    this.disposeMesh(k);
    const entry = { opaque: null, glass: null };
    if (opaque.indices.length) {
      entry.opaque = new THREE.Mesh(toGeometry(opaque), this.opaqueMat);
      this.scene.add(entry.opaque);
    }
    if (glass.indices.length) {
      entry.glass = new THREE.Mesh(toGeometry(glass), this.glassMat);
      this.scene.add(entry.glass);
    }
    this.meshes.set(k, entry);
  }

  disposeMesh(k) {
    const old = this.meshes.get(k);
    if (old) {
      for (const m of [old.opaque, old.glass]) {
        if (m) { this.scene.remove(m); m.geometry.dispose(); }
      }
    }
  }

  processQueue(budgetMs = 6) {
    const start = performance.now();
    while (this.queue.length && performance.now() - start < budgetMs) {
      const k = this.queue.shift();
      this.queued.delete(k);
      this.buildChunk(k);
    }
  }

  rebuildDirty() {
    for (const k of this.world.dirty) {
      if (this.meshes.has(k)) this.buildChunk(k);
    }
    this.world.dirty.clear();
  }
}
```

- [ ] **Step 4: 跑测试确认通过，然后替换 main.js 为地形观察场景**

Run: `npm test` → Expected: PASS

`src/main.js`（整体替换）:
```js
import * as THREE from 'three';
import { setupSky } from './render/sky.js';
import { World } from './world/world.js';
import { ChunkMeshes } from './render/chunkMeshes.js';

let renderer;
try {
  renderer = new THREE.WebGLRenderer({ canvas: document.getElementById('game') });
} catch (e) {
  document.getElementById('error').style.display = 'flex';
  throw e;
}
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));

const scene = new THREE.Scene();
setupSky(scene);

const camera = new THREE.PerspectiveCamera(75, window.innerWidth / window.innerHeight, 0.1, 300);
const world = new World(1337);
const chunkMeshes = new ChunkMeshes(scene, world);

window.addEventListener('resize', () => {
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(window.innerWidth, window.innerHeight);
});

let t = 0;
renderer.setAnimationLoop(() => {
  t += 0.0016;
  const cx = Math.cos(t) * 60;
  const cz = Math.sin(t) * 60;
  camera.position.set(cx, 55, cz);
  camera.lookAt(0, 24, 0);
  chunkMeshes.ensureAround(camera.position.x, camera.position.z, 6);
  chunkMeshes.processQueue(6);
  chunkMeshes.rebuildDirty();
  renderer.render(scene, camera);
});
```

- [ ] **Step 5: 验证构建 + 手动确认**

Run: `npm run build` → Expected: 成功
Run: `npm run dev`，浏览器打开 → 应看到环绕视角下的像素风地形（草地、树、低处沙子）。此步由执行者肉眼确认或留待最终试玩。

- [ ] **Step 6: Commit**

```bash
git add -A
git commit -m "feat: chunk mesh manager and infinite terrain rendering"
```

---

### Task 7: 体素射线（DDA）

**Files:**
- Create: `src/interaction/raycast.js`
- Test: `test/raycast.test.js`

**Interfaces:**
- Consumes: `World.getBlock`。
- Produces: `raycast(world, origin, dir, maxDist = 6)` → 命中返回 `{ x, y, z, nx, ny, nz, dist }`（方块整数坐标 + 命中面的外法线 + 距离），未命中返回 `null`。`dir` 无需归一化（函数内部归一）。

- [ ] **Step 1: 写失败测试**

`test/raycast.test.js`:
```js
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
```

注意：`worldWith` 里 `setBlock` 会在 y<地形高度处与地形共存；测试把方块放在 y=10~12，而 chunk(0,0) 数据已清空但**相邻 chunk 未清空**——射线范围在 chunk(0,0) 内部，不受影响。另外 `setBlock` 对已 fill(0) 的 chunk 写入正常。

但 `worldWith` 清空了 `(0,0)` 却没清相邻 chunk：向下射线 `(3.5,15,3.5)` 经过的全在 `(0,0)` 内，OK。命中后 `expect(hit).toMatchObject` 不涉及邻居。

- [ ] **Step 2: 跑测试确认失败**

Run: `npm test`
Expected: FAIL — raycast.js 不存在

- [ ] **Step 3: 实现 raycast.js（Amanatides & Woo DDA）**

`src/interaction/raycast.js`:
```js
export function raycast(world, origin, dir, maxDist = 6) {
  let dx = dir.x, dy = dir.y, dz = dir.z;
  const len = Math.hypot(dx, dy, dz);
  if (len === 0) return null;
  dx /= len; dy /= len; dz /= len;

  let x = Math.floor(origin.x);
  let y = Math.floor(origin.y);
  let z = Math.floor(origin.z);

  const stepX = dx > 0 ? 1 : -1;
  const stepY = dy > 0 ? 1 : -1;
  const stepZ = dz > 0 ? 1 : -1;
  const tDeltaX = dx !== 0 ? Math.abs(1 / dx) : Infinity;
  const tDeltaY = dy !== 0 ? Math.abs(1 / dy) : Infinity;
  const tDeltaZ = dz !== 0 ? Math.abs(1 / dz) : Infinity;
  let tMaxX = dx !== 0 ? (dx > 0 ? x + 1 - origin.x : origin.x - x) * tDeltaX : Infinity;
  let tMaxY = dy !== 0 ? (dy > 0 ? y + 1 - origin.y : origin.y - y) * tDeltaY : Infinity;
  let tMaxZ = dz !== 0 ? (dz > 0 ? z + 1 - origin.z : origin.z - z) * tDeltaZ : Infinity;

  let nx = 0, ny = 0, nz = 0;
  let t = 0;
  // 起点若在方块内立即命中
  if (world.getBlock(x, y, z) !== 0) return { x, y, z, nx, ny, nz, dist: 0 };

  while (t <= maxDist) {
    if (tMaxX <= tMaxY && tMaxX <= tMaxZ) {
      x += stepX; t = tMaxX; tMaxX += tDeltaX; nx = -stepX; ny = 0; nz = 0;
    } else if (tMaxY <= tMaxZ) {
      y += stepY; t = tMaxY; tMaxY += tDeltaY; nx = 0; ny = -stepY; nz = 0;
    } else {
      z += stepZ; t = tMaxZ; tMaxZ += tDeltaZ; nx = 0; ny = 0; nz = -stepZ;
    }
    if (t > maxDist) break;
    if (world.getBlock(x, y, z) !== 0) {
      return { x, y, z, nx, ny, nz, dist: t };
    }
  }
  return null;
}
```

- [ ] **Step 4: 跑测试确认通过**

Run: `npm test`
Expected: PASS

- [ ] **Step 5: Commit**

```bash
git add -A
git commit -m "feat: DDA voxel raycast"
```

---

### Task 8: 玩家物理与第一人称控制

**Files:**
- Create: `src/player/physics.js`
- Create: `src/player/player.js`
- Create: `src/player/controls.js`
- Modify: `src/main.js`（接入玩家，替换环绕相机）
- Test: `test/physics.test.js`

**Interfaces:**
- Produces: `PLAYER = { w: 0.6, h: 1.8, eye: 1.62 }`。
- Produces: `moveAxis(world, box, size, axis, amount)` → `boolean`（是否碰撞）。`box`/`size` 为 `{x,y,z}`；`box` 是 AABB 最小角，函数原地修改并钳制。
- Produces: `class Player { pos, vel, yaw, pitch, fly, onGround, update(dt, input, world) }`。`pos` 为脚底中心。`input = { forward, back, left, right, jump, down, sprint }` 布尔集。
- Produces: `setupControls(canvas, player, onAction)` → `{ input }`。处理 PointerLock、键盘、双击空格切飞行；`onAction(button)` 回调鼠标按下（0=左 2=右），仅在锁定时触发。

- [ ] **Step 1: 写失败测试**

`test/physics.test.js`:
```js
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
```

- [ ] **Step 2: 跑测试确认失败**

Run: `npm test`
Expected: FAIL — physics.js 不存在

- [ ] **Step 3: 实现 physics.js、player.js、controls.js**

`src/player/physics.js`:
```js
export const PLAYER = { w: 0.6, h: 1.8, eye: 1.62 };
const EPS = 0.001;

// 对 AABB 覆盖到的每个实心方块调用 cb(x, y, z)
function eachSolid(world, bx, by, bz, sx, sy, sz, cb) {
  const x0 = Math.floor(bx), x1 = Math.floor(bx + sx - EPS);
  const y0 = Math.floor(by), y1 = Math.floor(by + sy - EPS);
  const z0 = Math.floor(bz), z1 = Math.floor(bz + sz - EPS);
  for (let x = x0; x <= x1; x++)
    for (let y = y0; y <= y1; y++)
      for (let z = z0; z <= z1; z++)
        if (world.getBlock(x, y, z) !== 0) cb(x, y, z);
}

// 沿单轴移动 AABB（box 为最小角），若撞上实心方块则钳制到方块表面并返回 true。
// 注意：钳制必须取所有重叠实心方块中最贴近运动方向的那个面，
// 不能简单 floor()+1 —— 高速下一帧可能穿透超过 1 格。
export function moveAxis(world, box, size, axis, amount) {
  box[axis] += amount;
  let found = false;
  let bound = amount > 0 ? Infinity : -Infinity;
  eachSolid(world, box.x, box.y, box.z, size.x, size.y, size.z, (x, y, z) => {
    found = true;
    const v = { x, y, z }[axis];
    if (amount > 0) bound = Math.min(bound, v);   // 最近的方块底面/左面/背面
    else bound = Math.max(bound, v + 1);          // 最高的方块顶面/右面/前面
  });
  if (!found) return false;
  box[axis] = amount > 0 ? bound - size[axis] - EPS : bound;
  return true;
}
```

`src/player/player.js`:
```js
import { PLAYER, moveAxis } from './physics.js';

const WALK = 4.3;
const FLY = 10.0;
const GRAVITY = 25;
const JUMP_V = 8.5;
const SIZE = { x: PLAYER.w, y: PLAYER.h, z: PLAYER.w };

export class Player {
  constructor(world) {
    this.world = world;
    this.pos = { x: 8, y: 50, z: 8 }; // 脚底中心，出生后会落到地面
    this.vel = { x: 0, y: 0, z: 0 };
    this.yaw = 0;
    this.pitch = 0;
    this.fly = false;
    this.onGround = false;
  }

  box() {
    return { x: this.pos.x - PLAYER.w / 2, y: this.pos.y, z: this.pos.z - PLAYER.w / 2 };
  }

  update(dt, input) {
    const speed = this.fly ? FLY : WALK;
    const sin = Math.sin(this.yaw), cos = Math.cos(this.yaw);
    let mx = 0, mz = 0;
    if (input.forward) mz -= 1;
    if (input.back) mz += 1;
    if (input.left) mx -= 1;
    if (input.right) mx += 1;
    const len = Math.hypot(mx, mz) || 1;
    mx = (mx / len) * speed; mz = (mz / len) * speed;
    // 旋转到世界方向（yaw 绕 Y；相机前方水平分量为 (-sin(yaw), -cos(yaw))）
    this.vel.x = mx * cos + mz * sin;
    this.vel.z = -mx * sin + mz * cos;

    if (this.fly) {
      this.vel.y = (input.jump ? FLY : 0) + (input.down ? -FLY : 0);
    } else {
      this.vel.y -= GRAVITY * dt;
      if (this.vel.y < -40) this.vel.y = -40;
      if (input.jump && this.onGround) this.vel.y = JUMP_V;
    }

    const box = this.box();
    if (moveAxis(this.world, box, SIZE, 'x', this.vel.x * dt)) this.vel.x = 0;
    if (moveAxis(this.world, box, SIZE, 'z', this.vel.z * dt)) this.vel.z = 0;
    const hitY = moveAxis(this.world, box, SIZE, 'y', this.vel.y * dt);
    this.onGround = hitY && this.vel.y < 0;
    if (hitY) this.vel.y = 0;

    this.pos.x = box.x + PLAYER.w / 2;
    this.pos.y = box.y;
    this.pos.z = box.z + PLAYER.w / 2;
  }

  eyePos() {
    return { x: this.pos.x, y: this.pos.y + PLAYER.eye, z: this.pos.z };
  }

  // 玩家 AABB 是否与方块 (x,y,z) 相交（放置方块时防止卡进自己）
  intersectsBlock(x, y, z) {
    const b = this.box();
    return b.x < x + 1 && b.x + PLAYER.w > x &&
           b.y < y + 1 && b.y + PLAYER.h > y &&
           b.z < z + 1 && b.z + PLAYER.w > z;
  }
}
```

`src/player/controls.js`:
```js
export function setupControls(canvas, player, onAction) {
  const input = { forward: false, back: false, left: false, right: false, jump: false, down: false };
  let locked = false;
  let lastSpace = 0;

  canvas.addEventListener('click', () => {
    if (!locked) canvas.requestPointerLock();
  });
  document.addEventListener('pointerlockchange', () => {
    locked = document.pointerLockElement === canvas;
    document.getElementById('hint')?.classList.toggle('hidden', locked);
  });
  document.addEventListener('pointerlockerror', () => {
    const hint = document.getElementById('hint');
    if (hint) hint.textContent = '鼠标锁定失败，请再点击一次';
  });

  document.addEventListener('mousemove', (e) => {
    if (!locked) return;
    player.yaw -= e.movementX * 0.0022;
    player.pitch -= e.movementY * 0.0022;
    player.pitch = Math.max(-Math.PI / 2 + 0.01, Math.min(Math.PI / 2 - 0.01, player.pitch));
  });

  document.addEventListener('mousedown', (e) => {
    if (locked && (e.button === 0 || e.button === 2)) onAction(e.button);
  });
  document.addEventListener('contextmenu', (e) => e.preventDefault());

  const keyMap = { KeyW: 'forward', KeyS: 'back', KeyA: 'left', KeyD: 'right', Space: 'jump', ShiftLeft: 'down' };
  document.addEventListener('keydown', (e) => {
    const k = keyMap[e.code];
    if (k) input[k] = true;
    if (e.code === 'Space') {
      const now = performance.now();
      if (now - lastSpace < 300) player.fly = !player.fly;
      lastSpace = now;
      e.preventDefault();
    }
  });
  document.addEventListener('keyup', (e) => {
    const k = keyMap[e.code];
    if (k) input[k] = false;
  });

  return { input, isLocked: () => locked };
}
```

- [ ] **Step 4: 跑测试 + 把玩家接入 main.js**

Run: `npm test` → Expected: PASS

修改 `src/main.js`：删除环绕相机代码，游戏循环改为：
```js
import { Player } from './player/player.js';
import { setupControls } from './player/controls.js';
// ...在 chunkMeshes 创建之后：
const player = new Player(world);
const canvas = document.getElementById('game');
const { input } = setupControls(canvas, player, () => {}); // onAction 在 Task 9 接入

const clock = new THREE.Clock();
renderer.setAnimationLoop(() => {
  const dt = Math.min(clock.getDelta(), 0.05);
  player.update(dt, input);
  const eye = player.eyePos();
  camera.position.set(eye.x, eye.y, eye.z);
  camera.rotation.order = 'YXZ';
  camera.rotation.set(player.pitch, player.yaw, 0);
  chunkMeshes.ensureAround(player.pos.x, player.pos.z, 6);
  chunkMeshes.processQueue(6);
  chunkMeshes.rebuildDirty();
  renderer.render(scene, camera);
});
```
（index.html 需加 `<div id="hint">点击画面开始 — WASD 移动 / 空格跳 / 双击空格飞行</div>` 及样式：固定居中、`pointer-events:none`、`.hidden{display:none}`。）

出生点处理：`new Player(world)` 后加一行落地：`player.pos.y = 40`，让重力自然落地即可（地形最高 48，安全）。若想精确：`while (world.getBlock(8, Math.floor(player.pos.y) - 1, 8) === 0 && player.pos.y > 1) player.pos.y--;`

- [ ] **Step 5: 验证构建**

Run: `npm run build` → Expected: 成功

- [ ] **Step 6: Commit**

```bash
git add -A
git commit -m "feat: first-person controls with physics, collision and fly mode"
```

---

### Task 9: 挖掘 / 放置 / 选块高亮

**Files:**
- Create: `src/interaction/builder.js`
- Modify: `src/main.js`
- Test: `test/builder.test.js`

**Interfaces:**
- Consumes: `raycast`、`Player.eyePos()`、`player.yaw/pitch`、`Player.intersectsBlock`。
- Produces: `lookDir(yaw, pitch)` → `{x,y,z}` 单位向量（与 controls 的旋转约定一致：`camera.rotation.order='YXZ'`）。
- Produces: `class Builder { constructor(world, player); target(): hit|null; dig(); place(id) }`。`dig/place` 返回是否成功。
- Produces: 高亮框 `highlight`（THREE.LineSegments），由 main.js 每帧根据 `builder.target()` 更新位置或隐藏。

- [ ] **Step 1: 写失败测试**

`test/builder.test.js`:
```js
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
```

- [ ] **Step 2: 跑测试确认失败**

Run: `npm test`
Expected: FAIL — builder.js 不存在

- [ ] **Step 3: 实现 builder.js**

`src/interaction/builder.js`:
```js
import { raycast } from './raycast.js';

export function lookDir(yaw, pitch) {
  const cp = Math.cos(pitch);
  return {
    x: -Math.sin(yaw) * cp,
    y: Math.sin(pitch),
    z: -Math.cos(yaw) * cp,
  };
}

export class Builder {
  constructor(world, player) {
    this.world = world;
    this.player = player;
  }

  target() {
    const eye = this.player.eyePos();
    const dir = lookDir(this.player.yaw, this.player.pitch);
    return raycast(this.world, eye, dir, 6);
  }

  dig() {
    const hit = this.target();
    if (!hit) return false;
    this.world.setBlock(hit.x, hit.y, hit.z, 0);
    return true;
  }

  place(id) {
    const hit = this.target();
    if (!hit) return false;
    const x = hit.x + hit.nx, y = hit.y + hit.ny, z = hit.z + hit.nz;
    if (y < 0 || y >= 64) return false;
    if (this.player.intersectsBlock(x, y, z)) return false;
    this.world.setBlock(x, y, z, id);
    return true;
  }
}
```

- [ ] **Step 4: 跑测试 + 接入 main.js**

Run: `npm test` → Expected: PASS

`src/main.js` 修改：
```js
import { Builder } from './interaction/builder.js';
// 创建（player 之后）：
const builder = new Builder(world, player);
const highlight = new THREE.LineSegments(
  new THREE.EdgesGeometry(new THREE.BoxGeometry(1.002, 1.002, 1.002)),
  new THREE.LineBasicMaterial({ color: 0x000000, transparent: true, opacity: 0.6 })
);
highlight.visible = false;
scene.add(highlight);
// setupControls 的 onAction 改为：
// (button) => { if (button === 0) builder.dig(); else builder.place(hotbar.getSelected()); }
// hotbar 在 Task 10 才存在；本任务临时用常量 1（草方块）：
const { input } = setupControls(canvas, player, (button) => {
  if (button === 0) builder.dig();
  else builder.place(1);
});
// 渲染循环内 renderer.render 之前：
const hit = builder.target();
if (hit) {
  highlight.visible = true;
  highlight.position.set(hit.x + 0.5, hit.y + 0.5, hit.z + 0.5);
} else {
  highlight.visible = false;
}
```

- [ ] **Step 5: 验证构建**

Run: `npm run build` → Expected: 成功

- [ ] **Step 6: Commit**

```bash
git add -A
git commit -m "feat: block digging, placing and selection highlight"
```

---

### Task 10: 物品栏与 HUD

**Files:**
- Create: `src/ui/hotbar.js`
- Create: `src/ui/hud.js`
- Modify: `index.html`（加 HUD 容器与样式）
- Modify: `src/main.js`
- Test: `test/hotbar.test.js`

**Interfaces:**
- Consumes: `BLOCKS`、`HOTBAR_IDS`、`createAtlas()` 返回的 `canvas`（用于绘制格子图标）、`raycast` 不需要。
- Produces: `class Hotbar { constructor(atlasCanvas); getSelected(): id; select(i); }`。监听数字键 1-9 与滚轮（仅在 pointer lock 时生效由 main 判断，或内部监听 `pointerlockchange` 自行判断——选择内部自行判断，与 controls 同一约定：`document.pointerLockElement` 非空即锁定）。
- Produces: `class Hud { constructor(); setFps(v); showHint(text)/hideHint(); onReset(cb) }`，含准星、FPS 显示、重置按钮。

- [ ] **Step 1: 写失败测试（纯逻辑部分：选择状态机）**

hotbar 的 DOM 依赖拆出：`src/ui/hotbar.js` 导出纯类 `HotbarState`（无 DOM）供测试，`Hotbar` 包装 DOM。

`test/hotbar.test.js`:
```js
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
```

- [ ] **Step 2: 跑测试确认失败**

Run: `npm test`
Expected: FAIL — hotbar.js 不存在

- [ ] **Step 3: 实现 hotbar.js 与 hud.js，更新 index.html 与 main.js**

`src/ui/hotbar.js`:
```js
import { BLOCKS, HOTBAR_IDS, getTile } from '../render/blocks.js';

export class HotbarState {
  constructor(ids) {
    this.ids = ids;
    this.index = 0;
  }
  getSelected() { return this.ids[this.index]; }
  select(i) {
    if (i >= 0 && i < this.ids.length) this.index = i;
  }
  cycle(dir) {
    this.index = (this.index + dir + this.ids.length) % this.ids.length;
  }
}

const TILE = 16, COLS = 4;

export class Hotbar {
  constructor(atlasCanvas) {
    this.state = new HotbarState(HOTBAR_IDS);
    this.el = document.createElement('div');
    this.el.id = 'hotbar';
    this.slots = HOTBAR_IDS.map((id, i) => {
      const slot = document.createElement('div');
      slot.className = 'slot';
      const icon = document.createElement('canvas');
      icon.width = icon.height = 32;
      const ctx = icon.getContext('2d');
      ctx.imageSmoothingEnabled = false;
      const t = getTile(id, 'side');
      ctx.drawImage(atlasCanvas, (t % COLS) * TILE, ((t / COLS) | 0) * TILE, TILE, TILE, 0, 0, 32, 32);
      slot.appendChild(icon);
      const label = document.createElement('span');
      label.textContent = BLOCKS[id].name;
      slot.appendChild(label);
      this.el.appendChild(slot);
      return slot;
    });
    document.body.appendChild(this.el);
    this.refresh();

    document.addEventListener('keydown', (e) => {
      if (!document.pointerLockElement) return;
      const n = parseInt(e.key, 10);
      if (n >= 1 && n <= 9) { this.state.select(n - 1); this.refresh(); }
    });
    document.addEventListener('wheel', (e) => {
      if (!document.pointerLockElement) return;
      this.state.cycle(e.deltaY > 0 ? 1 : -1);
      this.refresh();
    }, { passive: true });
  }

  refresh() {
    this.slots.forEach((s, i) => s.classList.toggle('active', i === this.state.index));
  }

  getSelected() { return this.state.getSelected(); }
}
```

`src/ui/hud.js`:
```js
export class Hud {
  constructor() {
    const cross = document.createElement('div');
    cross.id = 'crosshair';
    document.body.appendChild(cross);

    this.fps = document.createElement('div');
    this.fps.id = 'fps';
    document.body.appendChild(this.fps);

    const btn = document.createElement('button');
    btn.id = 'reset';
    btn.textContent = '重置世界';
    document.body.appendChild(btn);
    this.resetBtn = btn;
  }
  setFps(v) { this.fps.textContent = v + ' FPS'; }
  onReset(cb) { this.resetBtn.addEventListener('click', cb); }
}
```

`index.html` 的 `<style>` 追加：
```css
#hint { position: fixed; top: 40%; width: 100%; text-align: center; color: #fff;
        font: 18px sans-serif; text-shadow: 1px 1px 2px #000; pointer-events: none; }
#hint.hidden { display: none; }
#crosshair { position: fixed; left: 50%; top: 50%; width: 12px; height: 12px;
             margin: -6px; pointer-events: none; }
#crosshair::before, #crosshair::after { content: ''; position: absolute; background: #fff;
             mix-blend-mode: difference; }
#crosshair::before { left: 5px; top: 0; width: 2px; height: 12px; }
#crosshair::after { left: 0; top: 5px; width: 12px; height: 2px; }
#hotbar { position: fixed; bottom: 12px; left: 50%; transform: translateX(-50%);
          display: flex; gap: 4px; }
.slot { width: 44px; height: 52px; background: rgba(0,0,0,.45); border: 2px solid #666;
        display: flex; flex-direction: column; align-items: center; color: #fff;
        font: 10px sans-serif; }
.slot.active { border-color: #fff; }
.slot canvas { margin-top: 3px; }
#fps { position: fixed; top: 8px; left: 8px; color: #fff; font: 12px monospace;
       text-shadow: 1px 1px 2px #000; }
#reset { position: fixed; top: 8px; right: 8px; }
```

`src/main.js` 修改：
```js
import { Hotbar } from './ui/hotbar.js';
import { Hud } from './ui/hud.js';
import { createAtlas } from './render/textures.js';
// chunkMeshes 创建后：
const atlas = createAtlas(); // 注意：chunkMeshes 内部也建了一份图集；这里仅为图标重建一份独立的，开销可忽略
const hotbar = new Hotbar(atlas.canvas);
const hud = new Hud();
// onAction 中 builder.place(1) 改为 builder.place(hotbar.getSelected())
// 渲染循环内累计帧数，每 0.5s 调一次 hud.setFps
// hud.onReset 在 Task 11 接入存档清理，本任务先 location.reload()
hud.onReset(() => location.reload());
```

- [ ] **Step 4: 跑测试 + 构建**

Run: `npm test` → Expected: PASS
Run: `npm run build` → Expected: 成功

- [ ] **Step 5: Commit**

```bash
git add -A
git commit -m "feat: hotbar UI and HUD (crosshair, fps, reset button)"
```

---

### Task 11: localStorage 存档

**Files:**
- Create: `src/world/storage.js`
- Modify: `src/main.js`
- Test: `test/storage.test.js`

**Interfaces:**
- Consumes: `World.overrides`（`Map<key, Map<index, id>>`）、`world.seed`。
- Produces: `saveWorld(world, storage)` / `loadWorld(seed, storage)` → `Map|null`（可直接赋给 `world.overrides`）/ `clearSave(storage)`。`storage` 参数默认 `globalThis.localStorage`，测试传桩。
- 存档格式：key `voxel-craft-save-v1`，值 JSON `{ seed, chunks: { "cx,cz": { index: id } } }`。
- main.js 行为：启动时 `loadWorld` → 若有存档且 seed 匹配则用其 seed 建 World 并应用 overrides；`world.setBlock` 后防抖 1s 自动保存；`beforeunload` 保存；重置按钮 → `clearSave` + reload。

- [ ] **Step 1: 写失败测试**

`test/storage.test.js`:
```js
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
});
```

- [ ] **Step 2: 跑测试确认失败**

Run: `npm test`
Expected: FAIL — storage.js 不存在

- [ ] **Step 3: 实现 storage.js**

`src/world/storage.js`:
```js
export const SAVE_KEY = 'voxel-craft-save-v1';

export function saveWorld(world, storage = globalThis.localStorage) {
  const chunks = {};
  for (const [k, ov] of world.overrides) {
    chunks[k] = Object.fromEntries(ov);
  }
  storage.setItem(SAVE_KEY, JSON.stringify({ seed: world.seed, chunks }));
}

export function loadWorld(storage = globalThis.localStorage) {
  const raw = storage.getItem(SAVE_KEY);
  if (!raw) return null;
  try {
    const data = JSON.parse(raw);
    const overrides = new Map();
    for (const [k, obj] of Object.entries(data.chunks || {})) {
      const m = new Map();
      for (const [idx, id] of Object.entries(obj)) m.set(Number(idx), id);
      overrides.set(k, m);
    }
    return { seed: data.seed, overrides };
  } catch {
    return null;
  }
}

export function clearSave(storage = globalThis.localStorage) {
  storage.removeItem(SAVE_KEY);
}
```

- [ ] **Step 4: 跑测试 + 接入 main.js**

Run: `npm test` → Expected: PASS

`src/main.js` 修改：
```js
import { saveWorld, loadWorld, clearSave } from './world/storage.js';
// World 创建改为：
const save = loadWorld();
const world = new World(save ? save.seed : (Math.random() * 1e9) | 0);
if (save) world.overrides = save.overrides;
// 自动保存（防抖）：
let saveTimer = null;
function scheduleSave() {
  clearTimeout(saveTimer);
  saveTimer = setTimeout(() => saveWorld(world), 1000);
}
// 包一层 setBlock 以触发保存：直接轮询 dirty 太绕， monkey-patch 最简单：
const origSet = world.setBlock.bind(world);
world.setBlock = (...args) => { origSet(...args); scheduleSave(); };
window.addEventListener('beforeunload', () => saveWorld(world));
// 重置按钮：
hud.onReset(() => { clearSave(); location.reload(); });
```

- [ ] **Step 5: 跑全部测试 + 构建**

Run: `npm test` → Expected: PASS
Run: `npm run build` → Expected: 成功

- [ ] **Step 6: Commit**

```bash
git add -A
git commit -m "feat: localStorage persistence with autosave and reset"
```

---

### Task 12: 收尾 —— README + 手动试玩清单

**Files:**
- Create: `README.md`
- Modify: 视试玩结果修复问题

- [ ] **Step 1: 写 README.md**

```markdown
# Voxel Craft

Minecraft 风格网页游戏（创造模式）。

## 运行
npm install
npm run dev    # 开发
npm test       # 单元测试
npm run build  # 构建

## 操作
- 点击画面锁定鼠标，Esc 释放
- WASD 移动，空格跳跃，双击空格切换飞行（飞行时空格升 / Shift 降）
- 左键挖掘，右键放置
- 数字键 1-9 / 滚轮切换方块
- 改动自动保存到 localStorage；右上角按钮重置世界
```

- [ ] **Step 2: 手动试玩清单（`npm run dev` 后逐项确认）**

- [ ] 地形正常生成：草地起伏、低洼处沙子、有树
- [ ] 像素纹理清晰（无模糊）、顶亮侧暗的着色可见
- [ ] 点击锁定鼠标，WASD + 鼠标视角正常，Esc 释放
- [ ] 跳跃与重力正常，不会穿地
- [ ] 双击空格切飞行，飞行升降正常，再双击恢复步行
- [ ] 左键挖方块、右键放方块，高亮框跟随准星
- [ ] 不能在自己身体位置放方块
- [ ] 跨 chunk 边界挖方块，相邻 chunk 的面正确重建（在边界处挖一个坑检查）
- [ ] 玻璃透明，两块玻璃相邻无内面
- [ ] 滚轮/数字键切换物品栏，图标与名称正确
- [ ] 挖几个方块后刷新页面，改动还在；点重置世界后还原
- [ ] 走远路时新 chunk 持续生成，无明显卡顿（FPS 显示）

- [ ] **Step 3: 修复试玩发现的问题并提交**

```bash
git add -A
git commit -m "docs: readme and playtest fixes"
```

---

## Self-Review 记录

- Spec 覆盖：✅ 全部有对应任务（地形 T4、渲染 T5/T6、操作 T8/T9/T10、存档 T11、错误处理 T1 WebGL / T8 pointerlock、测试分布各任务、试玩清单 T12）。
- 已知折衷（有意为之，非占位）：树只在 chunk 内部生成（避免跨 chunk 写入）；玻璃纹理图标用侧面 tile；纹理图集在 hotbar 与 chunkMeshes 各建一份（开销极小）。
- 类型一致性：`getTile(id, face)`、`buildChunkGeometry` 返回结构、`raycast` 命中结构、`moveAxis(world, box, size, axis, amount)`、`HotbarState` API 在定义任务与消费任务间一致。
