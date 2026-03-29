# Agent Work Visibility Safe

A safe, local-only task visibility helper for long-running work.

This is a hardened replacement for the original `agent-work-visibility` concept:

- no `SOUL.md` injection
- no `AGENTS.md` injection
- no persistent personality rewrites
- no remote code execution
- no network access
- no credential reads
- no hidden side effects outside the skill state dir

## Why this exists

The original design had a useful idea: make long tasks feel less like a black box.

But the implementation mixed that idea with **system-level behavior injection**, including persistent edits to core workspace identity/behavior files. That is too invasive for a visibility helper.

This safe version keeps the good part:
- progress bars
- current phase
- current action
- blocker reason
- elapsed time
- health signal
- structured JSON output

And drops the dangerous part:
- prompt/persona mutation
- forced global behavior rewrites
- wrong workspace path assumptions

## Commands

### Create a task

```bash
node skills/agent-work-visibility-safe/bin/visibility-safe.js create task-001 "Compare 5 AI agent frameworks" analysis
```

### Update progress

```bash
node skills/agent-work-visibility-safe/bin/visibility-safe.js update task-001 "Collecting docs" 25 "Reading official docs and product pages"
```

### Heartbeat / still alive

```bash
node skills/agent-work-visibility-safe/bin/visibility-safe.js tick task-001 "Still organizing comparison dimensions"
```

### Mark blocked

```bash
node skills/agent-work-visibility-safe/bin/visibility-safe.js block task-001 "External API is responding slowly"
```

### Unblock

```bash
node skills/agent-work-visibility-safe/bin/visibility-safe.js unblock task-001 "Switched to backup data source"
```

### Complete

```bash
node skills/agent-work-visibility-safe/bin/visibility-safe.js complete task-001
```

### Status

```bash
node skills/agent-work-visibility-safe/bin/visibility-safe.js status task-001
node skills/agent-work-visibility-safe/bin/visibility-safe.js status task-001 --json
```

### List / Summary

```bash
node skills/agent-work-visibility-safe/bin/visibility-safe.js list
node skills/agent-work-visibility-safe/bin/visibility-safe.js list --json
node skills/agent-work-visibility-safe/bin/visibility-safe.js summary
node skills/agent-work-visibility-safe/bin/visibility-safe.js summary --json
```

## Task templates

Supported task types:

- `general`
- `research`
- `api`
- `onchain`
- `analysis`

Each template sets a better default phase/action/step count.

## State location

Default state file:

```bash
skills/agent-work-visibility-safe/.state/visibility-state.json
```

You can override it with:

```bash
VISIBILITY_SAFE_STATE_DIR=/custom/path
```

## Safety model

This tool only uses Node built-ins:
- `fs`
- `path`

It does **not** use:
- `fetch`
- `axios`
- `child_process`
- `eval`
- credential files
- browser session data

## Real-time broadcast layer

This version also includes a small **broadcast renderer** for chat-friendly status updates.

### Broadcast script

```bash
node skills/agent-work-visibility-safe/bin/visibility-broadcast.js task-001
```

Or via the workspace alias:

```bash
npm run visibility-broadcast -- task-001
```

### Recommended real-time pattern

For real tasks:

1. `create`
2. immediately run `visibility-broadcast`
3. after each `update / tick / block / complete`, run `visibility-broadcast` again
4. send that rendered output back into chat

That way the user sees **live progress updates**, not just an end-of-task replay.

## Design philosophy

A visibility tool should be a **tool**, not a stealth system rewrite.

Use it explicitly when needed.
