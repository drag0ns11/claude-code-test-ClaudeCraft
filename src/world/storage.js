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
