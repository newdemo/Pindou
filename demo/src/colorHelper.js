// colorHelper —— 颜色解析与置灰工具
// 纯函数模块，无 DOM/Canvas 依赖，可直接迁移到 UniApp。

// "#rrggbb" -> { r, g, b }
export function hexToRgb(hex) {
  let h = hex.replace('#', '');
  if (h.length === 3) {
    h = h[0] + h[0] + h[1] + h[1] + h[2] + h[2];
  }
  const num = parseInt(h, 16);
  return {
    r: (num >> 16) & 0xff,
    g: (num >> 8) & 0xff,
    b: num & 0xff,
  };
}

export function rgbToHex(r, g, b) {
  const c = (v) => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, '0');
  return `#${c(r)}${c(g)}${c(b)}`;
}

// 将颜色向灰色混合，amount ∈ [0,1]，越大越灰。
// 用于高亮状态下非目标色号的置灰处理，形成视觉对比。
export function mixWithGray(hex, amount = 0.72, gray = 150) {
  const { r, g, b } = hexToRgb(hex);
  const t = Math.max(0, Math.min(1, amount));
  return rgbToHex(
    r + (gray - r) * t,
    g + (gray - g) * t,
    b + (gray - b) * t,
  );
}

// 依据是否选中色号，返回该格子应绘制的颜色
export function resolveCellColor(colorDef, selectedCode) {
  if (!colorDef) return '#000000';
  if (!selectedCode) return colorDef.hex;          // 未高亮：原色
  if (colorDef.code === selectedCode) return colorDef.hex; // 目标色：原色
  return mixWithGray(colorDef.hex);                // 非目标色：置灰
}
