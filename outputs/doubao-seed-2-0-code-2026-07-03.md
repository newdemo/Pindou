# doubao-seed-2-0-code 输出

**日期：** 2026-07-03

**状态：** ❌ 调用失败

## 错误信息

```
命令：ark chat --model doubao-seed-2-0-code --prompt-file prompts/bead-highlight-unified-prompt.md
错误：zsh:1: command not found: ark
退出码：127
```

## 原因分析

Ark CLI 未在当前环境中安装。`which ark` 返回空，`/usr/local/bin/ark`、`~/.local/bin/ark` 均不存在，npm 全局包和 Homebrew 中也未找到 Ark CLI。

## 建议

1. 安装 Ark CLI 后重新执行 P2 阶段
2. 确认 Ark CLI 的安装方式和可用模型列表
3. 验证 `ark chat` 命令的参数格式是否正确
