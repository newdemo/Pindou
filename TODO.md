# TODO — Bead Highlight PoC

## P0 项目初始化 ✅

**目标：** 搭建项目骨架，建立文档规范。

## P0.5 统一验证标准制定 ✅

**目标：** 建立 Demo 验收标准、模型评分标准、Prompt 规范、输出规范。

## P1 技术路线验证 ✅

**目标：** 确认 Ark CLI 可用性，选定对比模型，准备测试图纸。

## P2 Ark CLI 多模型对比 ✅

**目标：** 使用 Ark CLI 对同一图纸调用多个模型，收集原始输出，为对比分析提供数据。

**结论：** 三个模型全部调用成功。kimi-k2.7-code 总分 57/70 排名第一，doubao-seed-2-0-code 52/70 排名第二，deepseek-v4-pro 37/70 排名第三。建议以 kimi 方案为技术基础，doubao 为编码辅助。

## P3 Canvas Demo ✅

**目标：** 基于最优模型结果，构建可视化 Canvas Demo，展示高亮效果。

**结论：** 已基于 kimi-k2.7-code 方案完成零构建、可直接运行的 Canvas 高亮 Demo（`demo/`）。模块按 Renderer/Viewport/Pointer/Color 分离，保持向 UniApp 迁移的能力。D-01~D-08 八项验收标准经 Playwright 无头浏览器验证全部通过，console 零报错。等待人工验收。

**运行：** `python3 -m http.server 8123 --directory demo`，浏览器打开 `http://localhost:8123/`。

## P4 Demo 验收

**目标：** 综合评估技术可行性，输出验证结论报告。
