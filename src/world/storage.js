export const SAVE_KEY = 'voxel-craft-save-v1';

export function saveWorld(world, storage) {
  try {
    const store = storage ?? globalThis.localStorage;
    const chunks = {};
    for (const [k, ov] of world.overrides) {
      chunks[k] = Object.fromEntries(ov);
    }
    store.setItem(SAVE_KEY, JSON.stringify({ seed: world.seed, chunks }));
  } catch {
    // 配额满 / 隐私模式 SecurityError（含 localStorage getter 抛错）→ 静默失败
  }
}

export function loadWorld(storage) {
  try {
    const store = storage ?? globalThis.localStorage;
    const raw = store.getItem(SAVE_KEY);
    if (!raw) return null;
    const data = JSON.parse(raw);
    if (typeof data.seed !== 'number' || !Number.isFinite(data.seed)) return null;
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

export function clearSave(storage) {
  try {
    const store = storage ?? globalThis.localStorage;
    store.removeItem(SAVE_KEY);
  } catch {
    // 忽略
  }
}
