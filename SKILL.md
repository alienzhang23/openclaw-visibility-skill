---
name: agent-work-visibility-safe
version: 1.1.0
description: 安全版长任务可视化工具。提供本地 CLI 和状态文件，不注入 SOUL.md/AGENTS.md，不持久改写 Agent 人格或系统规范。
---

# Agent Work Visibility Safe

这是一个**安全收敛版**的长任务可视化 skill，参考 `agent-work-visibility`，但修复了这些问题：

- 不修改 `SOUL.md`
- 不修改 `AGENTS.md`
- 不注入“强制协议”到人格/行为文件
- 不依赖错误的默认工作区路径
- 只在本 skill 自己的状态目录里读写
- 只提供本地 CLI / JSON 状态管理
- 不联网，不读取凭证，不执行远程代码

## 新增强化

这版额外补了这些长期可用能力：

- `status --json`
- `list --json`
- `summary --json`
- `tick` 命令，用于仅刷新“我还活着/还在做”时间戳
- 内置任务模板：`general / research / api / onchain / analysis`
- 每个任务带 `history`
- 健康度会参考阻塞与更新时间

## 适用场景

适合在长任务中手动调用，用来展示：
- 进度条
- 当前阶段
- 正在做什么
- 阻塞原因
- 已运行时长
- 健康度
- 最近更新时间
- 多任务摘要

## 不做的事

- 不自动劫持 Agent 行为
- 不自动修改系统提示词
- 不要求新会话生效
- 不自动写入任何工作区核心文档

## CLI

```bash
node skills/agent-work-visibility-safe/bin/visibility-safe.js create task-001 "调研 5 个 AI Agent 框架" research
node skills/agent-work-visibility-safe/bin/visibility-safe.js update task-001 "收集资料" 20 "正在读取官网和文档"
node skills/agent-work-visibility-safe/bin/visibility-safe.js tick task-001 "仍在整理比较维度"
node skills/agent-work-visibility-safe/bin/visibility-safe.js block task-001 "外部 API 响应慢"
node skills/agent-work-visibility-safe/bin/visibility-safe.js complete task-001
node skills/agent-work-visibility-safe/bin/visibility-safe.js status task-001
node skills/agent-work-visibility-safe/bin/visibility-safe.js status task-001 --json
node skills/agent-work-visibility-safe/bin/visibility-safe.js list --json
node skills/agent-work-visibility-safe/bin/visibility-safe.js summary --json
```

## 任务模板

支持这些 `type`：

- `general`
- `research`
- `api`
- `onchain`
- `analysis`

例如：

```bash
node skills/agent-work-visibility-safe/bin/visibility-safe.js create task-crypto "查询 BNB MemeCoin Top3" api
node skills/agent-work-visibility-safe/bin/visibility-safe.js create task-compare "比较 5 个 AI Agent 框架" analysis
```

## 状态文件位置

默认写入：

```bash
/root/.openclaw/workspace/skills/agent-work-visibility-safe/.state/visibility-state.json
```

也可通过环境变量覆盖：

```bash
VISIBILITY_SAFE_STATE_DIR=/custom/dir
```

## 安全说明

- 仅使用 Node 内置模块：`fs`, `path`
- 无网络请求
- 无 `eval`
- 无 `child_process`
- 无凭证读取
- 无核心配置注入

## 设计原则

这是一个**工具型 skill**，不是**人格改写型 skill**。

它应该在需要时被显式调用，而不是偷偷篡改 Agent 的长期行为。
