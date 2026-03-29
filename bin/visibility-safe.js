#!/usr/bin/env node
const { loadState, saveState, nowIso, getStateFile } = require('../lib/state');

const TYPE_TEMPLATES = {
  general: { steps: 4, phase: '初始化', action: '任务已启动' },
  research: { steps: 5, phase: '理解任务', action: '正在理解任务与目标' },
  api: { steps: 4, phase: '连接 API', action: '正在连接外部 API' },
  onchain: { steps: 5, phase: '连接 RPC', action: '正在连接链上数据源' },
  analysis: { steps: 5, phase: '收集资料', action: '正在收集资料与建立比较维度' }
};

function clamp(n, min, max) {
  return Math.max(min, Math.min(max, n));
}

function progressBar(progress, width = 20) {
  const safe = clamp(Number(progress) || 0, 0, 100);
  const filled = Math.floor((safe / 100) * width);
  return `[${'█'.repeat(filled)}${'░'.repeat(width - filled)}] ${safe}%`;
}

function elapsedMinutes(startTime) {
  const ms = Date.now() - new Date(startTime).getTime();
  return Math.max(0, Math.floor(ms / 60000));
}

function healthText(task) {
  if (task.status === 'completed') return { icon: '🟢', text: '健康', score: 100 };
  if (task.blocked) return { icon: '🟡', text: '轻微延迟', score: 70 };
  const staleMins = Math.floor((Date.now() - new Date(task.updatedAt).getTime()) / 60000);
  if (staleMins >= 10) return { icon: '🟠', text: '注意', score: 55 };
  if (staleMins >= 5) return { icon: '🟡', text: '轻微延迟', score: 75 };
  return { icon: '🟢', text: '健康', score: 100 };
}

function render(task) {
  const health = healthText(task);
  const icon = task.status === 'completed' ? '✅' : (task.blocked ? '🟡' : '🟢');
  const stepNow = Math.max(1, Math.ceil((task.progress / 100) * task.totalSteps));
  let out = `${icon} ${task.title}\n` +
    `━━━━━━━━━━━━━━━━━━━\n` +
    `进度：${progressBar(task.progress)} (${Math.min(stepNow, task.totalSteps)}/${task.totalSteps})\n` +
    `━━━━━━━━━━━━━━━━━━━\n` +
    `健康度：${health.icon} ${health.text} (${health.score}/100)\n` +
    `当前阶段：${task.phase}\n` +
    `正在做什么：${task.action}\n` +
    `已运行：${elapsedMinutes(task.startTime)} 分钟\n` +
    `最近更新时间：${task.updatedAt}`;
  if (task.blocked && task.blockReason) out += `\n为什么还没完成：${task.blockReason}`;
  return out;
}

function summarizeTask(task) {
  return {
    id: task.id,
    title: task.title,
    type: task.type,
    status: task.status,
    blocked: task.blocked,
    progress: task.progress,
    phase: task.phase,
    action: task.action,
    totalSteps: task.totalSteps,
    startTime: task.startTime,
    updatedAt: task.updatedAt,
    elapsedMinutes: elapsedMinutes(task.startTime),
    health: healthText(task),
    blockReason: task.blockReason || null,
  };
}

function usage() {
  console.log(`\nvisibility-safe <command>\n\nCommands:\n  create <task-id> <title> [type] [--steps N]\n  update <task-id> <phase> <progress> [action]\n  tick <task-id> [action]\n  block <task-id> <reason>\n  unblock <task-id> [action]\n  complete <task-id>\n  status [task-id] [--json]\n  list [--json]\n  summary [--json]\n  clear <task-id> | --all\n  where\n`);
}

const state = loadState();
const args = process.argv.slice(2);
const command = args[0];
const asJson = args.includes('--json');

if (!command) {
  usage();
  process.exit(1);
}

if (command === 'create') {
  const [_, taskId, title, rawType = 'general', ...rest] = args;
  if (!taskId || !title) {
    usage(); process.exit(1);
  }
  const type = TYPE_TEMPLATES[rawType] ? rawType : 'general';
  const template = TYPE_TEMPLATES[type];
  const stepsArg = rest.find(a => a === '--steps')
    ? rest[rest.indexOf('--steps') + 1]
    : (rest.find(a => a.startsWith('--steps=')) || '').split('=')[1];
  const totalSteps = Math.max(1, parseInt(stepsArg || String(template.steps), 10) || template.steps);
  state.tasks[taskId] = {
    id: taskId,
    title,
    type,
    status: 'running',
    progress: 0,
    totalSteps,
    phase: template.phase,
    action: template.action,
    blocked: false,
    blockReason: null,
    startTime: nowIso(),
    updatedAt: nowIso(),
    history: [
      { at: nowIso(), type: 'create', phase: template.phase, action: template.action, progress: 0 }
    ]
  };
  saveState(state);
  console.log(asJson ? JSON.stringify(summarizeTask(state.tasks[taskId]), null, 2) : render(state.tasks[taskId]));
  process.exit(0);
}

if (command === 'update') {
  const [_, taskId, phase, progress, action] = args;
  const task = state.tasks[taskId];
  if (!task || !phase || progress === undefined) process.exit(1);
  task.phase = phase;
  task.progress = clamp(parseInt(progress, 10) || 0, 0, 100);
  task.action = action || `正在${phase}`;
  task.blocked = false;
  task.blockReason = null;
  if (task.progress >= 100) task.status = 'completed';
  task.updatedAt = nowIso();
  task.history.push({ at: task.updatedAt, type: 'update', phase: task.phase, action: task.action, progress: task.progress });
  saveState(state);
  console.log(asJson ? JSON.stringify(summarizeTask(task), null, 2) : render(task));
  process.exit(0);
}

if (command === 'tick') {
  const [_, taskId, action] = args;
  const task = state.tasks[taskId];
  if (!task) process.exit(1);
  if (action) task.action = action;
  task.updatedAt = nowIso();
  task.history.push({ at: task.updatedAt, type: 'tick', phase: task.phase, action: task.action, progress: task.progress });
  saveState(state);
  console.log(asJson ? JSON.stringify(summarizeTask(task), null, 2) : render(task));
  process.exit(0);
}

if (command === 'block') {
  const [_, taskId, reason] = args;
  const task = state.tasks[taskId];
  if (!task || !reason) process.exit(1);
  task.blocked = true;
  task.blockReason = reason;
  task.updatedAt = nowIso();
  task.history.push({ at: task.updatedAt, type: 'block', reason, phase: task.phase, action: task.action, progress: task.progress });
  saveState(state);
  console.log(asJson ? JSON.stringify(summarizeTask(task), null, 2) : render(task));
  process.exit(0);
}

if (command === 'unblock') {
  const [_, taskId, action] = args;
  const task = state.tasks[taskId];
  if (!task) process.exit(1);
  task.blocked = false;
  task.blockReason = null;
  if (action) task.action = action;
  task.updatedAt = nowIso();
  task.history.push({ at: task.updatedAt, type: 'unblock', phase: task.phase, action: task.action, progress: task.progress });
  saveState(state);
  console.log(asJson ? JSON.stringify(summarizeTask(task), null, 2) : render(task));
  process.exit(0);
}

if (command === 'complete') {
  const [_, taskId] = args;
  const task = state.tasks[taskId];
  if (!task) process.exit(1);
  task.status = 'completed';
  task.progress = 100;
  task.phase = '已完成';
  task.action = '任务完成';
  task.blocked = false;
  task.blockReason = null;
  task.updatedAt = nowIso();
  task.history.push({ at: task.updatedAt, type: 'complete', phase: task.phase, action: task.action, progress: task.progress });
  saveState(state);
  console.log(asJson ? JSON.stringify(summarizeTask(task), null, 2) : render(task));
  process.exit(0);
}

if (command === 'status') {
  const taskId = args[1];
  if (!taskId || taskId === '--json') {
    const arr = Object.values(state.tasks).map(summarizeTask);
    console.log(asJson ? JSON.stringify(arr, null, 2) : arr.map(t => `${t.status === 'completed' ? '✅' : (t.blocked ? '🟡' : '🟢')} ${t.id}: ${t.title} (${t.progress}%)`).join('\n'));
    process.exit(0);
  }
  if (!state.tasks[taskId]) process.exit(1);
  console.log(asJson ? JSON.stringify({ ...summarizeTask(state.tasks[taskId]), history: state.tasks[taskId].history || [] }, null, 2) : render(state.tasks[taskId]));
  process.exit(0);
}

if (command === 'list') {
  const arr = Object.values(state.tasks).map(summarizeTask);
  console.log(asJson ? JSON.stringify(arr, null, 2) : arr.map(t => `${t.status === 'completed' ? '✅' : (t.blocked ? '🟡' : '🟢')} ${t.id}: ${t.title} (${t.progress}%)`).join('\n'));
  process.exit(0);
}

if (command === 'summary') {
  const tasks = Object.values(state.tasks).map(summarizeTask);
  const result = {
    total: tasks.length,
    running: tasks.filter(t => t.status !== 'completed').length,
    completed: tasks.filter(t => t.status === 'completed').length,
    blocked: tasks.filter(t => t.blocked).length,
    tasks,
  };
  console.log(asJson ? JSON.stringify(result, null, 2) : `总任务: ${result.total}\n运行中: ${result.running}\n已完成: ${result.completed}\n阻塞中: ${result.blocked}`);
  process.exit(0);
}

if (command === 'clear') {
  const target = args[1];
  if (target === '--all') {
    state.tasks = {};
  } else if (target && state.tasks[target]) {
    delete state.tasks[target];
  } else {
    process.exit(1);
  }
  saveState(state);
  console.log('OK');
  process.exit(0);
}

if (command === 'where') {
  console.log(getStateFile());
  process.exit(0);
}

usage();
process.exit(1);
