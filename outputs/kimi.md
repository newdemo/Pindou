# kimi-k2.7-code 输出

**日期：** 2026-07-03

**调用方式：** `arkcli +chat --model kimi-k2.7-code`

**Status:** completed

**Tokens:** prompt=753, completion=8432, total=9185

---

## 技术方案概述

本项目采用 **UniApp + Vue 3** 单页面实现，核心用 **`<canvas type="2d">`** 绘制拼豆图纸。图纸以二维色号数组表示，通过色号映射表解析为具体颜色。用户在 Canvas 上完成双指/滚轮缩放、单指/鼠标拖拽平移；点击图例中的色号后，对应色号的格子保持原色高亮，其余格子使用降饱和/混合灰色的方式弱化显示。渲染侧通过"视口剔除 + 整数像素对齐"减少绘制量并保证格子边界清晰；交互侧通过统一的 pointer 状态机区分平移、缩放与点击，所有状态变更仅触发一次 `requestAnimationFrame` 重绘，避免连续操作下崩溃或白屏。

---

## 架构图

```mermaid
graph TD
    A[pages/index/index.vue 单页面] --> B[PatternCanvas 图纸画布]
    A --> C[LegendPanel 色号图例]
    A --> D[CellInfoPopup 格子信息弹窗]
    A --> E[usePatternData 静态数据生成]

    B --> F[CanvasContextAdapter<br/>适配微信小程序/H5 2D Canvas]
    B --> G[ViewportRenderer<br/>视口裁剪/整数对齐/高亮渲染]
    B --> H[useGesture<br/>平移/缩放/点击手势]

    G --> I[colorHelper<br/>原色/置灰/色号解析]
    E --> J[PatternGrid + ColorMap]
```

**组件树（简化）：**

```
pages/index/index.vue
├── PatternCanvas
│   ├── CanvasContextAdapter（初始化 dpr、context）
│   ├── ViewportRenderer（渲染管线）
│   └── GestureHandler（touch/mouse/wheel 事件）
├── LegendPanel
│   └── ColorSwatchItem
└── CellInfoPopup
```

---

## 核心数据结构

```typescript
// 单个色号定义
interface ColorDef {
  code: string;   // 色号，例如 "A17"
  name: string;   // 颜色名，例如 "Red"
  hex: string;    // 展示用十六进制，例如 "#E60012"
}

// 色号映射表
type ColorMap = Record<string, ColorDef>;

// 图纸数据
interface PatternData {
  width: number;          // 列数
  height: number;         // 行数
  cells: string[][];      // 每个元素为色号 code
}

// 视图状态
interface ViewState {
  scale: number;          // 每格对应屏幕像素数
  offsetX: number;        // 画布原点在屏幕上的 X 偏移
  offsetY: number;        // 画布原点在屏幕上的 Y 偏移
}

// 命中后展示的格子信息
interface CellInfo {
  row: number;
  col: number;
  code: string;
  color: ColorDef;
}
```

**示例数据：**

```json
{
  "colorMap": {
    "A01": { "code": "A01", "name": "Black",  "hex": "#1a1a1a" },
    "A02": { "code": "A02", "name": "White",  "hex": "#f5f5f5" },
    "A03": { "code": "A03", "name": "Red",    "hex": "#e60012" }
  },
  "pattern": {
    "width": 48,
    "height": 48,
    "cells": [
      ["A01", "A02", "A03", "A01", "A02", ...],
      ...
    ]
  }
}
```

---

## Canvas 实现思路

### 1. 初始化与跨平台适配

- 使用 `<canvas type="2d" id="patternCanvas">`。
- 通过 `uni.createSelectorQuery()` 获取 canvas node。
- 根据 `uni.getWindowInfo().pixelRatio`（微信小程序）或 `window.devicePixelRatio`（H5）设置 canvas 实际像素尺寸，并 `ctx.scale(dpr, dpr)`，保证高清屏不模糊。

### 2. 坐标系

- 世界坐标：1 格 = 1 单位。
- 屏幕坐标：

```typescript
screenX = view.offsetX + col * view.scale
screenY = view.offsetY + row * view.scale
```

### 3. 视口剔除

每次渲染只计算当前可见的行列区间，避免大图纸全量绘制：

```typescript
const colStart = Math.max(0, Math.floor(-view.offsetX / view.scale));
const colEnd   = Math.min(pattern.width,  Math.ceil((canvasW - view.offsetX) / view.scale));
// 行同理
```

### 4. 整数像素对齐（保证边界清晰）

为避免缩放后格子出现亚像素缝隙或模糊，使用 `Math.floor` 累积计算每个格子的屏幕矩形：

```typescript
const x = view.offsetX + Math.floor(c * view.scale);
const w = view.offsetX + Math.floor((c + 1) * view.scale) - x;
const y = view.offsetY + Math.floor(r * view.scale);
const h = view.offsetY + Math.floor((r + 1) * view.scale) - y;
ctx.fillRect(x, y, w, h);
```

### 5. 高亮与置灰

- 未选择色号：全部使用原色。
- 已选择色号：目标色号使用原色；非目标色号通过 `mixWithGray(hex, 0.65)` 或 HSL 降饱和处理，生成灰蒙蒙的辅色，形成强烈对比。

### 6. 渲染触发

维护一个 `needsRender` 标志位，所有交互或状态变更只调用 `scheduleRender()`，由 `requestAnimationFrame` 统一执行一次重绘，避免一帧内重复绘制。

### 7. 手势与交互

- 统一维护 `Map<number, Pointer>` 记录触点（鼠标用固定 ID）。
- 单点移动 → 平移。
- 双点移动 → 以中点为缩放中心进行双指缩放。
- 鼠标滚轮 → 以鼠标位置为中心缩放。
- 缩放公式保持中心点世界坐标不变：

```typescript
const worldX = (centerX - view.offsetX) / view.scale;
view.scale = clamp(view.scale * factor, minScale, maxScale);
view.offsetX = centerX - worldX * view.scale;
```

- 缩放后限制 `offsetX/Y`，防止图纸完全拖出屏幕。
- 抬手时若移动距离 < 10px 且时间 < 300ms，判定为点击，执行格子命中测试。

### 8. 命中测试

```typescript
const col = Math.floor((screenX - view.offsetX) / view.scale);
const row = Math.floor((screenY - view.offsetY) / view.scale);
```

校验边界后弹出格子信息。

---

## 风险与边界

| 风险点 | 说明与应对 |
|---|---|
| **大图纸性能** | 100×100 即 1 万格，低端机每帧全量绘制可能掉帧；已通过视口剔除缓解，必要时可再引入离屏缓存。 |
| **连续交互掉帧** | 所有事件通过 `requestAnimationFrame` 合并为每帧一次渲染，避免重复绘制。 |
| **微信小程序与 H5 Canvas API 差异** | 使用 2D Canvas 并封装 `CanvasContextAdapter`，统一获取 context 与 dpr。 |
| **格子边界发虚** | 通过整数像素对齐 + dpr 缩放保证；同时限制最小缩放系数，避免单格小于 1px。 |
| **点击与拖拽冲突** | 设置移动距离/时间阈值，双指缩放结束后不触发点击。 |
| **图例滚动误触画布** | 图例与画布为独立 DOM 区域，图例滚动事件不冒泡到 Canvas。 |
| **H5 滚轮导致页面滚动** | `wheel` 事件中调用 `e.preventDefault()` 阻止默认行为。 |

---

## Demo 开发建议

1. **创建项目**：使用 `npx degit dcloudio/uni-preset-vue#vite-vue3 demo` 初始化 UniApp Vue3 项目，保留单个 `pages/index/index.vue`。
2. **准备数据**：在 `usePatternData` 中写死一套色号映射表 `ColorMap`，并用随机/渐变/简单图案生成 `PatternData`。
3. **搭建页面结构**：页面分为 Canvas 区域、底部图例面板、格子信息弹窗三部分。
4. **实现 Canvas 适配层**：封装获取 2D context、设置 dpr、获取 canvas 尺寸的函数，兼容微信小程序与 H5。
5. **实现渲染管线**：完成视口裁剪、整数对齐、颜色解析、高亮置灰，用 `requestAnimationFrame` 驱动重绘。
6. **实现手势交互**：处理 touchstart/move/end、mousedown/move/up、wheel，维护 pointer 状态，区分平移/缩放/点击，并限制边界。
7. **实现图例与高亮**：图例展示所有色号，点击切换 `selectedCode`，重复点击取消高亮。
8. **实现格子信息**：点击命中后弹出 `CellInfoPopup`，显示坐标与色号。
9. **联调测试**：先在 H5 浏览器调通渲染与交互，再在微信开发者工具/真机测试性能和稳定性。
10. **性能收尾**：如 100×100 真机卡顿，可引入离屏 canvas 缓存静态底图，或降低非高亮模式下的绘制精度。
