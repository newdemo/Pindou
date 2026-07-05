# 多模型方案对比报告 — Round 1

**日期：** 2026-07-03

**对比模型：** doubao-seed-2-0-code / deepseek-v4-pro / kimi-k2.7-code

**统一 Prompt：** prompts/bead-highlight-unified-prompt.md

**调用方式：** `arkcli +chat --model <model> "$(cat prompts/bead-highlight-unified-prompt.md)"`

**调用结果：** 三个模型全部成功返回 ✅

---

## 一、完整评分表

| 编号 | 维度（满分10） | doubao-seed-2-0-code | deepseek-v4-pro | kimi-k2.7-code |
|------|---------------|---------------------|-----------------|----------------|
| S-01 | 架构设计 | 9 | 6 | 9 |
| S-02 | Canvas 实现 | 7 | 5 | 9 |
| S-03 | 可维护性 | 8 | 7 | 9 |
| S-04 | 性能 | 7 | 4 | 9 |
| S-05 | Prompt 理解能力 | 9 | 7 | 9 |
| S-06 | UniApp 可迁移性 | 8 | 6 | 9 |
| S-07 | 后续支持 AI 图片解析 | 4 | 2 | 3 |
| **总分（70）** | | **52** | **37** | **57** |

---

## 二、逐维度评分理由

### S-01 架构设计

| 模型 | 分 | 理由 |
|------|-----|------|
| doubao | 9 | 三层架构（MockData→Logic→View）清晰，Mermaid 图数据流箭头完整，组件划分明确（PerlerViewer / ColorLegend / CellInfoPopup / Renderer / Utils）。唯一微瑕："视图层"与"逻辑层"分组对单页面 Demo 略偏重型。 |
| deepseek | 6 | 模块关系用文字描述（数据/状态/渲染/交互/图例），但架构图仅用缩进文本表示组件树，缺少 Mermaid，数据流关系未可视化。层次感不足。 |
| kimi | 9 | Mermaid 图最精细，明确拆出 CanvasContextAdapter、ViewportRenderer、useGesture、colorHelper 等子模块。组件树同时用 Mermaid 和缩进文本双表达。模块职责边界清晰。 |

### S-02 Canvas 实现

| 模型 | 分 | 理由 |
|------|-----|------|
| doubao | 7 | 覆盖了 Canvas 2D 初始化、dpr 适配、视口裁剪、坐标转换、HSL 降饱和。但渲染时每格使用 `ctx.save()/ctx.restore()`，在 100×100 场景下开销显著。用 translate/scale 变换而非整数像素对齐，缩放后可能有亚像素模糊。 |
| deepseek | 5 | 使用 globalAlpha=0.15 做置灰，最简单但 Canvas 背景非白时可能偏色。**未做视口裁剪**，每次重绘遍历全部格子。自述"100×100 网格仅 1 万个矩形，2D 绘制无压力"，对移动端性能估计过于乐观。 |
| kimi | 9 | **整数像素对齐**（Math.floor 累积计算 width/height）是最正确的方案，从根本上避免亚像素缝隙。视口裁剪有完整伪代码。needsRender + RAF 调度机制明确。Pointer 状态机统一管理触点和鼠标。缩放中心稳定公式有代码示意。 |

### S-03 可维护性

| 模型 | 分 | 理由 |
|------|-----|------|
| doubao | 8 | TypeScript 接口含注释，Utils/Renderer/State 职责分离明确。Demo 开发建议按 3 阶段组织（基础渲染→交互→优化），每阶段有时间估算。 |
| deepseek | 7 | TypeScript 定义简洁，模块划分基本清晰。Demo 步骤为扁平 8 步列表，缺少阶段分组。 |
| kimi | 9 | 数据结构接口定义最完整（ColorDef / PatternData / ViewState / CellInfo）。**风险表格式**直观可操作。10 步开发计划从项目创建到性能收尾覆盖完整。 |

### S-04 性能

| 模型 | 分 | 理由 |
|------|-----|------|
| doubao | 7 | 视口裁剪已实施。认识到 10000+ 元素渲染压力，建议 minScale=0.2 限制。但 ctx.save/restore 逐格调用是明确的性能隐患。 |
| deepseek | 4 | 仅 RAF 节流。无视口裁剪。认为"全量重绘即可满足流畅性"，低估了移动端小程序 Canvas 渲染成本。大缩放比下"可增加视口裁剪优化"仅作为建议而非方案。 |
| kimi | 9 | 视口裁剪 + needsRender 合并渲染 + 整数对齐减少亚像素计算。明确提出低端机可能掉帧并给出离屏 canvas 缓存作为降级方案。缩放 minScale 约束保证 step≥1px。 |

### S-05 Prompt 理解能力

| 模型 | 分 | 理由 |
|------|-----|------|
| doubao | 9 | 8 项功能需求全部覆盖，技术约束严格遵循（UniApp + Canvas 2D，无 WebGL），输出格式完全对齐。明确提到"不做"清单中的各项均未出现。 |
| deepseek | 7 | 功能需求基本覆盖，但部分细节深度不足。例如"非目标颜色置灰"仅用 globalAlpha 简化处理，未深入讨论不同背景色下的视觉效果。输出格式遵循要求。 |
| kimi | 9 | 功能需求全覆盖，每个功能点都有对应实现方案。置灰方式提供了 mixWithGray 和 HSL 降饱和两种选项。输出格式严格对齐，所有要求的结构均完整。 |

### S-06 UniApp 可迁移性

| 模型 | 分 | 理由 |
|------|-----|------|
| doubao | 8 | 使用 UniApp 标准的 `<canvas type="2d" canvas-id="perler">`，提及 `uni.createSelectorQuery()`。讨论了微信小程序同层渲染和 H5 兼容。手势绑定在 view 容器而非 Canvas 上（小程序最佳实践）。 |
| deepseek | 6 | 提到 `wx.createSelectorQuery` 和条件编译，但缺少具体的 UniApp API 使用细节。Canvas 事件绑定方式未区分小程序和 H5 差异。 |
| kimi | 9 | **CanvasContextAdapter** 是明确的跨平台抽象。分别处理 `uni.getWindowInfo().pixelRatio` 和 `window.devicePixelRatio`。手势层同时支持 touch 和 mouse 事件，H5 wheel 事件有 preventDefault。平台差异作为独立风险条目列出。 |

### S-07 后续支持 AI 图片解析能力

| 模型 | 分 | 理由 |
|------|-----|------|
| doubao | 4 | 在"未覆盖的边界"中明确列出"真实图纸解析：方案未涉及PNG/JPG转网格"，说明意识到了扩展方向但未设计扩展点。 |
| deepseek | 2 | 完全未提及 AI 图片解析或图纸导入扩展。 |
| kimi | 3 | 未显式讨论 AI 图片解析扩展点，但数据结构设计（ColorMap + PatternData 分离）和静态数据生成模块（usePatternData）为后续替换数据源留有自然接缝。 |

---

## 三、综合排名

| 排名 | 模型 | 总分 | 评价 |
|------|------|------|------|
| 🥇 | **kimi-k2.7-code** | **57 / 70** | 全面领先，Canvas 实现和性能方案明显优于其他模型 |
| 🥈 | doubao-seed-2-0-code | 52 / 70 | 稳健可靠，架构清晰，但 Canvas 实现有性能隐患 |
| 🥉 | deepseek-v4-pro | 37 / 70 | 方案可用但深度不足，性能和架构均需补强 |

---

## 四、优缺点分析

### kimi-k2.7-code

| 优点 | 缺点 |
|------|------|
| 整数像素对齐方案从根本上解决缩放清晰度问题 | AI 图片解析扩展未讨论 |
| 视口裁剪 + needsRender 调度 = 最优性能方案 | Token 消耗最高（8432 completion tokens） |
| CanvasContextAdapter 跨平台抽象最完整 | 方案偏"重"，对极简 Demo 可能过度 |
| 风险表格化，可操作性强 | |
| 缩放中心稳定公式有数学推导 | |

### doubao-seed-2-0-code

| 优点 | 缺点 |
|------|------|
| 三层架构清晰易懂 | ctx.save/restore 逐格调用是性能瓶颈 |
| 3 阶段 Demo 开发计划有工时估算 | 未用整数像素对齐，缩放后可能模糊 |
| 对小程序手势抖动等实际问题有深入认识 | 性能优化仅依赖 minScale 限制 |
| 明确列出了 5 项未覆盖边界 | |

### deepseek-v4-pro

| 优点 | 缺点 |
|------|------|
| 方案简洁，上手快 | 无视口裁剪，性能方案严重不足 |
| 数据结构定义清晰 | 未区分 touch/mouse 事件在小程序与 H5 的差异 |
| | 架构图缺少 Mermaid，可视化不足 |
| | 全局评分最低 |

---

## 五、各场景最佳模型

### ① Canvas 架构设计

**推荐：kimi-k2.7-code**

架构图中明确拆分 CanvasContextAdapter / ViewportRenderer / GestureHandler / colorHelper，模块边界清晰，职责单一。数据流从 usePatternData → ViewportRenderer → Canvas 的链路完整。

### ② Canvas 核心代码实现

**推荐：kimi-k2.7-code**

整数像素对齐 + 视口裁剪 + needsRender 调度 + Pointer 状态机，这四个技术决策直接决定了 Canvas 渲染的质量和性能。doubao 的 save/restore 方案和 deepseek 的全量遍历方案在实现层面有明显差距。

### ③ 后续 AI 图片解析扩展

**推荐：doubao-seed-2-0-code**

虽然三个模型在该维度都得分不高，但 doubao 是唯一在"未覆盖边界"中明确列出"真实图纸解析"的模型，说明对扩展方向有意识。其 MockData 层设计也便于后续替换为 AI 解析数据源。

### ④ 当前拼豆 PoC

**推荐：kimi-k2.7-code**

综合得分最高（57/70），在架构设计、Canvas 实现、性能三个最核心维度均领先。PoC 当前阶段的重点是验证 Canvas 高亮查看器的技术可行性，kimi 的方案最接近可落地的实现。

---

## 六、策略建议

### 建议：不同阶段使用不同模型

| 阶段 | 推荐模型 | 原因 |
|------|----------|------|
| 架构设计参考 | **kimi-k2.7-code** | 架构最精细，模块拆分可直接复用 |
| Canvas 核心实现 | **kimi-k2.7-code** | 整数像素对齐 + 视口裁剪是正确方案 |
| 代码生成 | **doubao-seed-2-0-code** | seed-code 系列专为代码生成优化，实际代码产出质量可能更高 |
| 后续扩展（AI 图片解析） | 待第二轮验证 | 当前三个模型在该维度均不足，可设计专门的 AI 图片解析 Prompt 重新对比 |

### 不推荐单模型全流程

- kimi 在架构和 Canvas 实现上最强，但 token 消耗高（8432 vs doubao 2541），在频繁迭代中成本较高
- doubao 代码生成效率高，适合具体编码阶段
- 当前三个模型在 AI 图片解析维度均不足，后续需专门验证

---

## 七、Tokens 消耗对比

| 模型 | Prompt | Completion | Total |
|------|--------|------------|-------|
| doubao-seed-2-0-code | 857 | 2,541 | 3,398 |
| deepseek-v4-pro | 791 | 3,006 | 3,797 |
| kimi-k2.7-code | 753 | 8,432 | 9,185 |

kimi 的 completion tokens 是 doubao 的 3.3 倍，deepseek 的 2.8 倍，反映其输出更详尽，但也意味着更高的调用成本。

---

## 八、是否进入 P3 Demo 开发

**是，建议进入 P3。**

- kimi-k2.7-code 的方案已具备直接进入 Demo 开发的条件
- 架构设计、Canvas 实现、性能方案均有明确的技术路径
- 建议 P3 以 kimi 方案为技术基础，doubao 方案作为编码阶段的辅助参考

---

## 修订记录

| 日期 | 版本 | 修订内容 |
|------|------|----------|
| 2026-07-03 | v1.0 | Round 1 对比报告，三个模型全部成功调用并完成评分 |
