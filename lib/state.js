const fs = require('fs');
const path = require('path');

function getStateDir() {
  return process.env.VISIBILITY_SAFE_STATE_DIR
    ? path.resolve(process.env.VISIBILITY_SAFE_STATE_DIR)
    : path.join(__dirname, '..', '.state');
}

function getStateFile() {
  return path.join(getStateDir(), 'visibility-state.json');
}

function ensureStateDir() {
  fs.mkdirSync(getStateDir(), { recursive: true });
}

function loadState() {
  ensureStateDir();
  const file = getStateFile();
  if (!fs.existsSync(file)) return { tasks: {} };
  try {
    return JSON.parse(fs.readFileSync(file, 'utf8'));
  } catch {
    return { tasks: {} };
  }
}

function saveState(state) {
  ensureStateDir();
  fs.writeFileSync(getStateFile(), JSON.stringify(state, null, 2), 'utf8');
}

function nowIso() {
  return new Date().toISOString();
}

module.exports = {
  getStateDir,
  getStateFile,
  ensureStateDir,
  loadState,
  saveState,
  nowIso,
};
