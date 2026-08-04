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
