# deepseek-v4-pro 输出

**日期：** 2026-07-03

**调用方式：** `arkcli +chat --model deepseek-v4-pro`

**Status:** completed

**Tokens:** prompt=791, completion=3006, total=3797

---

### 技术方案概述
本方案采用 UniApp（Vue 3）框架，以单页面应用形式实现拼豆图纸高亮查看器。核心思路是通过 Canvas 2D 绘制二维网格图纸，利用视图变换（平移+缩放）实现拖拽与缩放，通过全局状态控制色号高亮与置灰效果。图纸数据、色号映射、交互状态均由 Vue 响应式变量管理，图例面板使用标准 View 组件渲染，点击图例触发高亮切换。Canvas 绘制逻辑在每次交互后统一重绘，保证渲染一致性；触摸事件统一处理单指拖拽、双指缩放及点击检测，并通过移动阈值区分拖拽与点击。置灰效果通过降低非目标格子的不透明度实现，高亮格子保持原始颜色。整体方案不依赖任何后端服务，所有图纸数据在本地以硬编码方式提供，满足 Demo 级别需求。

### 架构图
```
App
 └── 主页面 (pages/index/index)
      ├── Canvas 组件 (canvas 元素 type="2d")
      ├── 图例面板 (view 列表)
      └── 信息弹窗 (view 浮层)
```
模块关系：
- **数据模块**：维护图纸网格、颜色映射表。
- **状态模块**：当前高亮色号、视图变换参数（缩放比、偏移量）、选中格子信息。
- **渲染模块**：封装 Canvas 绘制流程，读取状态与数据，执行清空、变换、格子绘制。
- **交互模块**：监听触摸事件，计算缩放/平移/点击，更新状态并触发重绘。
- **图例模块**：渲染色号列表，响应用户点击，更新高亮状态。

### 核心数据结构
```typescript
// 单个格子的色号（索引）
type Grid = number[][];   // 行优先，值对应 colorMap 的 key

// 色号与颜色的映射
type ColorMap = Record<number, string>;  // 如 { 1: "#FF0000", 2: "#00FF00" }

// 视图变换状态
interface ViewTransform {
  scale: number;      // 缩放比，范围 0.5 ~ 5.0
  offsetX: number;    // X 方向平移（canvas 像素）
  offsetY: number;    // Y 方向平移（canvas 像素）
}

// 高亮状态
type HighlightState = {
  activeColorId: number | null;   // 当前高亮的色号，null 表示无高亮
};

// 选中的格子信息（点击后展示）
interface CellInfo {
  row: number;
  col: number;
  colorId: number;
  colorHex: string;
}

// 页面整体状态
interface PageState {
  grid: Grid;
  colorMap: ColorMap;
  cellSize: number;            // 单个格子在未缩放时的基础像素尺寸（如 20px）
  transform: ViewTransform;
  highlight: HighlightState;
  selectedCell: CellInfo | null;
}
```
图纸示例（29×29 的局部）：
```json
{
  "grid": [[1,1,2,...],[...],...],
  "colorMap": {
    "1": "#FFD700",
    "2": "#1E90FF",
    "3": "#FF4500"
  }
}
```

### Canvas 实现思路
**渲染流程**（每次交互或状态变化时执行）：
1. 获取 Canvas 2D 上下文（微信小程序使用 `wx.createSelectorQuery` 获取 `canvas` 节点，兼容 H5 直接使用 DOM）。
2. 清空画布。
3. 保存上下文状态，应用视图变换：`ctx.translate(offsetX, offsetY)` 与 `ctx.scale(scale, scale)`。
4. 计算每个格子的矩形区域：`x = col * cellSize, y = row * cellSize, w = h = cellSize`。
5. 遍历所有格子，根据高亮状态决定填充色：
   - 若 `activeColorId` 为 `null`，所有格子正常填充。
   - 否则，当前格子颜色 ID 等于 `activeColorId` 的格子正常填充；其余格子先取出原色，设置 `globalAlpha = 0.15` 填充（实现置灰淡化效果），然后恢复 `globalAlpha = 1`。边框统一以低透明度绘制，避免干扰。
6. 恢复上下文状态。

**高亮逻辑**：通过图例点击切换 `activeColorId`，重复点击同一色号取消高亮。状态改变后触发全量重绘。

**交互处理**：
- 单指拖拽：记录起始触摸点，移动时计算偏移增量更新 `offsetX/offsetY`，触发重绘。使用 `requestAnimationFrame` 节流。
- 双指缩放：计算双指初始距离与当前距离，得到新的 `scale`，同时调整 `offset` 使缩放中心固定在双指中点，避免漂移。
- 点击检测：在 `touchend` 中判断移动距离小于阈值（如 5px），则视为点击。通过逆变换 `(touchX - offsetX) / scale`、`(touchY - offsetY) / scale` 计算出图纸坐标，再除以 `cellSize` 得到行列索引，然后更新 `selectedCell` 并显示弹窗。
- 防崩溃措施：限制缩放范围（0.5~5），限制平移范围避免画布完全脱离视野。所有状态更新通过 Vue 响应式驱动，Canvas 重绘在 `nextTick` 或 `watch` 中执行，避免状态与渲染不同步。

**性能优化**：最大 100×100 网格仅 1 万个矩形，2D 绘制无压力。无需离屏 Canvas，全量重绘即可满足流畅性。双指缩放过程中对事件进行节流（每帧最多一次重绘）。

### 风险与边界
- **平台差异**：微信小程序 Canvas 2D 与 H5 Canvas API 有细微差异（如获取节点方式、事件对象属性），需通过条件编译或统一适配层处理。
- **颜色置灰方式**：直接使用低透明度会透出底色，若 Canvas 背景非白色可能出现颜色偏差。建议在白色背景上使用，或改为灰度填充（需实时计算灰度值，稍复杂）。
- **双指缩放中心点**：小程序触摸事件的多点坐标计算需注意 `touches` 与 `changedTouches` 的差异，保证中心点与缩放逻辑正确，否则会出现跳跃。
- **点击与拖拽冲突**：需合理设置移动阈值，平衡灵敏度与误触。
- **大缩放比下的性能**：当 `scale` 很大时，部分格子超出视口，仍会遍历全部格子进行绘制，可增加视口裁剪优化（计算可见行列范围），100×100 以内暂不必须。
- **设备像素比**：Canvas 未处理高分屏适配可能导致模糊，需根据 `devicePixelRatio` 设置 Canvas 尺寸并相应缩放上下文，暂作为 Demo 可忽略。

### Demo 开发建议
1. **项目初始化**：使用 HBuilderX 创建 UniApp 项目（Vue 3 模板），保留默认首页。
2. **准备静态图纸数据**：在页面 `data` 中硬编码一个 50×50 左右的 `grid` 和 `colorMap`，模拟真实图纸。
3. **实现 Canvas 基础渲染**：在 `onReady` 中获取 Canvas 节点，编写渲染函数，将图纸按原始大小绘制出来，确保颜色正确。
4. **添加高亮与置灰**：引入 `activeColorId` 状态，修改渲染函数实现条件填充，并添加图例面板点击事件以切换高亮。
5. **实现拖拽与缩放**：为 Canvas 绑定 `touchstart/move/end` 事件，编写单指/双指识别逻辑，更新 `transform` 对象并重绘。
6. **实现点击查看信息**：在 `touchend` 中增加点击判定与逆变换计算，弹出信息层展示行列和色号。
7. **整合与优化**：处理边界情况（缩放极值、快速操作节流、图例高亮状态同步），在微信开发者工具和浏览器中分别测试，确保无崩溃。
8. **验收**：对照功能需求清单逐项测试，确保全部通过。
