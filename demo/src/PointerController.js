// PointerController —— 统一手势状态机
// 用 Map<id, {x,y}> 记录触点(鼠标用固定 id=-1)，区分平移/双指缩放/点击。
// 通过回调将视图变更/点击事件抛给外部，不直接依赖 Renderer 具体实现。

const CLICK_MAX_MOVE = 8;   // px，抬手位移阈值
const CLICK_MAX_TIME = 300; // ms，点击时长阈值

export class PointerController {
  constructor(el, viewport, { onChange, onTap } = {}) {
    this.el = el;
    this.viewport = viewport;
    this.onChange = onChange || (() => {});
    this.onTap = onTap || (() => {});

    this.pointers = new Map();
    this.lastPan = null;       // { x, y }
    this.lastPinchDist = 0;    // 上一次双指距离
    this.downInfo = null;      // { x, y, t } 用于点击判定
    this.moved = false;

    this._bind();
  }

  _rectXY(clientX, clientY) {
    const rect = this.el.getBoundingClientRect();
    return { x: clientX - rect.left, y: clientY - rect.top };
  }

  _bind() {
    const el = this.el;
    // Pointer Events 同时覆盖鼠标与触摸，简化状态机
    el.addEventListener('pointerdown', (e) => this._onDown(e));
    el.addEventListener('pointermove', (e) => this._onMove(e));
    el.addEventListener('pointerup', (e) => this._onUp(e));
    el.addEventListener('pointercancel', (e) => this._onUp(e));
    el.addEventListener('pointerleave', (e) => this._onUp(e));
    el.addEventListener('wheel', (e) => this._onWheel(e), { passive: false });
  }

  _onDown(e) {
    this.el.setPointerCapture?.(e.pointerId);
    const p = this._rectXY(e.clientX, e.clientY);
    this.pointers.set(e.pointerId, p);

    if (this.pointers.size === 1) {
      this.lastPan = p;
      this.downInfo = { x: p.x, y: p.y, t: Date.now() };
      this.moved = false;
      this.el.classList.add('dragging');
    } else if (this.pointers.size === 2) {
      this.lastPinchDist = this._pinchDist();
    }
  }

  _onMove(e) {
    if (!this.pointers.has(e.pointerId)) return;
    const p = this._rectXY(e.clientX, e.clientY);
    this.pointers.set(e.pointerId, p);

    if (this.pointers.size >= 2) {
      // 双指缩放：以两指中点为缩放中心
      const dist = this._pinchDist();
      if (this.lastPinchDist > 0) {
        const factor = dist / this.lastPinchDist;
        const center = this._pinchCenter();
        this.viewport.zoomAt(center.x, center.y, factor);
        this.viewport.clampToBounds(this.el.clientWidth, this.el.clientHeight);
        this.onChange();
      }
      this.lastPinchDist = dist;
      this.moved = true;
      return;
    }

    // 单指/鼠标：平移
    if (this.lastPan) {
      const dx = p.x - this.lastPan.x;
      const dy = p.y - this.lastPan.y;
      if (Math.abs(dx) + Math.abs(dy) > 0) {
        this.viewport.panBy(dx, dy);
        this.viewport.clampToBounds(this.el.clientWidth, this.el.clientHeight);
        this.onChange();
      }
      this.lastPan = p;
    }

    if (this.downInfo) {
      const md = Math.hypot(p.x - this.downInfo.x, p.y - this.downInfo.y);
      if (md > CLICK_MAX_MOVE) this.moved = true;
    }
  }

  _onUp(e) {
    if (!this.pointers.has(e.pointerId)) return;
    const p = this._rectXY(e.clientX, e.clientY);
    this.pointers.delete(e.pointerId);
    this.el.releasePointerCapture?.(e.pointerId);

    if (this.pointers.size === 0) {
      this.el.classList.remove('dragging');
      // 点击判定：位移小且时间短，且非缩放过程
      if (this.downInfo && !this.moved) {
        const dt = Date.now() - this.downInfo.t;
        if (dt < CLICK_MAX_TIME) {
          this.onTap(p.x, p.y);
        }
      }
      this.lastPan = null;
      this.downInfo = null;
      this.lastPinchDist = 0;
    } else if (this.pointers.size === 1) {
      // 从双指回到单指：重置平移基准，避免跳变
      this.lastPan = [...this.pointers.values()][0];
      this.lastPinchDist = 0;
      this.moved = true;
    }
  }

  _onWheel(e) {
    e.preventDefault();
    const p = this._rectXY(e.clientX, e.clientY);
    const factor = e.deltaY < 0 ? 1.12 : 1 / 1.12;
    this.viewport.zoomAt(p.x, p.y, factor);
    this.viewport.clampToBounds(this.el.clientWidth, this.el.clientHeight);
    this.onChange();
  }

  _twoPoints() {
    const it = this.pointers.values();
    return [it.next().value, it.next().value];
  }

  _pinchDist() {
    const [a, b] = this._twoPoints();
    return Math.hypot(a.x - b.x, a.y - b.y);
  }

  _pinchCenter() {
    const [a, b] = this._twoPoints();
    return { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 };
  }
}
