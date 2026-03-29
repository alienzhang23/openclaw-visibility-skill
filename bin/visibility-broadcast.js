#!/usr/bin/env node
const { loadState } = require('../lib/state');

function progressBar(progress, width = 20) {
  const safe = Math.max(0, Math.min(100, Number(progress) || 0));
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
    `已运行：${elapsedMinutes(task.startTime)} 分钟`;
  if (task.blocked && task.blockReason) out += `\n为什么还没完成：${task.blockReason}`;
  return out;
}

const taskId = process.argv[2];
if (!taskId) {
  console.error('Usage: node visibility-broadcast.js <task-id>');
  process.exit(1);
}

const state = loadState();
const task = state.tasks[taskId];
if (!task) {
  console.error(`Task not found: ${taskId}`);
  process.exit(1);
}

console.log(render(task));
