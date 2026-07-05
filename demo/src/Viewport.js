// Viewport —— 视图状态与坐标换算
// 维护 scale/offset，负责世界坐标(格)↔屏幕坐标(px)转换、视口裁剪区间、边界约束。
// 纯逻辑，无 Canvas 依赖，可迁移到 UniApp。

export class Viewport {
  constructor(pattern, { minScale = 2, maxScale = 60 } = {}) {
    this.pattern = pattern;
    this.minScale = minScale;
    this.maxScale = maxScale;
    this.scale = 12;   // 每格像素
    this.offsetX = 0;  // 画布原点(格0,0)在屏幕上的像素偏移
    this.offsetY = 0;
  }

  // 替换图纸数据（用于上传后重建），保持缩放/平移逻辑不变
  setPattern(pattern) {
    this.pattern = pattern;
  }

  // 让图纸整体居中铺满给定的屏幕尺寸(css px)
  fit(viewW, viewH, padding = 20) {
    const sx = (viewW - padding * 2) / this.pattern.width;
    const sy = (viewH - padding * 2) / this.pattern.height;
    this.scale = this.clampScale(Math.min(sx, sy));
    this.offsetX = (viewW - this.pattern.width * this.scale) / 2;
    this.offsetY = (viewH - this.pattern.height * this.scale) / 2;
  }

  clampScale(s) {
    return Math.max(this.minScale, Math.min(this.maxScale, s));
  }

  // 以屏幕上某点为中心缩放，保持该点对应的世界坐标不变
  zoomAt(screenX, screenY, factor) {
    const worldX = (screenX - this.offsetX) / this.scale;
    const worldY = (screenY - this.offsetY) / this.scale;
    this.scale = this.clampScale(this.scale * factor);
    this.offsetX = screenX - worldX * this.scale;
    this.offsetY = screenY - worldY * this.scale;
  }

  panBy(dx, dy) {
    this.offsetX += dx;
    this.offsetY += dy;
  }

  // 防止图纸被完全拖出屏幕：至少保留一部分可见
  clampToBounds(viewW, viewH, keep = 40) {
    const gridW = this.pattern.width * this.scale;
    const gridH = this.pattern.height * this.scale;
    this.offsetX = Math.min(viewW - keep, Math.max(keep - gridW, this.offsetX));
    this.offsetY = Math.min(viewH - keep, Math.max(keep - gridH, this.offsetY));
  }

  // 当前可见的行列区间(用于视口裁剪)
  visibleRange(viewW, viewH) {
    const colStart = Math.max(0, Math.floor(-this.offsetX / this.scale));
    const colEnd = Math.min(this.pattern.width, Math.ceil((viewW - this.offsetX) / this.scale));
    const rowStart = Math.max(0, Math.floor(-this.offsetY / this.scale));
    const rowEnd = Math.min(this.pattern.height, Math.ceil((viewH - this.offsetY) / this.scale));
    return { colStart, colEnd, rowStart, rowEnd };
  }

  // 屏幕坐标 -> 格子行列(命中测试)；越界返回 null
  screenToCell(screenX, screenY) {
    const col = Math.floor((screenX - this.offsetX) / this.scale);
    const row = Math.floor((screenY - this.offsetY) / this.scale);
    if (col < 0 || row < 0 || col >= this.pattern.width || row >= this.pattern.height) {
      return null;
    }
    return { row, col };
  }
}
