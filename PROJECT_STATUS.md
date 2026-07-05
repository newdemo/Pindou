# PROJECT STATUS

## 当前阶段

P3 — Canvas 高亮 Demo（MVP）✅ 已完成，等待验收

## 当前目标

✅ 已完成。基于 kimi-k2.7-code 方案，产出一个零构建、可直接运行的 Canvas 高亮 Demo（含已点阵图上传解析）。

## P3 交付物

- `demo/index.html` — 入口页面（Canvas + 图例面板 + 信息弹窗 + 上传按钮 + 状态提示）
- `demo/src/usePatternData.js` — 内置示例 ColorMap + 生成示例图纸
- `demo/src/imageToPattern.js` — 上传图纸解析：规则网格探测 + 采样量化，运行时生成内部矩阵（PNG/JPG）
- `demo/src/colorHelper.js` — 色号解析 + mixWithGray 置灰（纯函数）
- `demo/src/Viewport.js` — 视图状态/坐标换算/视口裁剪/边界约束（纯逻辑，含 setPattern）
- `demo/src/Renderer.js` — dpr 适配 + 视口裁剪 + 整数像素对齐 + 高亮描边 + RAF 合并渲染（含 setData）
- `demo/src/PointerController.js` — 统一 pointer 状态机（拖拽/滚轮缩放/双指缩放/点击）
- `demo/src/main.js` — 组装入口 + 上传流程 + 图例交互 + 弹窗联调

## P3 图纸上传能力（本轮新增）

- 支持上传**已像素化的规则网格**拼豆图纸，格式仅 **PNG / JPG**（不支持 JSON/CSV/其它）。
- 上传后运行时解析为内部矩阵，替换 usePatternData 的写死示例数据，全程不要求用户提供 JSON。
- 解析流程：边缘信号 → 众数推断格距 → 中心采样 → 颜色量化生成色板/ColorMap。
- 仅处理规则网格；不涉及拍照/倾斜/透视/阴影/复杂背景，也未引入 AI/OpenCV/OCR。
- 解析失败给出明确提示（格式不符 / 无法识别网格 / 图片损坏等），不崩溃。
- 上传后 Canvas 渲染、图例、色号高亮、非目标置灰、缩放、拖拽、点击查看信息全部保持可用。

## P3 验证结果（Playwright 无头浏览器）

| 验收项 | 结果 |
|--------|------|
| D-01 Canvas 渲染图纸 | ✅ 网格已绘制 |
| D-02 色号高亮 | ✅ 点击图例目标色保持原色 + 黄色描边 |
| D-03 非目标置灰 | ✅ mixWithGray 降饱和 |
| D-04 缩放 | ✅ 滚轮/双指以指针为中心缩放 |
| D-05 拖拽 | ✅ 单指/鼠标平移，带边界约束 |
| D-06 点击查看信息 | ✅ 弹窗显示色号/坐标/色值 |
| D-07 色号图例 | ✅ 12 色图例含计数 |
| D-08 无崩溃 | ✅ console 零报错 |

**运行方式：** `python3 -m http.server 8123 --directory demo` 后浏览器打开 `http://localhost:8123/`

## 遵循原则

- 采用 kimi-k2.7-code 方案作为技术基础
- 保持模块职责清晰（Renderer/Viewport/Pointer/Color 分离），代码可迁移到 UniApp
- 本阶段不搭建 UniApp 工程、不引入构建工具、不实现 AI 图片解析、不提前优化架构

## 历史阶段

P2 — Ark CLI 多模型方案对比 ✅ 已完成（通过 Ark CLI 调用三个模型获取技术方案，完成横向对比评分）

## 已完成

- [x] 目录结构创建
- [x] README.md
- [x] PROJECT_STATUS.md
- [x] TODO.md
- [x] docs/POC_EVALUATION_STANDARD.md — 统一验证标准
- [x] prompts/bead-highlight-unified-prompt.md — 统一 Prompt
- [x] outputs/doubao.md — doubao-seed-2-0-code 输出（✅ 成功）
- [x] outputs/deepseek.md — deepseek-v4-pro 输出（✅ 成功）
- [x] outputs/kimi.md — kimi-k2.7-code 输出（✅ 成功）
- [x] compare/model-comparison-round1.md — Round 1 对比报告

## P2 关键结论

| 排名 | 模型 | 总分 | Tokens |
|------|------|------|--------|
| 🥇 | kimi-k2.7-code | 57/70 | 9,185 |
| 🥈 | doubao-seed-2-0-code | 52/70 | 3,398 |
| 🥉 | deepseek-v4-pro | 37/70 | 3,797 |

**策略建议：** 不同阶段使用不同模型 — 架构/Cavnas 实现参考 kimi，代码生成使用 doubao。

## 下一步

1. 进入 P3 Canvas Demo 开发
   - 以 kimi-k2.7-code 方案为技术基础
   - doubao-seed-2-0-code 作为编码阶段辅助参考
2. 将《拼豆App 图纸高亮查看器 技术调研报告》放入 `docs/` 目录
