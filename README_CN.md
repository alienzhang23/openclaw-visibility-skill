# Agent Work Visibility Safe

一个安全的、本地运行的长任务可视化小工具。

它是对原版 `agent-work-visibility` 思路的安全加固版：

- 不注入 `SOUL.md`
- 不注入 `AGENTS.md`
- 不持久改写 Agent 人格或系统行为
- 不执行远程代码
- 不联网
- 不读取凭证
- 不在 skill 状态目录之外偷偷产生副作用

## 为什么做这个版本

原版的核心想法其实不错：

> 让长任务不再像黑箱，让用户知道 Agent 正在做什么。

但它把这个想法和**系统级行为注入**绑在了一起，会持久修改核心工作区文件。这对一个“可视化辅助工具”来说太重了，也太侵入。

这个安全版保留了有价值的部分：
- 进度条
- 当前阶段
- 当前动作
- 阻塞原因
- 已运行时间
- 健康度
- JSON 输出

同时去掉了不该有的部分：
- 提示词/人格改写
- 全局强制行为重写
- 错误的工作区路径假设

## 常用命令

### 创建任务

```bash
node skills/agent-work-visibility-safe/bin/visibility-safe.js create task-001 "比较 5 个 AI Agent 框架" analysis
```

### 更新进度

```bash
node skills/agent-work-visibility-safe/bin/visibility-safe.js update task-001 "收集资料" 25 "正在读取官网和产品页"
```

### 心跳刷新 / 表示还活着

```bash
node skills/agent-work-visibility-safe/bin/visibility-safe.js tick task-001 "仍在整理比较维度"
```

### 标记阻塞

```bash
node skills/agent-work-visibility-safe/bin/visibility-safe.js block task-001 "外部 API 响应较慢"
```

### 解除阻塞

```bash
node skills/agent-work-visibility-safe/bin/visibility-safe.js unblock task-001 "已切换到备用数据源"
```

### 完成任务

```bash
node skills/agent-work-visibility-safe/bin/visibility-safe.js complete task-001
```

### 查看状态

```bash
node skills/agent-work-visibility-safe/bin/visibility-safe.js status task-001
node skills/agent-work-visibility-safe/bin/visibility-safe.js status task-001 --json
```

### 查看任务列表 / 汇总

```bash
node skills/agent-work-visibility-safe/bin/visibility-safe.js list
node skills/agent-work-visibility-safe/bin/visibility-safe.js list --json
node skills/agent-work-visibility-safe/bin/visibility-safe.js summary
node skills/agent-work-visibility-safe/bin/visibility-safe.js summary --json
```

## 任务模板

支持这些任务类型：

- `general`
- `research`
- `api`
- `onchain`
- `analysis`

不同模板会设置更合适的默认：
- 初始阶段
- 初始动作文案
- 默认总步数

## 状态文件位置

默认状态文件：

```bash
skills/agent-work-visibility-safe/.state/visibility-state.json
```

也可以通过环境变量覆盖：

```bash
VISIBILITY_SAFE_STATE_DIR=/custom/path
```

## 安全模型

这个工具只使用 Node 内置模块：
- `fs`
- `path`

明确**不使用**：
- `fetch`
- `axios`
- `child_process`
- `eval`
- 凭证文件
- 浏览器登录态数据

## 实时播报层

这版新增了一个**实时播报脚本**，用于把当前任务状态渲染成适合直接发到聊天里的文本。

### 播报脚本

```bash
node skills/agent-work-visibility-safe/bin/visibility-broadcast.js task-001
```

或者通过 workspace 别名：

```bash
npm run visibility-broadcast -- task-001
```

### 推荐实时使用方式

在真实任务里这样配合：

1. 先 `create`
2. 立刻 `visibility-broadcast`
3. 每次 `update / tick / block / complete` 后，再调用一次 `visibility-broadcast`
4. 把输出直接发回聊天

这样用户看到的就是**任务进行中的实时状态**，而不是等任务全部跑完再统一回放。

## 设计原则

一个“任务可视化工具”应该是**工具**，而不是偷偷改写整个系统行为的补丁。

因此，这个版本的原则是：

> 需要时显式调用，而不是全局偷偷接管。
