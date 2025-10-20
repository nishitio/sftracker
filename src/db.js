const fs = require('fs');
const path = require('path');

const DATA_DIR = path.join(__dirname, '..', 'data');
const DB_FILE = path.join(DATA_DIR, 'db.json');

let state = null;

function load() {
  if (!fs.existsSync(DATA_DIR)) fs.mkdirSync(DATA_DIR);
  if (!fs.existsSync(DB_FILE)) {
    state = { users: [], scripts: [], videoSubmissions: [], uploadSessions: [], audit: [] };
    fs.writeFileSync(DB_FILE, JSON.stringify(state, null, 2));
  } else {
    const raw = fs.readFileSync(DB_FILE, 'utf-8');
    state = JSON.parse(raw);
    if (!state.users) state.users = [];
    if (!state.scripts) state.scripts = [];
    if (!state.videoSubmissions) state.videoSubmissions = [];
    if (!state.uploadSessions) state.uploadSessions = [];
    if (!state.audit) state.audit = [];
  }
}

function save() {
  if (!state) return;
  const tmp = DB_FILE + '.tmp';
  fs.writeFileSync(tmp, JSON.stringify(state, null, 2));
  fs.renameSync(tmp, DB_FILE);
}

function getDB() {
  if (!state) load();
  return state;
}

function getUserById(id) {
  const db = getDB();
  return db.users.find(u => u.id === id);
}

module.exports = { load, save, getDB, getUserById };
