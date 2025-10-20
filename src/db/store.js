const fs = require('fs');
const path = require('path');
const crypto = require('crypto');

const DB_PATH = path.join(__dirname, '../../data/db.json');

function loadDB() {
  try {
    const raw = fs.readFileSync(DB_PATH, 'utf8');
    return JSON.parse(raw);
  } catch (e) {
    return { videoSubmissions: [] };
  }
}

function saveDB(db) {
  fs.mkdirSync(path.dirname(DB_PATH), { recursive: true });
  fs.writeFileSync(DB_PATH, JSON.stringify(db, null, 2));
}

function createVideoSubmission({ campaignId, influencerId, filename, mimeType, size, versionName, versionFolderId, sessionUri, driveFileId }) {
  const db = loadDB();
  const id = crypto.randomUUID();
  const now = new Date().toISOString();
  const submission = {
    id,
    campaignId,
    influencerId,
    filename,
    mimeType,
    size,
    version: versionName,
    driveFolderId: versionFolderId,
    driveFileId: driveFileId || null,
    sessionUri: sessionUri || null,
    status: 'pending',
    createdAt: now,
    updatedAt: now,
  };
  db.videoSubmissions.push(submission);
  saveDB(db);
  return submission;
}

function updateVideoSubmission(id, patch) {
  const db = loadDB();
  const idx = db.videoSubmissions.findIndex((s) => s.id === id);
  if (idx === -1) return null;
  db.videoSubmissions[idx] = { ...db.videoSubmissions[idx], ...patch, updatedAt: new Date().toISOString() };
  saveDB(db);
  return db.videoSubmissions[idx];
}

function getVideoSubmission(id) {
  const db = loadDB();
  return db.videoSubmissions.find((s) => s.id === id) || null;
}

module.exports = {
  loadDB,
  saveDB,
  createVideoSubmission,
  updateVideoSubmission,
  getVideoSubmission,
};
