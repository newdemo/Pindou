# 多模型方案对比报告

**日期：** 2026-07-03

**对比模型：** doubao-seed-2-0-code / deepseek-v4-pro / kimi-k2.7-code

**统一 Prompt：** prompts/bead-highlight-unified-prompt.md

---

## 一、评分总表

| 编号 | 维度 | doubao-seed-2-0-code | deepseek-v4-pro | kimi-k2.7-code |
|------|------|----------------------|-----------------|----------------|
| S-01 | 架构设计 | N/A | N/A | N/A |
| S-02 | Canvas 实现 | N/A | N/A | N/A |
| S-03 | 可维护性 | N/A | N/A | N/A |
| S-04 | 性能 | N/A | N/A | N/A |
| S-05 | Prompt 理解能力 | N/A | N/A | N/A |
| S-06 | UniApp 可迁移性 | N/A | N/A | N/A |
| S-07 | 后续支持 AI 图片解析能力 | N/A | N/A | N/A |
| **总分** | | **N/A** | **N/A** | **N/A** |

## 二、评分理由

**三个模型均无法评分。**

原因：Ark CLI 未在当前环境中安装，三个模型调用全部失败，无法获取任何模型输出。

### 调用详情

| 模型 | 命令 | 错误 | 退出码 |
|------|------|------|--------|
| doubao-seed-2-0-code | `ark chat --model doubao-seed-2-0-code --prompt-file prompts/bead-highlight-unified-prompt.md` | `zsh:1: command not found: ark` | 127 |
| deepseek-v4-pro | `ark chat --model deepseek-v4-pro --prompt-file prompts/bead-highlight-unified-prompt.md` | `zsh:1: command not found: ark` | 127 |
| kimi-k2.7-code | `ark chat --model kimi-k2.7-code --prompt-file prompts/bead-highlight-unified-prompt.md` | `zsh:1: command not found: ark` | 127 |

### 环境检查结果

```
which ark          → 未找到
/usr/local/bin/ark → 不存在
~/.local/bin/ark   → 不存在
npm list -g ark    → 未安装
brew list | grep ark → 未安装
pip3 list | grep ark → 无相关包（仅有 markdown-it-py 等无关包）
```

## 三、综合排名

无法排名。三个模型均未产出有效输出。

## 四、推荐方案

**无推荐方案。** 在当前条件下无法做出任何推荐。

## 五、推荐原因

不适用。

## 六、不推荐原因

不适用。

## 七、是否进入 P3 Demo 开发

**否。不建议进入 P3。**

必须先解决 Ark CLI 的安装和可用性问题，完成 P2 阶段的多模型方案生成与对比后，才能基于对比结果选择最优方案进入 P3。

## 八、阻塞项与后续行动

### 阻塞项

| 编号 | 阻塞项 | 影响 | 优先级 |
|------|--------|------|--------|
| B-01 | Ark CLI 未安装 | P2 无法执行，后续 P3/P4 全部阻塞 | 最高 |

### 建议行动

1. 确认 Ark CLI 的正确安装方式（npm / pip / Homebrew / 手动下载）
2. 确认 Ark CLI 是否支持 `chat` 子命令及 `--model` / `--prompt-file` 参数
3. 确认 doubao-seed-2-0-code、deepseek-v4-pro、kimi-k2.7-code 三个模型是否在 Ark CLI 中可用
4. 安装 Ark CLI 并验证基础功能后，重新执行 P2 阶段

### 已就绪项

即使模型调用失败，以下 P2 阶段工作已完成：

- [x] prompts/bead-highlight-unified-prompt.md — 统一 Prompt 已编写
- [x] outputs/ 下三个模型的失败记录已保存
- [x] 本对比报告已生成

当 Ark CLI 可用后，只需重新执行模型调用并替换 outputs/ 下的文件即可完成 P2。

---

## 修订记录

| 日期 | 版本 | 修订内容 |
|------|------|----------|
| 2026-07-03 | v1.0 | 初始对比报告，记录 Ark CLI 未安装导致全部模型调用失败 |
