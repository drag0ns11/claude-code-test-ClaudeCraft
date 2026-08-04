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
