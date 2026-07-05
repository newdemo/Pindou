// Renderer —— Canvas 渲染管线
// 负责 dpr 适配、视口裁剪、整数像素对齐绘制、高亮/置灰、RAF 合并渲染。
// Canvas 2D API 通过构造入参传入，便于后续替换为 UniApp 的 CanvasContextAdapter。

import { resolveCellColor } from './colorHelper.js';

export class Renderer {
  constructor(canvas, pattern, colorMap, viewport) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.pattern = pattern;
    this.colorMap = colorMap;
    this.viewport = viewport;

    this.dpr = window.devicePixelRatio || 1;
    this.cssW = 0;
    this.cssH = 0;

    this.selectedCode = null;
    this._needsRender = false;
    this._rafId = 0;

    this._loop = this._loop.bind(this);
  }

  // 根据容器尺寸设置 canvas 实际像素，保证高清屏不模糊
  resize(cssW, cssH) {
    this.cssW = cssW;
    this.cssH = cssH;
    this.canvas.width = Math.round(cssW * this.dpr);
    this.canvas.height = Math.round(cssH * this.dpr);
    this.scheduleRender();
  }

  setSelected(code) {
    this.selectedCode = code || null;
    this.scheduleRender();
  }

  // 替换图纸与色板（上传后调用），渲染核心算法不变
  setData(pattern, colorMap) {
    this.pattern = pattern;
    this.colorMap = colorMap;
    this.selectedCode = null;
    this.scheduleRender();
  }

  // 合并渲染：任意状态变更只置位标志，由 RAF 每帧统一绘制一次
  scheduleRender() {
    this._needsRender = true;
    if (!this._rafId) {
      this._rafId = requestAnimationFrame(this._loop);
    }
  }

  _loop() {
    this._rafId = 0;
    if (this._needsRender) {
      this._needsRender = false;
      this._draw();
    }
  }

  _draw() {
    const { ctx, viewport, pattern, colorMap, dpr } = this;
    const vp = viewport;

    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, this.cssW, this.cssH);

    const { colStart, colEnd, rowStart, rowEnd } = vp.visibleRange(this.cssW, this.cssH);
    if (colEnd <= colStart || rowEnd <= rowStart) return;

    const showGrid = vp.scale >= 6; // 太小则不画格线，避免糊成一片
    const sel = this.selectedCode;

    for (let r = rowStart; r < rowEnd; r++) {
      const row = pattern.cells[r];
      // 整数像素对齐：用 floor 累积计算，从根本上消除亚像素缝隙
      const y = Math.floor(vp.offsetY + r * vp.scale);
      const h = Math.floor(vp.offsetY + (r + 1) * vp.scale) - y;
      for (let c = colStart; c < colEnd; c++) {
        const x = Math.floor(vp.offsetX + c * vp.scale);
        const w = Math.floor(vp.offsetX + (c + 1) * vp.scale) - x;
        const colorDef = colorMap[row[c]];
        ctx.fillStyle = resolveCellColor(colorDef, sel);
        ctx.fillRect(x, y, w, h);
      }
    }

    if (showGrid) {
      ctx.strokeStyle = 'rgba(0,0,0,0.18)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      for (let c = colStart; c <= colEnd; c++) {
        const x = Math.floor(vp.offsetX + c * vp.scale) + 0.5;
        ctx.moveTo(x, Math.floor(vp.offsetY + rowStart * vp.scale));
        ctx.lineTo(x, Math.floor(vp.offsetY + rowEnd * vp.scale));
      }
      for (let r = rowStart; r <= rowEnd; r++) {
        const y = Math.floor(vp.offsetY + r * vp.scale) + 0.5;
        ctx.moveTo(Math.floor(vp.offsetX + colStart * vp.scale), y);
        ctx.lineTo(Math.floor(vp.offsetX + colEnd * vp.scale), y);
      }
      ctx.stroke();
    }

    // 高亮态下，给目标色号格子描边强调
    if (sel && vp.scale >= 6) {
      ctx.strokeStyle = 'rgba(255,204,51,0.95)';
      ctx.lineWidth = 2;
      for (let r = rowStart; r < rowEnd; r++) {
        const row = pattern.cells[r];
        const y = Math.floor(vp.offsetY + r * vp.scale);
        const h = Math.floor(vp.offsetY + (r + 1) * vp.scale) - y;
        for (let c = colStart; c < colEnd; c++) {
          if (row[c] !== sel) continue;
          const x = Math.floor(vp.offsetX + c * vp.scale);
          const w = Math.floor(vp.offsetX + (c + 1) * vp.scale) - x;
          ctx.strokeRect(x + 1, y + 1, w - 2, h - 2);
        }
      }
    }
  }
}
