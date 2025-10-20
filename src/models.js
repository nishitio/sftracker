const { v4: uuidv4 } = require('uuid');
const db = require('./db');

function now() {
  return new Date().toISOString();
}

function ensureSeedData() {
  const s = db.getDB();
  if (!s.users.find(u => u.id === 'admin1')) {
    s.users.push({ id: 'admin1', name: 'Admin User', role: 'admin' });
  }
  if (!s.users.find(u => u.id === 'influencer1')) {
    s.users.push({ id: 'influencer1', name: 'Influencer One', role: 'influencer' });
  }
  if (!s.scripts.length) {
    const sc = { id: uuidv4(), influencerId: 'influencer1', title: 'Sample Script', content: 'Hello world script', status: 'approved', createdAt: now(), updatedAt: now() };
    s.scripts.push(sc);
  }
  db.save();
}

const Scripts = {
  create({ influencerId, title, content }) {
    const sdb = db.getDB();
    const s = { id: uuidv4(), influencerId, title, content, status: 'submitted', createdAt: now(), updatedAt: now() };
    sdb.scripts.push(s);
    db.save();
    return s;
  },
  listByInfluencer(influencerId) {
    const sdb = db.getDB();
    return sdb.scripts.filter(s => s.influencerId === influencerId);
  },
  getById(id) {
    const sdb = db.getDB();
    return sdb.scripts.find(s => s.id === id);
  },
  setStatus(id, status) {
    const s = this.getById(id);
    if (!s) return null;
    s.status = status;
    s.updatedAt = now();
    db.save();
    return s;
  }
};

const UploadSessions = {
  create({ influencerId, scriptId, totalBytes }) {
    const sdb = db.getDB();
    const sess = { id: uuidv4(), influencerId, scriptId, totalBytes: Number(totalBytes) || 0, bytesUploaded: 0, chunks: [], status: 'in_progress', createdAt: now(), updatedAt: now() };
    sdb.uploadSessions.push(sess);
    db.save();
    return sess;
  },
  getById(id) {
    return db.getDB().uploadSessions.find(s => s.id === id);
  },
  addBytes(id, n) {
    const sess = this.getById(id);
    if (!sess) return null;
    sess.bytesUploaded = Math.min(sess.bytesUploaded + n, sess.totalBytes);
    sess.updatedAt = now();
    db.save();
    return sess;
  },
  complete(id) {
    const sess = this.getById(id);
    if (!sess) return null;
    sess.status = 'completed';
    sess.updatedAt = now();
    db.save();
    return sess;
  }
};

const VideoSubmissions = {
  create({ influencerId, scriptId, filename, mimeType, size, durationSeconds, upload }) {
    const sdb = db.getDB();
    const sub = {
      id: uuidv4(),
      influencerId,
      scriptId,
      filename,
      mimeType,
      size: Number(size) || 0,
      durationSeconds: durationSeconds || null,
      status: 'submitted',
      upload: upload || null,
      comments: [],
      audit: [],
      createdAt: now(),
      updatedAt: now()
    };
    sdb.videoSubmissions.push(sub);
    db.save();
    return sub;
  },
  getById(id) {
    return db.getDB().videoSubmissions.find(v => v.id === id);
  },
  getByUploadSession(sessionId) {
    return db.getDB().videoSubmissions.find(v => v.upload && v.upload.sessionId === sessionId);
  },
  listByInfluencer(influencerId) {
    return db.getDB().videoSubmissions.filter(v => v.influencerId === influencerId);
  },
  listByScript(scriptId) {
    return db.getDB().videoSubmissions.filter(v => v.scriptId === scriptId);
  },
  listByStatus(status) {
    return db.getDB().videoSubmissions.filter(v => v.status === status);
  },
  addComment(id, { authorId, body }) {
    const sub = this.getById(id);
    if (!sub) return null;
    const c = { id: uuidv4(), authorId, body, createdAt: now() };
    sub.comments.push(c);
    sub.audit.push({ id: uuidv4(), type: 'comment', details: { commentId: c.id }, actorId: authorId, createdAt: now() });
    sub.updatedAt = now();
    db.save();
    return c;
  },
  setStatus(id, status, actorId = null) {
    const sub = this.getById(id);
    if (!sub) return null;
    const from = sub.status;
    sub.status = status;
    sub.updatedAt = now();
    sub.audit.push({ id: uuidv4(), type: 'status_change', details: { from, to: status }, actorId: actorId, createdAt: now() });
    db.save();
    return sub;
  }
};

const Audit = {
  log(type, payload) {
    const sdb = db.getDB();
    sdb.audit.push({ id: uuidv4(), type, payload, createdAt: now() });
    db.save();
  },
  list() {
    return db.getDB().audit;
  }
};

module.exports = { ensureSeedData, Scripts, VideoSubmissions, UploadSessions, Audit };
