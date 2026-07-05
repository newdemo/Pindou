# doubao-seed-2-0-code 输出

**日期：** 2026-07-03

**调用方式：** `arkcli +chat --model doubao-seed-2-0-code`

**Status:** completed

**Tokens:** prompt=857, completion=2541, total=3398

---

### 技术方案概述
本方案是基于 **UniApp Vue3 + Canvas2D** 开发的单页跨平台拼豆高亮工具，不依赖外部文件/后端，预生成3种典型尺寸（29×29/50×50/100×100）的模拟网格图纸数据供演示。

核心思路：使用可响应的模拟数据存储网格、色号映射、当前高亮色；套容器监听手势/鼠标事件，维护画布的**平移量、缩放倍数、视窗裁剪**状态；通过坐标转换函数（屏幕→画布网格→网格行列）处理拖拽、缩放、点击；每次状态变更时，通过Canvas2D批量重绘：先画背景/默认网格线，再逐个格子绘制（当前高亮色用原纯色+高光白边框，非目标色用HSL降饱和到0的灰度+0.3透明度）；最后遍历网格色生成固定定位的图例。

全程保持DOM极简（仅1个Canvas容器+1个图例panel+1个弹出信息层），重绘仅针对可视区域以保证性能，兼容微信小程序Canvas2D的同层渲染与H5标准。

---

### 架构图
```mermaid
graph TD
    A[单页组件 PerlerViewer] --> B[模拟数据层 MockData]
    A --> C[视图层]
    C --> C1[Canvas2D容器 + 交互监听]
    C --> C2[图例面板 ColorLegend]
    C --> C3[格子信息弹窗 CellInfoPopup]
    A --> D[逻辑层]
    D --> D1[坐标转换 Utils]
    D --> D2[状态管理 ReactiveVars]
    D --> D3[Canvas渲染 Renderer]
    B -->|图纸/色号| D3
    D1 -->|行列/屏幕坐标| D3, C3
    D2 -->|高亮/平移/缩放| C2, C3, D3
    C1 -->|手势事件| D2, D1
    C2 -->|选择色号| D2
```

---

### 核心数据结构
```typescript
// 单个格子数据
interface PerlerCell {
  row: number; // 行索引（从0开始）
  col: number; // 列索引（从0开始）
  colorId: string; // 色号（如"P01"、"H105"）
}

// 色号映射表
interface ColorMap {
  [colorId: string]: {
    hex: string; // 原始HEX颜色
    name?: string; // 可选色名（如"红色"）
  };
}

// 图纸元数据
interface PerlerPattern {
  id: string;
  name: string;
  rowCount: number;
  colCount: number;
  cellSize: number; // 原始格子像素大小（用于基准渲染）
  cells: PerlerCell[];
  colorMap: ColorMap;
}

// 画布交互状态
interface CanvasState {
  translateX: number; // 水平平移量（像素）
  translateY: number; // 垂直平移量（像素）
  scale: number; // 缩放倍数（基准1.0）
  highlightColorId: string | null; // 当前高亮色号，null为全图显示
}
```

---

### Canvas 实现思路
#### 1. 基础设置（兼容性优先）
- **Canvas类型**：使用UniApp官方推荐的`<canvas type="2d" canvas-id="perler" id="perler">`，通过`uni.createSelectorQuery()`获取跨平台的Canvas2D上下文（小程序用同层渲染，避免滚动穿透）。
- **画布尺寸**：容器占满屏幕可用空间（减去图例的固定高度），Canvas宽高设为容器的`clientWidth/clientHeight × 设备像素比（dpr）`，避免渲染模糊，绘图时用`ctx.scale(dpr, dpr)`适配。

#### 2. 模拟数据生成
- 预生成3套规则网格：29×29（小图案，随机色）、50×50（拼豆爱心）、100×100（基础渐变），色号统一为`P001-P120`，匹配主流拼豆色号范围。

#### 3. 核心渲染流程（只重绘可视区域）
每次状态变更（平移/缩放/高亮切换）触发渲染：
1. **清空画布**：`ctx.clearRect(0, 0, canvasWidth, canvasHeight)`
2. **绘制背景**：浅灰色背景
3. **坐标裁剪**：计算当前可视范围对应的**最小/最大行、列索引**（避免绘制屏幕外的格子，优化100×100以上的性能）
4. **逐个绘制可视格子**：
   - 先算格子在画布上的原始位置：`x = col * cellSize`, `y = row * cellSize`
   - 应用平移缩放变换：`ctx.save()` → `ctx.translate(state.translateX, state.translateY)` → `ctx.scale(state.scale, state.scale)`
   - 填充色：
     - 全图/当前高亮色：`colorMap[cell.colorId].hex` + 0.5px高亮白色边框
     - 非目标色：将HEX转HSL，S设为0，L保留，填充透明度0.3
   - 绘制格子线（如果缩放≥0.5）：0.5px的深灰色边框
   - `ctx.restore()`
5. 可选绘制固定比例尺/原点（Demo可简化）

#### 4. 交互处理
- **手势事件容器**：不直接绑定Canvas，绑定外层的`view.perler-container`（小程序同层渲染下，view的事件更稳定）
- **坐标转换**（最关键的工具函数）：
  - 屏幕坐标→画布原始坐标：`(screenX - containerLeft - translateX) / scale`
  - 画布原始坐标→网格行列：`Math.floor(x / cellSize)`, `Math.floor(y / cellSize)`
- **拖拽**：单指touch/mousedown记录起始点，move时更新`translateX/Y`，up/leave结束
- **缩放**：双指touch/mousemove（H5需监听wheel事件模拟），计算两点距离变化更新`scale`，同时以两点中点为锚点修正`translateX/Y`，保证缩放中心在屏幕上不动
- **高亮切换**：图例点击更新`highlightColorId`
- **点击格子**：非拖拽/缩放状态下的tap/mouseup事件，调用坐标转换得到行列，查找对应`cell`和`colorMap`，显示弹窗

---

### 风险与边界
#### 已知风险
1. **小程序Canvas2D手势抖动**：部分旧版微信小程序/安卓设备，view容器的双指缩放事件可能触发单指move，需加入手势识别阈值（如两点距离变化≥10px才视为缩放，单指移动距离≥5px才视为拖拽）
2. **100×100+图纸初始加载/重绘微卡**：虽做了可视区域裁剪，但如果缩放倍数极低（可视区域覆盖全图），仍需渲染10000+元素，可在Demo中限制最小缩放倍数为0.2（此时可视区域最多覆盖约20×20倍容器尺寸的网格，实际渲染量可控）
3. **HSL降饱和逻辑HEX转换误差**：极端颜色（如纯黑纯白）转HSL降饱和后可能偏差极小，Demo中可对纯黑纯白单独处理（直接保留但透明度0.3）

#### 未覆盖的边界
1. **真实图纸解析**：方案未涉及PNG/JPG转网格、CSV/Perler项目文件解析
2. **超大型图纸（>200×200）**：未做虚拟滚动/更激进的性能优化
3. **长按/右键功能**：如取消高亮、批量选择
4. **深色模式适配**：方案未考虑深色背景下的非目标色/图例颜色
5. **图例折叠/搜索**：Demo仅做固定平铺展示

---

### Demo 开发建议
#### 阶段1：基础数据+静态渲染（1-2天）
1. 搭建UniApp Vue3项目，选择微信小程序+ H5模板
2. 编写MockData.ts，生成29×29随机色小图纸
3. 实现Canvas2D的基础设置（dpr适配、尺寸绑定）
4. 实现无交互的静态渲染（只画可视区域，不加高亮）

#### 阶段2：交互+高亮（2-3天）
1. 编写坐标转换Utils.ts
2. 实现view容器的单指拖拽（带手势识别阈值）
3. 实现双指缩放+锚点修正，H5补充wheel事件
4. 实现图例遍历生成+点击切换高亮
5. 实现高亮逻辑（当前色原色彩+边框，非目标色降饱和+透明度）

#### 阶段3：细节优化+点击弹窗+稳定性测试（1-2天）
1. 优化格子线（仅缩放≥0.5时绘制）
2. 实现点击格子的信息弹窗（带关闭按钮）
3. 限制最小/最大缩放倍数（0.2-5.0）
4. 限制平移范围（避免图纸完全移出屏幕）
5. 连续快速操作测试（缩放拖拽切换高亮，不白屏不崩溃）
6. 兼容微信开发者工具+真机+Chrome浏览器

#### 测试优先级
1. 必测：微信小程序真机（特别是安卓低版本、iOS）
2. 次测：Chrome浏览器H5
3. 可选：抖音小程序等其他UniApp兼容平台（时间不足可跳过）
